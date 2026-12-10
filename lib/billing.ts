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
 * Job posts used in the current 30-day window of the employer's plan.
 * limit = null means unlimited (Quarterly / Yearly, or an older plan without a plan id).
 */
export async function postingQuota(profile: { id: string; planId: string | null; subscriptionExpiresAt: Date | null }) {
  const plan = employerPlan(profile.planId);
  const limit = plan?.postLimit ?? null;
  if (!limit || !profile.subscriptionExpiresAt) return { plan, limit: null, used: 0, remaining: null, resetsAt: null };

  // Monthly windows counted back from the plan's end date
  const end = profile.subscriptionExpiresAt.getTime();
  let windowEnd = end;
  while (windowEnd - 30 * DAY > Date.now()) windowEnd -= 30 * DAY;
  const windowStart = new Date(windowEnd - 30 * DAY);

  const used = await prisma.job.count({ where: { employerId: profile.id, createdAt: { gte: windowStart } } });
  return { plan, limit, used, remaining: Math.max(0, limit - used), resetsAt: new Date(windowEnd) };
}
