import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { MAX, tooLong } from "@/lib/limits";
import { isStrongPassword, PASSWORD_ERROR } from "@/lib/password";
import { isValidResetToken, resetTokenUserId } from "@/lib/password-reset";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  token: z.string().max(500),
  password: z.string().max(MAX.password, tooLong("Password", MAX.password)).refine(isStrongPassword, PASSWORD_ERROR),
});

const badLink = () =>
  NextResponse.json({ error: "This link has expired or was already used. Please ask for a new one." }, { status: 400 });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { token, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { id: resetTokenUserId(token) },
    select: { id: true, passwordHash: true, role: true, emailVerifiedAt: true },
  });
  if (!user || !isValidResetToken(token, user)) return badLink();

  // Matching on the old hash means that if a link is used twice at once, only one change goes through
  const changed = await prisma.user.updateMany({
    where: { id: user.id, passwordHash: user.passwordHash },
    // The link came by email, so using it also proves the address is theirs
    data: { passwordHash: await bcrypt.hash(password, 10), emailVerifiedAt: user.emailVerifiedAt ?? new Date() },
  });
  if (changed.count === 0) return badLink();
  return NextResponse.json({ ok: true, role: user.role });
}
