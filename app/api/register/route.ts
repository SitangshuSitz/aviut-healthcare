import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { isEmailConfigured } from "@/lib/email";
import { MAX, RANGE, tooLong } from "@/lib/limits";
import { isStrongPassword, PASSWORD_ERROR } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { SUPPORT_EMAIL } from "@/lib/site";
import { checkEmailDomain, codeSentRecently, sendVerificationCode } from "@/lib/verify-email";

const schema = z.object({
  role: z.enum(["EMPLOYER", "JOBSEEKER"]),
  name: z.string().trim().min(2, "Name is too short").max(MAX.personName, tooLong("Name", MAX.personName)),
  email: z.string().email("Enter a valid email address").max(MAX.email, tooLong("Email", MAX.email)),
  password: z.string().max(MAX.password, tooLong("Password", MAX.password)).refine(isStrongPassword, PASSWORD_ERROR),
  companyName: z.string().trim().max(MAX.companyName, tooLong("Company name", MAX.companyName)).optional(),
  specialty: z.string().trim().max(MAX.specialty, tooLong("Specialty", MAX.specialty)).optional(),
  college: z.string().trim().max(MAX.college, tooLong("College", MAX.college)).optional(),
  graduationYear: z
    .number()
    .int()
    .min(RANGE.year.min, "Enter a valid graduation year")
    .max(RANGE.year.max, "Enter a valid graduation year")
    .optional(),
});

const emailTaken = () => NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { role, name, email, password, companyName, specialty, college, graduationYear } = parsed.data;

  if (role === "EMPLOYER" && !companyName) {
    return NextResponse.json({ error: "Company name is required" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing?.emailVerifiedAt) {
    return emailTaken();
  }
  if (existing && codeSentRecently(existing)) {
    return NextResponse.json(
      { error: "We just sent a code to this email. Please wait a minute, then try again." },
      { status: 429 },
    );
  }

  // Without email set up, codes can't be sent: refuse on the live site, skip the check in development
  const skipCode = !isEmailConfigured() && process.env.NODE_ENV !== "production";
  if (!skipCode) {
    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: `We can't create accounts right now. Please write to ${SUPPORT_EMAIL} for help.` },
        { status: 503 },
      );
    }
    const domain = await checkEmailDomain(email);
    if (domain === "temporary") {
      return NextResponse.json(
        { error: "Temporary email addresses can't be used here. Please use your regular email." },
        { status: 400 },
      );
    }
    if (domain === "dead") {
      return NextResponse.json({ error: "This email address can't receive mail. Please check the spelling." }, { status: 400 });
    }
  }

  const passwordHash = await bcrypt.hash(password, 10);

  let user;
  try {
    // An earlier sign-up that never confirmed this email doesn't get to keep it
    if (existing) await prisma.user.deleteMany({ where: { id: existing.id, emailVerifiedAt: null } });
    user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        role,
        passwordHash,
        emailVerifiedAt: skipCode ? new Date() : null,
        ...(role === "EMPLOYER"
          ? { employerProfile: { create: { companyName: companyName! } } }
          : { jobSeekerProfile: { create: { specialty, college: college || undefined, graduationYear } } }),
      },
    });
  } catch (e) {
    // Two sign-ups with the same email at the same moment: the database lets only one through
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return emailTaken();
    throw e;
  }

  const emailSent = skipCode || (await sendVerificationCode(user));
  return NextResponse.json({ id: user.id, needsCode: !skipCode, emailSent });
}
