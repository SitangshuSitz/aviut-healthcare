"use client";

import { useState } from "react";
import { CharCount } from "@/components/inputs";
import { MAX } from "@/lib/limits";

/** Private note an employer keeps on an applicant. Never shown to the candidate. */
export function EmployerNote({ applicationId, initialNote }: { applicationId: string; initialNote: string | null }) {
  const [open, setOpen] = useState(!!initialNote);
  const [note, setNote] = useState(initialNote ?? "");
  const [saved, setSaved] = useState(initialNote ?? "");
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");

  async function save() {
    setState("saving");
    const res = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employerNote: note }),
    });
    if (!res.ok) return setState("error");
    setSaved(note);
    setState("idle");
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs font-medium text-brand-blue">
        + Add private note
      </button>
    );
  }

  return (
    <div>
      <label className="text-xs font-medium text-slate-500">Private note (only your team sees this)</label>
      <textarea
        className="input mt-1 min-h-[60px] text-sm"
        placeholder="e.g. Call on Monday, strong ICU experience"
        maxLength={MAX.message}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <CharCount value={note} max={MAX.message} />
      <div className="mt-1 flex items-center gap-3">
        <button
          onClick={save}
          disabled={state === "saving" || note === saved}
          className="btn-secondary px-3 py-1 text-xs disabled:opacity-50"
        >
          {state === "saving" ? "Saving..." : "Save note"}
        </button>
        {note === saved && saved && <span className="text-xs text-brand-green">Saved</span>}
        {state === "error" && <span className="text-xs text-brand-red">Couldn&apos;t save</span>}
      </div>
    </div>
  );
}
