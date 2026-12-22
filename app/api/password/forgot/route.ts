import { NextResponse } from "next/server";
import { z } from "zod";
import { isEmailConfigured, sendEmail } from "@/lib/email";
import { MAX } from "@/lib/limits";
import { createResetToken } from "@/lib/password-reset";
import { prisma } from "@/lib/prisma";
import { SUPPORT_EMAIL } from "@/lib/site";

const schema = z.object({ email: z.string().trim().toLowerCase().max(MAX.email).email() });

// At most one email per address per minute. Kept in memory, so it's per server instance: it stops
// repeated clicks and simple abuse, not a determined attacker.
const GAP_MS = 60_000;
const lastSent = new Map<string, number>();

function sentRecently(email: string) {
  const now = Date.now();
  lastSent.forEach((at, key) => {
    if (now - at > GAP_MS) lastSent.delete(key);
  });
  return lastSent.has(email);
}

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: `We can't send reset emails right now. Please write to ${SUPPORT_EMAIL} for help.` },
      { status: 503 },
    );
  }

  const { email } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, passwordHash: true } });
  // Says so plainly when there's no account. Sign-up already reveals which emails are registered.
  if (!user) return NextResponse.json({ error: "There's no account with this email" }, { status: 404 });
  if (!sentRecently(email)) {
    lastSent.set(email, Date.now());
    // From settings, never from the request: a forged Host header must not decide where the link goes
    const site = process.env.NEXTAUTH_URL ?? "https://www.aviut.in";
    const link = new URL(`/auth/reset-password?token=${encodeURIComponent(createResetToken(user))}`, site).toString();
    try {
      await sendEmail({
        to: email,
        subject: "Reset your Aviut password",
        text: `Someone asked to reset the password for your Aviut account.\n\nChoose a new password: ${link}\n\nThe link works once and expires in 1 hour. If this wasn't you, ignore this email and your password stays the same.`,
        html: `<p>Someone asked to reset the password for your Aviut account.</p><p><a href="${link}">Choose a new password</a></p><p>The link works once and expires in 1 hour. If this wasn't you, ignore this email and your password stays the same.</p>`,
      });
    } catch (e) {
      lastSent.delete(email);
      console.error("Password reset email failed:", e);
      return NextResponse.json({ error: "We couldn't send the email. Please try again in a moment." }, { status: 502 });
    }
  }
  return NextResponse.json({ ok: true });
}
