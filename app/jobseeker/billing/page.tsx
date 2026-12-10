import { Navbar } from "@/components/Navbar";
import { PricingPlans } from "@/components/PricingPlans";
import { AppPage, PageHeader } from "@/components/ui";
import { requireJobSeeker, isGoldActive } from "@/lib/access";
import { formatDate } from "@/lib/labels";
import { findPlan } from "@/lib/plans";
import { prisma } from "@/lib/prisma";

export default async function JobSeekerBillingPage() {
  const { user, profile } = await requireJobSeeker();
  const gold = isGoldActive(profile);

  // Which Gold plan they're on = their latest paid Gold order
  const lastGold = gold
    ? await prisma.payment.findFirst({
        where: { userId: user.id, type: "JOBSEEKER_GOLD", status: "PAID" },
        orderBy: { createdAt: "desc" },
        select: { planId: true },
      })
    : null;
  const plan = findPlan(lastGold?.planId);

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-5xl">
        <PageHeader title="Gold membership" subtitle="Applying is always free. Gold helps you stand out." />

        <div className="panel mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Your membership</p>
            <p className="mt-1 text-xl font-semibold text-brand-navy">{gold ? (plan ? plan.name : "Gold") : "Free"}</p>
            <p className="text-sm text-slate-500">
              {gold
                ? `Gold until ${formatDate(profile.goldExpiresAt!)}. Renewing adds time on top.`
                : "You can browse and apply to every job for free."}
            </p>
          </div>
          <span className={`badge ${gold ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
            {gold ? "Gold member" : "Free member"}
          </span>
        </div>

        <div className="mt-8">
          <PricingPlans
            only="jobseeker"
            checkout={{ userName: user.name ?? "", userEmail: user.email ?? "", currentPlanId: gold ? lastGold?.planId ?? null : null }}
          />
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Payments are processed securely by Razorpay. While test keys are configured, no real money is charged.
        </p>
      </AppPage>
    </div>
  );
}
