"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn, signUp } from "@/lib/auth-client";
import { BuildogramMark } from "@/components/buildogram-mark";

function AuthFormInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get("next") || "/";

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signin") {
        const res = await signIn.email({ email, password });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          return;
        }
        const role = (res.data?.user as { globalRole?: string } | undefined)?.globalRole;
        const isStaff = role === "ADMIN" || role === "PROCUREMENT_STAFF" || role === "FULFILMENT_STAFF";
        if (isStaff && (!sp.get("next") || sp.get("next") === "/")) {
          router.push("/ops");
          router.refresh();
          return;
        }
      } else {
        const res = await signUp.email({ name, email, password });
        if (res.error) {
          setError(res.error.message || "Could not create account.");
          return;
        }
      }
      router.push(nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } catch {
      setError("Authentication service error. Please retry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-4 bg-white rounded-2xl border border-[var(--border)] p-6 space-y-5">
      <div className="flex items-center gap-3">
        <BuildogramMark size={38} />
        <div>
          <h1 className="font-display font-bold text-xl text-[var(--ink)]">
            {mode === "signin" ? "Sign in" : "Create buyer account"}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Manage delivery sites, quotes and material orders.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError("");
          }}
          className={`py-2 rounded-lg text-xs font-bold ${
            mode === "signin" ? "bg-white text-[var(--ink)] shadow-sm" : "text-[var(--text-muted)]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError("");
          }}
          className={`py-2 rounded-lg text-xs font-bold ${
            mode === "signup" ? "bg-white text-[var(--ink)] shadow-sm" : "text-[var(--text-muted)]"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "signup" && (
          <label className="block text-xs font-bold text-[var(--ink)] space-y-1">
            <span>Full name</span>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm font-normal text-[var(--ink)]"
              autoComplete="name"
            />
          </label>
        )}
        <label className="block text-xs font-bold text-[var(--ink)] space-y-1">
          <span>Email address</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm font-normal text-[var(--ink)]"
            autoComplete="email"
          />
        </label>
        <label className="block text-xs font-bold text-[var(--ink)] space-y-1">
          <span>Password (min 8 characters)</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--border-strong)] text-sm font-normal text-[var(--ink)]"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </label>

        {error && (
          <p className="text-xs font-semibold text-[var(--error)]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full h-12 rounded-xl bg-[var(--brand-orange-action)] hover:bg-[var(--brand-orange-action-hover)] text-white text-sm font-bold disabled:opacity-60"
        >
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="text-[11px] text-[var(--text-muted)] text-center">
        New accounts receive buyer access only. Operations roles are provisioned server-side.
      </p>
    </div>
  );
}

export default function AuthPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-sm">Loading…</div>}>
      <AuthFormInner />
    </React.Suspense>
  );
}
