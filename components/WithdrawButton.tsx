"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function WithdrawButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function withdraw() {
    if (!confirm("Withdraw this application? The company will see it as withdrawn.")) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "WITHDRAWN" }),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Could not withdraw");
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-end">
      <button onClick={withdraw} disabled={busy} className="text-xs font-medium text-slate-500 hover:text-brand-red">
        {busy ? "Withdrawing..." : "Withdraw"}
      </button>
      {error && <span className="text-xs text-brand-red">{error}</span>}
    </span>
  );
}
