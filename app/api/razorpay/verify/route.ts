import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import crypto from "crypto";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activatePayment } from "@/lib/billing";

const schema = z.object({
  razorpay_order_id: z.string(),
  razorpay_payment_id: z.string(),
  razorpay_signature: z.string(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;

  const payment = await prisma.payment.findFirst({
    where: { razorpayOrderId: razorpay_order_id, userId: session.user.id },
  });
  if (!payment) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const expected = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "")
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");
  const valid =
    expected.length === razorpay_signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature));

  if (!valid) {
    if (payment.status !== "PAID") {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    }
    return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
  }

  await activatePayment(payment, razorpay_payment_id);
  return NextResponse.json({ success: true });
}
