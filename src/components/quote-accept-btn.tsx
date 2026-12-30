"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export function QuoteAcceptButton({
  customerQuoteId,
  revisionNo,
  siteId,
}: {
  customerQuoteId: string;
  revisionNo: number;
  siteId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const accept = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/quotes/${customerQuoteId}/accept`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": `qacc_${crypto.randomUUID()}`,
        },
        body: JSON.stringify({ revisionNo, siteId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message || "Unable to accept quote.");
        return;
      }
      router.push(`/orders/${data.order.orderId}`);
      router.refresh();
    } catch {
      setError("Network error while accepting quote.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={accept}
        disabled={busy}
        className="min-h-[40px] px-4 rounded-xl bg-[var(--success)] hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
      >
        {busy ? "Confirming…" : `Accept Rev #${revisionNo} & Place Order`}
      </button>
      {error && <p className="text-xs text-[var(--error)] font-semibold">{error}</p>}
    </div>
  );
}
