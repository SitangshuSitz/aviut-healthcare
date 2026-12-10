import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRazorpay } from "@/lib/razorpay";
import { PLAN_IDS, findPlan } from "@/lib/plans";

const schema = z.object({ planId: z.enum(PLAN_IDS) });

// Creates a Razorpay order for one plan from lib/plans.ts. The price always comes from the
// server-side price list, never from the browser.
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
  const plan = findPlan(parsed.data.planId)!;

  if (plan.audience !== session.user.role) {
    return NextResponse.json(
      { error: plan.audience === "EMPLOYER" ? "Only companies can buy this plan" : "Only job seekers can buy Gold" },
      { status: 403 }
    );
  }

  const type = plan.audience === "EMPLOYER" ? "EMPLOYER_SUBSCRIPTION" : "JOBSEEKER_GOLD";
  const amount = plan.price * 100; // paise

  const order = await getRazorpay().orders.create({
    amount,
    currency: "INR",
    receipt: `${plan.id}_${Date.now()}`.slice(0, 40),
    notes: { userId: session.user.id, planId: plan.id },
  });

  await prisma.payment.create({
    data: {
      userId: session.user.id,
      type,
      planId: plan.id,
      amountPaise: amount,
      razorpayOrderId: order.id,
      status: "CREATED",
    },
  });

  return NextResponse.json({
    orderId: order.id,
    amount,
    currency: "INR",
    planName: plan.name,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  });
}
