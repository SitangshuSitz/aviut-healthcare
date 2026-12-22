"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MAX } from "@/lib/limits";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noAccount, setNoAccount] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNoAccount(false);
    setLoading(true);
    try {
      const res = await fetch("/api/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) setSent(true);
      else {
        setError((await res.json().catch(() => ({}))).error ?? "Something went wrong. Please try again.");
        setNoAccount(res.status === 404);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-12">
      <div className="card w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo size={38} />
        </div>
        {sent ? (
          <div role="status" className="text-center">
            <h1 className="text-lg font-bold text-brand-navy">Check your email</h1>
            <p className="mt-2 text-sm text-slate-500">
              We&apos;ve sent a link to <span className="break-all font-medium text-brand-navy">{email}</span> to choose a new
              password. It expires in 1 hour. Check your spam folder too.
            </p>
            <button type="button" onClick={() => setSent(false)} className="mt-4 text-sm font-semibold text-brand-blue">
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center">
              <h1 className="text-lg font-bold text-brand-navy">Forgot your password?</h1>
              <p className="mt-1 text-sm text-slate-500">Enter your account email and we&apos;ll send you a link to choose a new one.</p>
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                maxLength={MAX.email}
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {error && (
              <div role="alert" className="text-sm text-brand-red">
                <p>{error}</p>
                {noAccount && (
                  <p className="mt-1 text-slate-500">
                    Check the spelling, or{" "}
                    <Link href="/auth/register" className="font-semibold text-brand-blue">
                      create an account
                    </Link>
                  </p>
                )}
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? "Sending..." : "Send reset link"}
            </button>
          </form>
        )}
        <p className="mt-6 text-center text-sm">
          <Link href="/auth/login" className="font-semibold text-brand-blue">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
