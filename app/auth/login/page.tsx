"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Logo } from "@/components/Logo";

type PortalRole = "JOBSEEKER" | "EMPLOYER";

const PORTALS: Record<
  PortalRole,
  {
    tab: string;
    icon: string;
    title: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    highlights: string[];
    accent: string;
    dashboard: string;
    registerHref: string;
    registerText: string;
  }
> = {
  JOBSEEKER: {
    tab: "Student / Professional",
    icon: "🎓",
    title: "Welcome back",
    subtitle: "Log in to find internships, first jobs and your next healthcare role.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    highlights: [
      "Browse and apply to jobs for free",
      "Track every application in one place",
      "Gold members see employer contact details",
    ],
    accent: "bg-brand-green",
    dashboard: "/jobseeker/dashboard",
    registerHref: "/auth/register?role=jobseeker",
    registerText: "Create a student / professional account",
  },
  EMPLOYER: {
    tab: "Company",
    icon: "🏥",
    title: "Company login",
    subtitle: "Log in to post openings and manage applicants for your facility.",
    emailLabel: "Work email",
    emailPlaceholder: "hr@yourhospital.com",
    highlights: [
      "Post jobs and manage your listings",
      "Shortlist and hire applicants",
      "Manage your subscription and billing",
    ],
    accent: "bg-brand-red",
    dashboard: "/employer/dashboard",
    registerHref: "/auth/register?role=employer",
    registerText: "Register your company",
  },
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<PortalRole>(params.get("role") === "employer" ? "EMPLOYER" : "JOBSEEKER");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const portal = PORTALS[role];

  function switchRole(next: PortalRole) {
    setRole(next);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { redirect: false, email, password, role });
    setLoading(false);

    if (res?.error) {
      if (res.error.startsWith("WRONG_ROLE:")) {
        const actual = res.error.split(":")[1] as PortalRole;
        setError(
          actual === "EMPLOYER"
            ? "This is a company account. Switch to the Company tab to log in."
            : actual === "JOBSEEKER"
              ? "This is a student / professional account. Switch to that tab to log in."
              : "This account can't log in from here."
        );
      } else {
        setError("Invalid email or password");
      }
      return;
    }

    const callbackUrl = params.get("callbackUrl");
    // Only same-site paths ("/x", not "//evil.com") to avoid an open redirect
    const safeCallback =
      callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//") && !callbackUrl.startsWith("/\\")
        ? callbackUrl
        : null;
    router.push(safeCallback ?? portal.dashboard);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-12">
      <div className="card w-full max-w-md overflow-hidden p-0">
        <div className={`h-1.5 w-full transition-colors duration-300 ${portal.accent}`} />
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex justify-center">
            <Logo size={38} />
          </div>

          <div role="tablist" aria-label="Account type" className="mb-6 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
            {(Object.keys(PORTALS) as PortalRole[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={role === key}
                onClick={() => switchRole(key)}
                className={`rounded-md py-2 text-sm font-semibold transition ${
                  role === key ? "bg-white text-brand-navy shadow" : "text-slate-500 hover:text-brand-navy"
                }`}
              >
                <span aria-hidden className="mr-1">{PORTALS[key].icon}</span>
                {PORTALS[key].tab}
              </button>
            ))}
          </div>

          <div key={role} className="animate-[fadeIn_.25s_ease-out]">
            <h1 className="text-center text-lg font-bold text-brand-navy">{portal.title}</h1>
            <p className="mt-1 text-center text-sm text-slate-500">{portal.subtitle}</p>

            <ul className="my-5 space-y-1.5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
              {portal.highlights.map((h) => (
                <li key={h} className="flex gap-2">
                  <span className="text-brand-green">✓</span>
                  {h}
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">{portal.emailLabel}</label>
              <input
                type="email"
                className="input"
                placeholder={portal.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-brand-red">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? "Logging in..." : `Log in as ${role === "EMPLOYER" ? "Company" : "Student / Professional"}`}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{" "}
            <Link href={portal.registerHref} className="font-semibold text-brand-blue">
              {portal.registerText}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
