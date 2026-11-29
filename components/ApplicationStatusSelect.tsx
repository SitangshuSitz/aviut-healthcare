"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EMPLOYER_APPLICATION_STATUSES, statusInfo } from "@/lib/labels";

export function ApplicationStatusSelect({
  applicationId,
  status,
}: {
  applicationId: string;
  status: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  if (status === "WITHDRAWN") {
    return <span className={`badge ${statusInfo("WITHDRAWN").className}`}>Withdrawn by candidate</span>;
  }

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const previous = current;
    const next = e.target.value;
    setCurrent(next);
    setSaving(true);
    setError(false);
    const res = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setSaving(false);
    if (!res.ok) {
      setCurrent(previous);
      setError(true);
      return;
    }
    router.refresh();
  }

  return (
    <span className="inline-flex flex-col items-end">
      <select
        value={current}
        onChange={handleChange}
        disabled={saving}
        aria-label="Application status"
        className={`input w-auto py-1.5 text-sm font-semibold ${statusInfo(current).className}`}
      >
        {EMPLOYER_APPLICATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {statusInfo(s).label}
          </option>
        ))}
      </select>
      {error && <span className="mt-1 text-xs text-brand-red">Couldn&apos;t update. Try again.</span>}
    </span>
  );
}
