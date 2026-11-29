"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function JobStatusToggle({ jobId, status }: { jobId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const isOpen = status === "OPEN";

  async function toggle() {
    if (isOpen && !confirm("Close this job? It will stop accepting new applications.")) return;
    setBusy(true);
    await fetch(`/api/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: isOpen ? "CLOSED" : "OPEN" }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <button onClick={toggle} disabled={busy} className="btn-secondary">
      {busy ? "Updating..." : isOpen ? "Close job" : "Reopen job"}
    </button>
  );
}
