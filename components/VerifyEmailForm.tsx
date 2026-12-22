"use client";

import { useState } from "react";

/** Asks for the 6-digit code emailed to the user. Submits by itself once all 6 digits are in. */
export function VerifyEmailForm({
  email,
  initialError = null,
  onVerified,
  onBack,
}: {
  email: string;
  initialError?: string | null;
  onVerified: () => Promise<void>;
  onBack: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(initialError);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(path: string, body: unknown) {
    try {
      const res = await fetch(`/api/verify-email/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) return true;
      setError((await res.json().catch(() => ({}))).error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    return false;
  }

  async function confirm(value: string) {
    if (busy) return;
    setError(null);
    setInfo(null);
    setBusy(true);
    if (await post("confirm", { email, code: value })) await onVerified();
    else setCode("");
    setBusy(false);
  }

  async function resend() {
    setError(null);
    setInfo(null);
    setBusy(true);
    if (await post("send", { email })) setInfo("We've sent a new code.");
    setBusy(false);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        confirm(code);
      }}
      className="space-y-4 text-center"
    >
      <div>
        <h1 className="text-lg font-bold text-brand-navy">Check your email</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the 6-digit code we sent to <span className="break-all font-medium text-brand-navy">{email}</span>. Check your
          spam folder too.
        </p>
      </div>
      <input
        id="verify-code"
        aria-label="6-digit code"
        className="input text-center text-xl tracking-[0.4em]"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        value={code}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
          setCode(digits);
          if (digits.length === 6 && digits !== code) confirm(digits);
        }}
        required
      />
      {error && <p role="alert" className="text-sm text-brand-red">{error}</p>}
      {info && <p role="status" className="text-sm text-green-700">{info}</p>}
      <button type="submit" disabled={busy || code.length !== 6} className="btn-primary w-full py-2.5">
        {busy ? "Please wait..." : "Confirm email"}
      </button>
      <div className="flex justify-between text-sm font-semibold text-brand-blue">
        <button type="button" onClick={onBack}>
          Use a different email
        </button>
        <button type="button" onClick={resend} disabled={busy}>
          Send a new code
        </button>
      </div>
    </form>
  );
}
