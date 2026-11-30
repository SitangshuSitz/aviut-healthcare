"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Logo } from "@/components/Logo";
import { isStaticSite } from "@/lib/site";

type NavLink = { href: string; label: string };

/**
 * Per role: everyday pages (main bar), one primary action (button) and
 * account/settings pages (dropdown under the user's name).
 */
type RoleNav = { main: NavLink[]; action?: NavLink; account: NavLink[]; roleLabel: string; home: string };

const PUBLIC_LINKS: NavLink[] = [
  { href: "/jobseekers", label: "For Job Seekers" },
  { href: "/employers", label: "For Employers" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const NAV: Record<string, RoleNav> = {
  JOBSEEKER: {
    main: [
      { href: "/jobseeker/dashboard", label: "Dashboard" },
      { href: "/jobseeker/jobs", label: "Find Jobs" },
      { href: "/jobseeker/applications", label: "Applications" },
      { href: "/jobseeker/saved", label: "Saved" },
    ],
    account: [
      { href: "/jobseeker/profile", label: "My profile" },
      { href: "/jobseeker/credentials", label: "Licences & certifications" },
      { href: "/jobseeker/billing", label: "Gold membership" },
    ],
    roleLabel: "Student / Professional",
    home: "/jobseeker/dashboard",
  },
  EMPLOYER: {
    main: [
      { href: "/employer/dashboard", label: "Dashboard" },
      { href: "/employer/applicants", label: "Applicants" },
      { href: "/employer/interviews", label: "Interviews" },
      { href: "/employer/candidates", label: "Candidates" },
    ],
    action: { href: "/employer/jobs/new", label: "+ Post a Job" },
    account: [
      { href: "/employer/profile", label: "Company profile" },
      { href: "/employer/billing", label: "Billing & plan" },
    ],
    roleLabel: "Company account",
    home: "/employer/dashboard",
  },
};

export function Navbar() {
  // The static GitHub Pages build has no SessionProvider, so useSession() must not run there.
  return isStaticSite ? <NavbarView /> : <SessionNavbar />;
}

function SessionNavbar() {
  const { data: session, status } = useSession();
  return (
    <NavbarView
      role={(session?.user as any)?.role}
      name={session?.user?.name ?? undefined}
      loading={status === "loading"}
    />
  );
}

function NavbarView({ role, name, loading }: { role?: string; name?: string; loading?: boolean }) {
  const pathname = usePathname();
  const nav = role ? NAV[role] : undefined;
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header
      className={`sticky top-0 z-40 ${
        // Logged in: navy bar like the aviut.in hero, with a red rule underneath
        nav ? "border-b-2 border-brand-red bg-brand-navy text-white" : "border-b border-slate-200 bg-white/90 backdrop-blur"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
        <Link href={nav?.home ?? "/"} className="shrink-0">
          <Logo size={30} onDark={!!nav} />
        </Link>

        {/* Desktop links */}
        <nav
          className={`hidden flex-1 items-center gap-1 text-sm font-medium lg:flex lg:justify-center ${
            nav ? "text-white/75" : "text-slate-600"
          }`}
        >
          {nav
            ? nav.main.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative rounded-md px-3 py-1.5 hover:bg-white/10 hover:text-white ${
                    isActive(l.href)
                      ? "bg-white/10 text-white after:absolute after:inset-x-3 after:-bottom-[11px] after:h-[3px] after:rounded-full after:bg-brand-sun"
                      : ""
                  }`}
                >
                  {l.label}
                </Link>
              ))
            : (
              <>
                {!isStaticSite && (
                  <Link href="/jobseeker/jobs" className="link-underline px-2 hover:text-brand-blue">
                    Browse Jobs
                  </Link>
                )}
                {PUBLIC_LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="link-underline px-2 hover:text-brand-blue">
                    {l.label}
                  </Link>
                ))}
              </>
            )}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {isStaticSite ? (
            <span className="text-sm font-semibold text-brand-red">Launching soon</span>
          ) : nav ? (
            <>
              {nav.action && (
                <Link
                  href={nav.action.href}
                  // Solid muted red (a see-through red mixes with the navy bar and looks blue/purple)
                  className="btn hidden border border-brand-red bg-[#A9403A] px-3 py-1.5 text-white hover:bg-brand-red sm:inline-flex"
                >
                  {nav.action.label}
                </Link>
              )}
              <AccountMenu name={name ?? ""} nav={nav} />
            </>
          ) : loading ? null : (
            <>
              <Link href="/auth/login" className="btn-secondary">
                Log in
              </Link>
              <Link href="/auth/register" className="btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile: scrollable row of the main links */}
      <nav
        className={`flex gap-4 overflow-x-auto whitespace-nowrap px-4 pb-2.5 text-sm font-medium lg:hidden ${
          nav ? "text-white/75" : "text-slate-600"
        }`}
      >
        {(nav ? [...nav.main, ...(nav.action ? [nav.action] : [])] : PUBLIC_LINKS).map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`${nav ? "hover:text-white" : "hover:text-brand-blue"} ${
              nav && isActive(l.href) ? "text-white underline decoration-brand-sun decoration-2 underline-offset-4" : ""
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** Avatar button with a dropdown: account pages + log out. */
function AccountMenu({ name, nav }: { name: string; nav: RoleNav }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close on outside click, Escape, or navigation
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-white/10"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-sun text-xs font-bold text-brand-navy">
          {initials(name)}
        </span>
        <span className="hidden max-w-[140px] truncate text-sm font-medium text-white xl:block">{name}</span>
        <svg viewBox="0 0 20 20" className={`h-4 w-4 text-white/70 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-lg">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-semibold text-brand-navy">{name}</p>
            <p className="text-xs text-slate-500">{nav.roleLabel}</p>
          </div>
          {nav.account.map((l) => (
            <Link key={l.href} href={l.href} role="menuitem" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-brand-blue">
              {l.label}
            </Link>
          ))}
          <button
            role="menuitem"
            onClick={() => signOut({ callbackUrl: "/" })}
            className={`block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-brand-red ${
              nav.account.length ? "border-t border-slate-100" : ""
            }`}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
