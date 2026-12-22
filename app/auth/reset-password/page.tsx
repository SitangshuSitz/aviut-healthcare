"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PasswordChecklist } from "@/components/PasswordChecklist";
import { ConfirmPasswordField, PasswordInput } from "@/components/inputs";
import { MAX } from "@/lib/limits";
import { isStrongPassword, PASSWORD_ERROR, PASSWORD_MISMATCH } from "@/lib/password";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [doneRole, setDoneRole] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isStrongPassword(password)) {
      setError(PASSWORD_ERROR);
      return;
    }
    if (password !== confirmPassword) {
      setError(PASSWORD_MISMATCH);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setDoneRole(data.role);
      else setError(data.error ?? "Something went wrong. Please try again.");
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
        {doneRole ? (
          <div role="status" className="text-center">
            <h1 className="text-lg font-bold text-brand-navy">Password changed</h1>
            <p className="mt-2 text-sm text-slate-500">You can now log in with your new password.</p>
            {/* Opens the right tab for this account */}
            <Link href={`/auth/login${doneRole === "EMPLOYER" ? "?role=employer" : ""}`} className="btn-primary mt-5 w-full py-2.5">
              Log in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h1 className="text-center text-lg font-bold text-brand-navy">Choose a new password</h1>
            <div>
              <label className="label" htmlFor="password">New password</label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                aria-describedby="password-rules"
                maxLength={MAX.password}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <PasswordChecklist id="password-rules" password={password} />
            </div>
            <ConfirmPasswordField label="Confirm new password" password={password} value={confirmPassword} onChange={setConfirmPassword} />
            {error && <p role="alert" className="text-sm text-brand-red">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? "Saving..." : "Save new password"}
            </button>
            <p className="text-center text-sm">
              <Link href="/auth/forgot-password" className="font-semibold text-brand-blue">
                Send me a new link
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
