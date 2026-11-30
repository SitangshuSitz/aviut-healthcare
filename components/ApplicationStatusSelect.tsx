"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EMPLOYER_MOVES, MOVE_LABEL, statusInfo } from "@/lib/labels";

const CONFIRM: Record<string, string> = {
  REJECTED: "Mark this candidate as not selected? Any open interview or offer will be cancelled.",
  HIRED: "Mark as hired? Use this only if the candidate accepted the offer outside the app.",
  APPLIED: "Move back to Applied? Open interviews will be cancelled.",
};

/**
 * "Next step" entries that need a form (interview times, offer details). Picking one opens the
 * candidate's page with that form ready, via ?action=interview|offer.
 */
function nextSteps(status: string, interviewDone: boolean) {
  const steps: { value: string; label: string; disabled?: boolean }[] = [];
  if (status === "SCREENING") steps.push({ value: "action:interview", label: "Schedule interview…" });
  if (status === "INTERVIEW") {
    steps.push(
      interviewDone
        ? { value: "action:offer", label: "Send offer…" }
        : { value: "action:offer", label: "Send offer (mark interview as done first)", disabled: true },
      { value: "action:interview", label: "Schedule another interview…" }
    );
  }
  if (status === "OFFERED") steps.push({ value: "action:offer", label: "Edit offer…" });
  return steps;
}

/** Current stage, the next step(s), and the other allowed moves (see EMPLOYER_MOVES). */
export function ApplicationStatusSelect({
  applicationId,
  status,
  interviewDone = false,
  onPage = false,
}: {
  applicationId: string;
  status: string;
  interviewDone?: boolean;
  /** Already on the candidate's page: open the form here instead of navigating */
  onPage?: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const moves = EMPLOYER_MOVES[status] ?? [];
  const steps = nextSteps(status, interviewDone);
  // On Applied, "Move to Screening" is the next step
  const forward = moves.filter((m) => m === "SCREENING" && status === "APPLIED");
  const other = moves.filter((m) => !forward.includes(m));

  if (moves.length === 0 && steps.length === 0) {
    return (
      <span className={`badge border ${statusInfo(status).className}`}>
        {status === "WITHDRAWN" ? "Withdrawn by candidate" : statusInfo(status).label}
      </span>
    );
  }

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value;
    e.target.value = status; // stay on the current stage until something actually changes
    if (next === status) return;

    if (next.startsWith("action:")) {
      const action = next.slice("action:".length);
      const url = `/employer/applications/${applicationId}?action=${action}#next-step`;
      if (onPage) router.replace(url, { scroll: false });
      else router.push(url);
      return;
    }

    const question =
      CONFIRM[next] ??
      (status === "INTERVIEW" && next === "SCREENING" ? "Move back to Screening? Open interviews will be cancelled." : null);
    if (question && !confirm(question)) return;

    setSaving(true);
    setError(null);
    const res = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setSaving(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Couldn't update. Try again.");
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-end">
      <select
        key={status}
        defaultValue={status}
        onChange={handleChange}
        disabled={saving}
        aria-label="Application stage and next step"
        className={`input w-auto py-1.5 text-sm font-semibold ${statusInfo(status).className}`}
      >
        <option value={status}>{statusInfo(status).label}</option>
        {(steps.length > 0 || forward.length > 0) && (
          <optgroup label="Next step">
            {forward.map((s) => (
              <option key={s} value={s}>
                {MOVE_LABEL[s] ?? statusInfo(s).label}
              </option>
            ))}
            {steps.map((s) => (
              <option key={s.value + s.label} value={s.value} disabled={s.disabled}>
                {s.label}
              </option>
            ))}
          </optgroup>
        )}
        {other.length > 0 && (
          <optgroup label="Other">
            {other.map((s) => (
              <option key={s} value={s}>
                {MOVE_LABEL[s] ?? statusInfo(s).label}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {error && <span className="mt-1 max-w-[220px] text-right text-xs text-brand-red">{error}</span>}
    </span>
  );
}
