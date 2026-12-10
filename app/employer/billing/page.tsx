import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { PricingPlans } from "@/components/PricingPlans";
import { AppPage, PageHeader } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { billingMonthLabel, postingQuota } from "@/lib/billing";
import { formatDate } from "@/lib/labels";
import { employerPlan, formatPrice } from "@/lib/plans";

export default async function EmployerBillingPage() {
  const { user, profile } = await requireEmployer();
  const active = isSubscriptionActive(profile);
  const plan = employerPlan(profile.planId);
  const quota = active ? await postingQuota(profile) : null;
  const daysLeft = active && profile.subscriptionExpiresAt
    ? Math.max(0, Math.ceil((profile.subscriptionExpiresAt.getTime() - Date.now()) / 86_400_000))
    : 0;

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-6xl">
        <PageHeader title="Billing & plan" subtitle="Choose the plan that fits how much you hire." />

        {/* Current plan */}
        <div className="panel mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Current plan</p>
            <p className="mt-1 text-xl font-semibold text-brand-navy">
              {active ? (plan ? plan.name : "Active plan") : "No plan"}
            </p>
            <p className="text-sm text-slate-500">
              {active
                ? `${plan ? `${formatPrice(plan.price)} ${plan.period} · ` : ""}Active until ${formatDate(profile.subscriptionExpiresAt!)} (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`
                : "Choose a plan below to start posting jobs."}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Job posts this billing month</p>
            {active && quota ? (
              quota.limit === null ? (
                <>
                  <p className="mt-1 text-xl font-semibold text-brand-navy">{quota.used} posted</p>
                  <p className="mt-1 text-xs text-slate-500">Unlimited on your plan</p>
                  {billingMonthLabel(quota) && (
                    <p className="text-xs text-slate-500">Billing month: {billingMonthLabel(quota)}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="mt-1 text-xl font-semibold text-brand-navy">
                    {quota.used} of {quota.limit} used
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${quota.remaining === 0 ? "bg-brand-red" : "bg-brand-navy"}`}
                      style={{ width: `${Math.min(100, (quota.used / quota.limit) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {quota.remaining === 0
                      ? `Limit reached. The count starts again on ${formatDate(quota.periodEnd!)}`
                      : `${quota.remaining} post${quota.remaining === 1 ? "" : "s"} left`}
                  </p>
                  {billingMonthLabel(quota) && (
                    <p className="text-xs text-slate-500">
                      Billing month: <span className="font-medium text-slate-700">{billingMonthLabel(quota)}</span>
                    </p>
                  )}
                </>
              )
            ) : (
              <p className="mt-1 text-xl font-semibold text-slate-400">-</p>
            )}
          </div>
          <div className="flex items-start sm:justify-end">
            {active && quota?.remaining !== 0 ? (
              <Link href="/employer/jobs/new" className="btn-primary">
                + Post a job
              </Link>
            ) : (
              <span className={`badge ${active ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-600"}`}>
                {active ? "Monthly limit reached: upgrade to post more" : "Posting jobs needs a plan"}
              </span>
            )}
          </div>
        </div>

        <h2 className="app-title mt-10 text-xl">{active ? "Change or renew your plan" : "Choose a plan"}</h2>
        <p className="mt-1 text-sm text-slate-500">
          Job-post limits count per <strong>billing month</strong>: a 30-day period based on your plan dates (not the
          calendar month). Renewing the same plan adds time on top of what&apos;s left. Switching to a different plan
          starts it today, with a fresh billing month.
        </p>
        <div className="mt-5">
          <PricingPlans
            only="employer"
            checkout={{ userName: user.name ?? "", userEmail: user.email ?? "", currentPlanId: active ? profile.planId : null }}
          />
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Payments are processed securely by Razorpay. While test keys are configured, no real money is charged.
        </p>
      </AppPage>
    </div>
  );
}
