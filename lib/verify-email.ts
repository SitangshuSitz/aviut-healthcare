import { createHmac, randomInt } from "crypto";
import { resolve4, resolveMx } from "dns/promises";
import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { isTempMailDomain } from "@/lib/temp-mail";

const VALID_FOR_MS = 15 * 60_000;
const RESEND_GAP_MS = 60_000;
const MAX_ATTEMPTS = 5;

function hashCode(userId: string, code: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`verify-email:${userId}:${code}`).digest("hex");
}

/** True if a code went out in the last minute, so another shouldn't be sent yet. */
export function codeSentRecently(user: { verifyCodeSentAt: Date | null }) {
  return !!user.verifyCodeSentAt && Date.now() - user.verifyCodeSentAt.getTime() < RESEND_GAP_MS;
}

/** Emails a new 6-digit code, replacing any earlier one. Returns false if the email couldn't be sent. */
export async function sendVerificationCode(user: { id: string; email: string }) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = new Date();
  // Claiming the send in the database first means two requests at once send only one email
  const claimed = await prisma.user.updateMany({
    where: {
      id: user.id,
      emailVerifiedAt: null,
      OR: [{ verifyCodeSentAt: null }, { verifyCodeSentAt: { lte: new Date(now.getTime() - RESEND_GAP_MS) } }],
    },
    data: {
      verifyCodeHash: hashCode(user.id, code),
      verifyCodeExpiresAt: new Date(now.getTime() + VALID_FOR_MS),
      verifyCodeSentAt: now,
      verifyAttempts: 0,
    },
  });
  if (claimed.count === 0) return true;

  try {
    await sendEmail({
      to: user.email,
      subject: `${code} is your Aviut code`,
      text: `Your Aviut verification code is ${code}\n\nEnter it on the Aviut page to confirm your email. It expires in 15 minutes. If you didn't sign up for Aviut, ignore this email.`,
      html: `<p>Your Aviut verification code is</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>Enter it on the Aviut page to confirm your email. It expires in 15 minutes. If you didn't sign up for Aviut, ignore this email.</p>`,
    });
    return true;
  } catch (e) {
    console.error("Verification email failed:", e);
    // Allow another try straight away
    await prisma.user.updateMany({ where: { id: user.id, emailVerifiedAt: null }, data: { verifyCodeSentAt: null } });
    return false;
  }
}

export async function confirmVerificationCode(email: string, code: string): Promise<"ok" | "wrong" | "expired"> {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true } });
  if (!user || user.emailVerifiedAt) return "expired";

  // Count the attempt before checking it, so parallel guesses can't get past the limit
  const counted = await prisma.user.updateMany({
    where: {
      id: user.id,
      emailVerifiedAt: null,
      verifyAttempts: { lt: MAX_ATTEMPTS },
      verifyCodeExpiresAt: { gt: new Date() },
    },
    data: { verifyAttempts: { increment: 1 } },
  });
  if (counted.count === 0) return "expired";

  const verified = await prisma.user.updateMany({
    where: { id: user.id, emailVerifiedAt: null, verifyCodeHash: hashCode(user.id, code) },
    data: { emailVerifiedAt: new Date(), verifyCodeHash: null, verifyCodeExpiresAt: null },
  });
  return verified.count === 1 ? "ok" : "wrong";
}

/**
 * Checks where an address's mail goes, before we send a code to it:
 * - "dead": the domain definitely can't receive email, e.g. a typo like "gmail.con"
 * - "temporary": a throwaway inbox, either a known service or a domain whose mail one of them handles
 */
export async function checkEmailDomain(email: string): Promise<"ok" | "dead" | "temporary"> {
  const domain = email.split("@")[1].toLowerCase();
  if (isTempMailDomain(domain)) return "temporary";

  const missing = (e: unknown) => ["ENOTFOUND", "ENODATA"].includes((e as { code?: string }).code ?? "");
  const lookup = async () => {
    try {
      const servers = (await resolveMx(domain)).map((r) => r.exchange).filter((host) => host && host !== ".");
      if (servers.some(isTempMailDomain)) return "temporary";
      return servers.length ? "ok" : "dead";
    } catch (e) {
      if (!missing(e)) return "ok"; // our lookup failed: let the emailed code decide
    }
    // Without MX records, mail goes to the domain's own address
    return resolve4(domain).then(
      () => "ok" as const,
      (e) => (missing(e) ? "dead" : "ok"),
    );
  };
  return Promise.race([lookup(), new Promise<"ok">((done) => setTimeout(() => done("ok"), 3000))]);
}
