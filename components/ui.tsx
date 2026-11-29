// Small presentational building blocks for the logged-in student and company pages.
import Link from "next/link";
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
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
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
  const body = (
    <>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="panel block transition hover:border-brand-blue">
      {body}
    </Link>
  ) : (
    <div className="panel">{body}</div>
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
      <p className="font-semibold text-brand-navy">{title}</p>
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
