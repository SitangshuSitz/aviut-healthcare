"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CREDENTIAL_STATE, CREDENTIAL_SUGGESTIONS, CREDENTIAL_TYPES, credentialState, credentialTypeLabel, formatDate } from "@/lib/labels";
import { DATE_MAX, DATE_MIN, MAX } from "@/lib/limits";

export type CredentialRow = {
  id: string;
  type: string;
  name: string;
  number: string | null;
  issuer: string | null;
  issuedAt: string | null; // yyyy-mm-dd
  expiresAt: string | null; // yyyy-mm-dd
  documentUrl: string | null;
};

const EMPTY: Omit<CredentialRow, "id"> = {
  type: "REGISTRATION",
  name: "",
  number: "",
  issuer: "",
  issuedAt: "",
  expiresAt: "",
  documentUrl: "",
};

function CredentialForm({
  initial,
  id,
  onDone,
}: {
  initial: Omit<CredentialRow, "id">;
  id?: string;
  onDone: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch(id ? `/api/credentials/${id}` : "/api/credentials", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Could not save");
      return;
    }
    router.refresh();
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Type</label>
          <select className="input bg-white" value={v.type} onChange={set("type")}>
            {CREDENTIAL_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Name</label>
          <input
            className="input bg-white"
            list="credential-suggestions"
            placeholder="e.g. BLS (Basic Life Support)"
            maxLength={MAX.credentialName}
            value={v.name}
            onChange={set("name")}
            required
          />
          <datalist id="credential-suggestions">
            {CREDENTIAL_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label">Registration / certificate no.</label>
          <input className="input bg-white" maxLength={MAX.credentialNumber} value={v.number ?? ""} onChange={set("number")} />
        </div>
        <div>
          <label className="label">Issued by</label>
          <input
            className="input bg-white"
            placeholder="e.g. Maharashtra Nursing Council"
            maxLength={MAX.credentialIssuer}
            value={v.issuer ?? ""}
            onChange={set("issuer")}
          />
        </div>
        <div>
          <label className="label">Issued on</label>
          <input type="date" className="input bg-white" min={DATE_MIN} max={DATE_MAX} value={v.issuedAt ?? ""} onChange={set("issuedAt")} />
        </div>
        <div>
          <label className="label">Valid till (leave empty if it doesn&apos;t expire)</label>
          <input type="date" className="input bg-white" min={DATE_MIN} max={DATE_MAX} value={v.expiresAt ?? ""} onChange={set("expiresAt")} />
        </div>
      </div>
      <div>
        <label className="label">Link to a scan / photo (optional)</label>
        <input
          type="url"
          className="input bg-white"
          placeholder="https://drive.google.com/... (anyone with the link can view)"
          maxLength={MAX.url}
          value={v.documentUrl ?? ""}
          onChange={set("documentUrl")}
        />
        <p className="mt-1 text-xs text-slate-500">Companies you apply to can open this link.</p>
      </div>
      {error && <p className="text-sm text-brand-red">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Saving..." : id ? "Save changes" : "Add"}
        </button>
        <button type="button" onClick={onDone} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}

export function CredentialsManager({ credentials }: { credentials: CredentialRow[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(credentials.length === 0);
  const [editing, setEditing] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Remove this entry?")) return;
    await fetch(`/api/credentials/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {credentials.map((c) =>
        editing === c.id ? (
          <CredentialForm key={c.id} id={c.id} initial={c} onDone={() => setEditing(null)} />
        ) : (
          <div key={c.id} className="panel flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-brand-navy">{c.name}</p>
              <p className="text-xs text-slate-500">
                {[credentialTypeLabel(c.type), c.number && `No. ${c.number}`, c.issuer].filter(Boolean).join(" · ")}
              </p>
              <p className="text-xs text-slate-500">
                {c.expiresAt ? `Valid till ${formatDate(c.expiresAt)}` : "No expiry date"}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              {credentialState(c) !== "VALID" && (
                <span className={`badge ${CREDENTIAL_STATE[credentialState(c)].className}`}>
                  {CREDENTIAL_STATE[credentialState(c)].label}
                </span>
              )}
              <div className="flex gap-3 text-xs">
                <button onClick={() => setEditing(c.id)} className="font-medium text-brand-blue">
                  Edit
                </button>
                <button onClick={() => remove(c.id)} className="font-medium text-slate-500 hover:text-brand-red">
                  Remove
                </button>
              </div>
            </div>
          </div>
        )
      )}

      {adding ? (
        <CredentialForm initial={EMPTY} onDone={() => setAdding(false)} />
      ) : (
        <button onClick={() => setAdding(true)} className="btn-primary">
          + Add licence or certification
        </button>
      )}
    </div>
  );
}
