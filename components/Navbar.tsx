"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Logo } from "@/components/Logo";
import { isStaticSite } from "@/lib/site";

type NavLink = { href: string; label: string };

const PUBLIC_LINKS: NavLink[] = [
  { href: "/jobseekers", label: "For Job Seekers" },
  { href: "/employers", label: "For Employers" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const STUDENT_LINKS: NavLink[] = [
  { href: "/jobseeker/dashboard", label: "Dashboard" },
  { href: "/jobseeker/jobs", label: "Find Jobs" },
  { href: "/jobseeker/saved", label: "Saved" },
  { href: "/jobseeker/applications", label: "Applications" },
  { href: "/jobseeker/profile", label: "Profile" },
  { href: "/jobseeker/billing", label: "Gold" },
];

const COMPANY_LINKS: NavLink[] = [
  { href: "/employer/dashboard", label: "Dashboard" },
  { href: "/employer/jobs/new", label: "Post a Job" },
  { href: "/employer/applicants", label: "Applicants" },
  { href: "/employer/candidates", label: "Find Candidates" },
  { href: "/employer/profile", label: "Company Profile" },
  { href: "/employer/billing", label: "Billing" },
];

export function Navbar() {
  // The static GitHub Pages build has no SessionProvider, so useSession() must not run there.
  return isStaticSite ? <NavbarView /> : <SessionNavbar />;
}

function SessionNavbar() {
  const { data: session } = useSession();
  return <NavbarView role={(session?.user as any)?.role} />;
}

function NavbarView({ role }: { role?: string }) {
  const pathname = usePathname();

  const links =
    role === "JOBSEEKER" ? STUDENT_LINKS : role === "EMPLOYER" ? COMPANY_LINKS : PUBLIC_LINKS;
  const homeHref =
    role === "JOBSEEKER" ? "/jobseeker/dashboard" : role === "EMPLOYER" ? "/employer/dashboard" : "/";

  // "Post a Job" shouldn't also highlight on /employer/jobs/123
  const isActive = (href: string) =>
    pathname === href || (href !== "/employer/jobs/new" && href.split("/").length > 2 && pathname.startsWith(href + "/"));

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href={homeHref}>
          <Logo size={34} />
        </Link>
        <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 lg:flex">
          {!role && !isStaticSite && (
            <Link href="/jobseeker/jobs" className="link-underline hover:text-brand-blue">
              Browse Jobs
            </Link>
          )}
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={
                role
                  ? `rounded-md px-2 py-1 hover:text-brand-blue ${isActive(l.href) ? "bg-brand-blue/10 text-brand-blue" : ""}`
                  : "link-underline hover:text-brand-blue"
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
        {isStaticSite ? (
          <span className="text-sm font-semibold text-brand-red">Launching soon</span>
        ) : (
          <AccountActions />
        )}
      </div>
      <nav className="flex gap-4 overflow-x-auto whitespace-nowrap px-4 pb-3 text-sm font-medium text-slate-600 lg:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`hover:text-brand-blue ${role && isActive(l.href) ? "text-brand-blue underline underline-offset-4" : ""}`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function AccountActions() {
  const { data: session, status } = useSession();

  if (status === "authenticated") {
    const role = (session?.user as any)?.role;
    return (
      <div className="flex items-center gap-3">
        <span className="hidden text-right text-xs leading-tight text-slate-500 sm:block">
          <span className="block font-semibold text-brand-navy">{session.user?.name}</span>
          {role === "EMPLOYER" ? "Company account" : "Student / Professional"}
        </span>
        <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-secondary">
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link href="/auth/login" className="btn-secondary">
        Log in
      </Link>
      <Link href="/auth/register" className="btn-primary">
        Get Started
      </Link>
    </div>
  );
}
