"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Logo } from "@/components/Logo";
import { PasswordChecklist } from "@/components/PasswordChecklist";
import { VerifyEmailForm } from "@/components/VerifyEmailForm";
import { ConfirmPasswordField, PasswordInput, SuggestInput, YearSelect } from "@/components/inputs";
import { MAX } from "@/lib/limits";
import { SPECIALTIES } from "@/lib/suggestions";
import { isStrongPassword, PASSWORD_ERROR, PASSWORD_MISMATCH } from "@/lib/password";

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get("role") === "employer" ? "EMPLOYER" : "JOBSEEKER";

  const [role, setRole] = useState<"EMPLOYER" | "JOBSEEKER">(initialRole as "EMPLOYER" | "JOBSEEKER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [college, setCollege] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [emailTaken, setEmailTaken] = useState(false);
  const [loading, setLoading] = useState(false);
  // After signing up: waiting for the emailed code
  const [codeStep, setCodeStep] = useState<{ emailSent: boolean } | null>(null);

  async function logIn() {
    const signInRes = await signIn("credentials", { redirect: false, email, password });
    if (signInRes?.error) {
      router.push(`/auth/login${role === "EMPLOYER" ? "?role=employer" : ""}`);
      return;
    }
    router.push(role === "EMPLOYER" ? "/employer/dashboard" : "/jobseeker/dashboard");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEmailTaken(false);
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
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          name,
          email,
          password,
          companyName,
          specialty,
          college,
          graduationYear: graduationYear ? Number(graduationYear) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        setEmailTaken(res.status === 409);
        setLoading(false);
        return;
      }
      if (data.needsCode) {
        setCodeStep({ emailSent: data.emailSent });
        setLoading(false);
        return;
      }
      await logIn();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  if (codeStep) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-12">
        <div className="card w-full max-w-md">
          <div className="mb-6 flex justify-center">
            <Logo size={38} />
          </div>
          <VerifyEmailForm
            email={email}
            initialError={codeStep.emailSent ? null : "We couldn't send the email. Please click \"Send a new code\"."}
            onVerified={logIn}
            onBack={() => setCodeStep(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-12">
      <div className="card w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo size={38} />
        </div>
        <div className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRole("JOBSEEKER")}
            className={`rounded-md py-2 text-sm font-semibold ${
              role === "JOBSEEKER" ? "bg-white text-brand-navy shadow" : "text-slate-500"
            }`}
          >
            Student / Professional
          </button>
          <button
            type="button"
            onClick={() => setRole("EMPLOYER")}
            className={`rounded-md py-2 text-sm font-semibold ${
              role === "EMPLOYER" ? "bg-white text-brand-navy shadow" : "text-slate-500"
            }`}
          >
            Company
          </button>
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-lg font-bold text-brand-navy">
            {role === "EMPLOYER" ? "Create a company account" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {role === "EMPLOYER"
              ? "Post jobs and hire healthcare staff."
              : "Find internships, first jobs and your next healthcare role."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">{role === "EMPLOYER" ? "Your Name" : "Full Name"}</label>
            <input className="input" autoComplete="name" maxLength={MAX.personName} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          {role === "EMPLOYER" && (
            <div>
              <label className="label">Company / Hospital / Facility Name</label>
              <input
                className="input"
                autoComplete="organization"
                maxLength={MAX.companyName}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>
          )}
          {role === "JOBSEEKER" && (
            <div>
              <label className="label">Specialty (optional)</label>
              <SuggestInput
                options={SPECIALTIES}
                className="input"
                placeholder="e.g. Registered Nurse"
                maxLength={MAX.specialty}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
              />
            </div>
          )}
          {role === "JOBSEEKER" && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="label">College / Institute (optional)</label>
                <input
                  className="input"
                  placeholder="For students and recent grads"
                  maxLength={MAX.college}
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Grad. year</label>
                <YearSelect
                  className="input"
                  emptyLabel="Year"
                  aria-label="Graduation year"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>
            </div>
          )}
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              autoComplete="email"
              maxLength={MAX.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-describedby="password-rules"
              className="input"
              maxLength={MAX.password}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <PasswordChecklist id="password-rules" password={password} />
          </div>
          <ConfirmPasswordField label="Confirm password" password={password} value={confirmPassword} onChange={setConfirmPassword} />
          {error && (
            <div role="alert" className="text-sm text-brand-red">
              <p>{error}</p>
              {emailTaken && (
                <p className="mt-1 text-slate-500">
                  <Link href="/auth/login" className="font-semibold text-brand-blue">
                    Log in
                  </Link>{" "}
                  or{" "}
                  <Link href="/auth/forgot-password" className="font-semibold text-brand-blue">
                    reset your password
                  </Link>
                </p>
              )}
            </div>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? "Creating account..." : `Create ${role === "EMPLOYER" ? "Company" : "Student / Professional"} Account`}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href={`/auth/login${role === "EMPLOYER" ? "?role=employer" : ""}`}
            className="font-semibold text-brand-blue"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
