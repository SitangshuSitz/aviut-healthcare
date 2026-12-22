import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { codeSentRecently, sendVerificationCode } from "@/lib/verify-email";

const schema = z.object({ email: z.string().trim().toLowerCase().max(MAX.email).email() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, emailVerifiedAt: true, verifyCodeSentAt: true },
  });
  if (user && !user.emailVerifiedAt) {
    if (codeSentRecently(user)) {
      return NextResponse.json({ error: "We just sent a code. Please wait a minute before asking for another." }, { status: 429 });
    }
    if (!(await sendVerificationCode(user))) {
      return NextResponse.json({ error: "We couldn't send the email. Please try again in a moment." }, { status: 502 });
    }
  }
  return NextResponse.json({ ok: true });
}
