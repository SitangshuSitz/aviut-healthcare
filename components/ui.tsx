// Small presentational building blocks for the logged-in student and company pages,
// styled after aviut.in: serif titles, prescription-pad rule, medical emblems.
import Link from "next/link";
import { Caduceus, RodOfAsclepius } from "@/components/MedicalEmblem";
import { JOB_STATUS, statusInfo } from "@/lib/labels";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div>
      <div className="relative flex flex-wrap items-end justify-between gap-4 pb-3">
        <div className="relative">
          <h1 className="app-title text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions && <div className="relative flex flex-wrap gap-3">{actions}</div>}
      </div>
      <div className="rx-rule" />
    </div>
  );
}

/** Navy welcome banner for the dashboards, echoing the aviut.in hero. */
export function DashboardHero({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-brand-navy px-6 py-7 text-white shadow-card sm:px-8">
      <RodOfAsclepius className="pointer-events-none absolute -left-3 top-1/2 h-[140%] -translate-y-1/2 -rotate-6 text-white opacity-[0.06]" />
      <div className="absolute inset-y-0 right-0 hidden w-1/4 bg-brand-red/90 md:block" aria-hidden />
      <Caduceus className="pointer-events-none absolute -right-6 top-1/2 hidden h-[120%] -translate-y-1/2 rotate-6 text-white opacity-[0.14] md:block" />
      <div className="relative flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-sun">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand-red" /> {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-slate-200">{subtitle}</p>}
        </div>
        {actions && <div className="relative flex flex-wrap gap-3 md:mr-[12%]">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = "navy",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  href?: string;
  tone?: "navy" | "blue" | "green" | "red" | "gold";
}) {
  const color = {
    navy: "text-brand-navy",
    blue: "text-brand-blue",
    green: "text-brand-green",
    red: "text-brand-red",
    gold: "text-brand-gold",
  }[tone];
  const accent = {
    navy: "border-t-brand-navy",
    blue: "border-t-brand-blue",
    green: "border-t-brand-green",
    red: "border-t-brand-red",
    gold: "border-t-brand-sun",
  }[tone];
  const body = (
    <>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tracking-tight ${color}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </>
  );
  const cls = `panel block border-t-4 ${accent}`;
  return href ? (
    <Link href={href} className={`${cls} transition hover:-translate-y-0.5 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function ApplicationBadge({ status }: { status: string }) {
  const s = statusInfo(status);
  return <span className={`badge ${s.className}`}>{s.label}</span>;
}

export function JobStatusBadge({ status }: { status: string }) {
  const s = JOB_STATUS[status] ?? { label: status, className: "bg-slate-100 text-slate-600" };
  return <span className={`badge ${s.className}`}>{s.label}</span>;
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="panel py-10 text-center">
      <RodOfAsclepius className="mx-auto mb-3 h-12 text-brand-red/30" />
      <p className="app-title text-lg">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{text}</p>}
      {action && (
        <Link href={action.href} className="btn-primary mt-4">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function SubscriptionRequired({ what }: { what: string }) {
  return (
    <div className="panel border-brand-gold/50 bg-brand-gold/5">
      <p className="font-semibold text-brand-navy">Subscription required</p>
      <p className="mt-1 text-sm text-slate-600">An active plan is needed to {what}.</p>
      <Link href="/employer/billing" className="btn-primary mt-4">
        View plans
      </Link>
    </div>
  );
}

export function AppPage({ children, width = "max-w-5xl" }: { children: React.ReactNode; width?: string }) {
  return <div className={`mx-auto ${width} px-4 py-8 sm:py-10`}>{children}</div>;
}
