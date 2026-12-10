// The one price list for the whole site: the Pricing page, the Billing pages and Razorpay checkout
// all read from here. Amounts are in rupees.

export type GoldPlan = { id: GoldPlanId; name: string; price: number; period: string; days: number };
export type GoldPlanId = "GOLD_MONTHLY" | "GOLD_YEARLY";

export const JOBSEEKER_GOLD_MONTHLY: GoldPlan = { id: "GOLD_MONTHLY", name: "Gold monthly", price: 299, period: "per month", days: 30 };
export const JOBSEEKER_GOLD_YEARLY: GoldPlan = { id: "GOLD_YEARLY", name: "Gold yearly", price: 2199, period: "per year", days: 365 };
export const GOLD_PLANS: readonly GoldPlan[] = [JOBSEEKER_GOLD_MONTHLY, JOBSEEKER_GOLD_YEARLY];

// Yearly Gold compared with paying monthly for 12 months.
export function goldYearlySaving() {
  const regular = JOBSEEKER_GOLD_MONTHLY.price * 12;
  const saved = regular - JOBSEEKER_GOLD_YEARLY.price;
  return { regular, saved, percent: Math.round((saved / regular) * 100) };
}

export type EmployerPlanId = "STARTER" | "GROWTH" | "PRO" | "QUARTERLY" | "YEARLY";

export type EmployerPlan = {
  id: EmployerPlanId;
  name: string;
  price: number;
  period: string;
  days: number; // how long one payment keeps the plan active
  posts: string;
  postLimit?: number; // job posts per 30 days; unlimited plans leave this out
};

export const EMPLOYER_PLANS: readonly EmployerPlan[] = [
  { id: "STARTER", name: "Starter", price: 399, period: "per month", days: 30, posts: "16 job posts / month", postLimit: 16 },
  { id: "GROWTH", name: "Growth", price: 699, period: "per month", days: 30, posts: "30 job posts / month", postLimit: 30 },
  { id: "PRO", name: "Pro", price: 999, period: "per month", days: 30, posts: "70 job posts / month", postLimit: 70 },
  { id: "QUARTERLY", name: "Quarterly", price: 2199, period: "per quarter", days: 90, posts: "Unlimited job posts" },
  { id: "YEARLY", name: "Yearly", price: 12999, period: "per year", days: 365, posts: "Unlimited job posts" },
];

export type PlanId = EmployerPlanId | GoldPlanId;
export const PLAN_IDS = [...EMPLOYER_PLANS.map((p) => p.id), ...GOLD_PLANS.map((p) => p.id)] as [PlanId, ...PlanId[]];

/** Any paid plan by id, with who can buy it. */
export function findPlan(id: string | null | undefined) {
  const employer = EMPLOYER_PLANS.find((p) => p.id === id);
  if (employer) return { ...employer, audience: "EMPLOYER" as const };
  const gold = GOLD_PLANS.find((p) => p.id === id);
  if (gold) return { ...gold, audience: "JOBSEEKER" as const };
  return null;
}

export function employerPlan(id: string | null | undefined) {
  return EMPLOYER_PLANS.find((p) => p.id === id) ?? null;
}

// Limited plans are compared against the Starter plan's per-post rate.
const BASE_PLAN = EMPLOYER_PLANS[0];
const BASE_RATE = BASE_PLAN.price / BASE_PLAN.postLimit!;

export function perPostPrice(plan: EmployerPlan) {
  return plan.postLimit ? plan.price / plan.postLimit : null;
}

export function limitedPlanSaving(plan: EmployerPlan) {
  if (!plan.postLimit || plan === BASE_PLAN) return null;
  const regular = Math.round(plan.postLimit * BASE_RATE);
  const saved = regular - plan.price;
  if (saved <= 0) return null;
  return { regular, saved, percent: Math.round((saved / regular) * 100) };
}

export function formatPrice(rupees: number) {
  return `₹${rupees.toLocaleString("en-IN")}`;
}
