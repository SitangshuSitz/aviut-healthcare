// Server-side billing rules: turning a paid Razorpay order into an active plan, and job-post limits.
import type { Payment } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { employerPlan, findPlan } from "@/lib/plans";

const DAY = 86_400_000;

/**
 * Activate the plan a payment was for. Renewing the same plan while it's active adds the new
 * period on top of the time left; switching to a different employer plan starts it today.
 * Safe to call twice for the same payment (verify + webhook): only the first call changes anything.
 */
export async function activatePayment(payment: Payment, razorpayPaymentId?: string) {
  const claimed = await prisma.payment.updateMany({
    where: { id: payment.id, status: { not: "PAID" } },
    data: { status: "PAID", ...(razorpayPaymentId ? { razorpayPaymentId } : {}) },
  });
  if (claimed.count === 0) return; // already activated

  const plan = findPlan(payment.planId);
  // Orders created before plan ids existed: one month of the old single plan
  const days = plan?.days ?? 30;
  const now = Date.now();

  if (payment.type === "EMPLOYER_SUBSCRIPTION") {
    const profile = await prisma.employerProfile.findUnique({ where: { userId: payment.userId } });
    if (!profile) return;
    const current = profile.subscriptionExpiresAt?.getTime() ?? 0;
    const samePlanActive = profile.subscriptionStatus === "ACTIVE" && current > now && profile.planId === (plan?.id ?? null);
    const start = samePlanActive ? current : now;
    await prisma.employerProfile.update({
      where: { userId: payment.userId },
      data: {
        subscriptionStatus: "ACTIVE",
        subscriptionExpiresAt: new Date(start + days * DAY),
        planId: plan?.id ?? profile.planId,
      },
    });
  } else {
    const profile = await prisma.jobSeekerProfile.findUnique({ where: { userId: payment.userId } });
    if (!profile) return;
    const current = profile.goldExpiresAt?.getTime() ?? 0;
    const start = profile.isGold && current > now ? current : now;
    await prisma.jobSeekerProfile.update({
      where: { userId: payment.userId },
      data: { isGold: true, goldExpiresAt: new Date(start + days * DAY) },
    });
  }
}

/**
 * Job posts in the current BILLING MONTH, against the plan's monthly limit ("16 job posts / month").
 * A billing month is a 30-day period counted back from the plan's end date: e.g. a plan active
 * until 10 Jan has the billing month 11 Dec – 10 Jan. The count starts again at the next billing month.
 * Renewing or switching plans starts a new billing month.
 * limit = null means unlimited (Quarterly / Yearly, or an older plan without a plan id).
 */
export async function postingQuota(profile: { id: string; planId: string | null; subscriptionExpiresAt: Date | null }) {
  const plan = employerPlan(profile.planId);
  const limit = plan?.postLimit ?? null;
  if (!profile.subscriptionExpiresAt) {
    return { plan, limit, used: 0, remaining: limit, periodStart: null, periodEnd: null };
  }

  // The 30-day billing month that contains today, counted back from the plan's end date
  let periodEnd = profile.subscriptionExpiresAt.getTime();
  while (periodEnd - 30 * DAY > Date.now()) periodEnd -= 30 * DAY;
  const periodStart = new Date(periodEnd - 30 * DAY);

  const used = await prisma.job.count({ where: { employerId: profile.id, createdAt: { gte: periodStart } } });
  return {
    plan,
    limit,
    used,
    remaining: limit === null ? null : Math.max(0, limit - used),
    periodStart,
    periodEnd: new Date(periodEnd),
  };
}

/** "11 Dec 2026 – 10 Jan 2027": the billing month as people read it (end shown as the last day). */
export function billingMonthLabel(q: { periodStart: Date | null; periodEnd: Date | null }) {
  if (!q.periodStart || !q.periodEnd) return null;
  const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return `${fmt(q.periodStart)} – ${fmt(new Date(q.periodEnd.getTime() - 1))}`;
}
