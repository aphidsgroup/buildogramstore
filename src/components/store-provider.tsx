"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Locale } from "@/i18n/messages";

export interface DraftCartItem {
  variantId: string;
  sku: string;
  productSlug: string;
  name: string;
  variantLabel: string;
  unit: string;
  minQty: string;
  stepQty: string;
  qty: string;
  mode: "DIRECT" | "RFQ";
  isDemo: boolean;
}

const DRAFT_STORAGE_KEY = "bg_store_draft_v1";

interface StoreContextValue {
  items: DraftCartItem[];
  totalLineCount: number;
  addOrUpdateItem: (item: DraftCartItem) => void;
  updateQty: (variantId: string, qty: string) => void;
  removeItem: (variantId: string) => void;
  clearItems: (modeFilter?: "DIRECT" | "RFQ") => void;
  pinCode: string;
  locality: string;
  supported: boolean;
  setPinCoverage: (pin: string, locality: string, supported: boolean) => void;
  locale: Locale;
  isOffline: boolean;
  announcement: string;
  announce: (msg: string) => void;
  lastUserId: string | null;
  syncActiveUser: (userId: string | null) => void;
  whatsappPhone: string;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  children,
  initialPin,
  initialLocality,
  initialSupported,
  initialLocale,
  initialUserId,
  whatsappPhone = "+91 93602 32456",
}: {
  children: React.ReactNode;
  initialPin: string;
  initialLocality: string;
  initialSupported: boolean;
  initialLocale: Locale;
  initialUserId: string | null;
  whatsappPhone?: string;
}) {
  const [items, setItems] = useState<DraftCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [pinCode, setPinCode] = useState(initialPin);
  const [locality, setLocality] = useState(initialLocality);
  const [supported, setSupported] = useState(initialSupported);
  const [isOffline, setIsOffline] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [lastUserId, setLastUserId] = useState<string | null>(initialUserId);

  // Load minimal non-sensitive draft list from localStorage on client mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedOwner = localStorage.getItem(`${DRAFT_STORAGE_KEY}_owner`);
        if (initialUserId && savedOwner && savedOwner !== initialUserId) {
          // Shared-device safety (B12): clear prior buyer's draft when another user signs in!
          localStorage.removeItem(DRAFT_STORAGE_KEY);
        }
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setItems(parsed);
          }
        }
        if (initialUserId) {
          localStorage.setItem(`${DRAFT_STORAGE_KEY}_owner`, initialUserId);
        }
      } catch {
        // ignore storage errors
      }
      setHydrated(true);
      setIsOffline(!navigator.onLine);
    });
    return () => {
      active = false;
    };
  }, [initialUserId]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const announce = useCallback((msg: string) => {
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(msg));
  }, []);

  const addOrUpdateItem = useCallback(
    (incoming: DraftCartItem) => {
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.variantId === incoming.variantId);
        if (idx === -1) return [...prev, incoming];
        const copy = [...prev];
        copy[idx] = incoming;
        return copy;
      });
      announce(`${incoming.name} (${incoming.qty} ${incoming.unit}) updated in list.`);
    },
    [announce],
  );

  const updateQty = useCallback((variantId: string, qty: string) => {
    setItems((prev) => prev.map((i) => (i.variantId === variantId ? { ...i, qty } : i)));
  }, []);

  const removeItem = useCallback(
    (variantId: string) => {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      announce("Item removed from list.");
    },
    [announce],
  );

  const clearItems = useCallback(
    (modeFilter?: "DIRECT" | "RFQ") => {
      setItems((prev) => (modeFilter ? prev.filter((i) => i.mode !== modeFilter) : []));
      if (!modeFilter) {
        try {
          localStorage.removeItem(DRAFT_STORAGE_KEY);
          localStorage.removeItem(`${DRAFT_STORAGE_KEY}_owner`);
        } catch {
          // ignore
        }
      }
      announce("Draft list cleared.");
    },
    [announce],
  );

  const setPinCoverage = useCallback((pin: string, loc: string, ok: boolean) => {
    setPinCode(pin);
    setLocality(loc);
    setSupported(ok);
  }, []);

  const syncActiveUser = useCallback((userId: string | null) => {
    setLastUserId(userId);
    if (!userId) {
      setItems([]);
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        localStorage.removeItem(`${DRAFT_STORAGE_KEY}_owner`);
      } catch {
        // ignore
      }
    }
  }, []);

  return (
    <StoreContext.Provider
      value={{
        items,
        totalLineCount: items.length,
        addOrUpdateItem,
        updateQty,
        removeItem,
        clearItems,
        pinCode,
        locality,
        supported,
        setPinCoverage,
        locale: initialLocale,
        isOffline,
        announcement,
        announce,
        lastUserId,
        syncActiveUser,
        whatsappPhone,
      }}
    >
      {children}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
