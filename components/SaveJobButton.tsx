"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";

export function SaveJobButton({
  jobId,
  initialSaved,
  compact = false,
}: {
  jobId: string;
  initialSaved: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    const next = !saved;
    setSaved(next);
    const res = await fetch(`/api/saved-jobs/${jobId}`, { method: next ? "POST" : "DELETE" });
    if (!res.ok) setSaved(!next);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      title={saved ? "Remove from saved jobs" : "Save this job for later"}
      className={`btn ${compact ? "px-3 py-1.5 text-xs" : ""} border ${
        saved ? "border-brand-gold bg-brand-gold/10 text-brand-gold" : "border-slate-200 bg-white text-slate-600 hover:border-brand-blue"
      }`}
    >
      <Icon name="bookmark" filled={saved} className="mr-1 h-3.5 w-3.5" />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
