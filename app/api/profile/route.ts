import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { MAX, PHONE_ERROR, PHONE_PATTERN, RANGE, tooLong } from "@/lib/limits";
import { prisma } from "@/lib/prisma";

// Empty strings from the form are stored as null.
const text = (field: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(field, max))
    .transform((v) => v || null)
    .nullable()
    .optional();

const phone = z
  .string()
  .trim()
  .max(MAX.phone, tooLong("Phone number", MAX.phone))
  .regex(PHONE_PATTERN, PHONE_ERROR)
  .transform((v) => v || null)
  .nullable()
  .optional();

const url = z
  .string()
  .trim()
  .max(MAX.url, tooLong("Link", MAX.url))
  .transform((v) => v || null)
  .refine((v) => v === null || /^https?:\/\//i.test(v), { message: "Links must start with http:// or https://" })
  .nullable()
  .optional();

const name = z.string().trim().min(2, "Name is too short").max(MAX.personName, tooLong("Name", MAX.personName));

const seekerSchema = z.object({
  name,
  headline: text("Headline", MAX.headline),
  specialty: text("Specialty", MAX.specialty),
  yearsExperience: z.number().int().min(RANGE.yearsExperience.min).max(RANGE.yearsExperience.max).nullable().optional(),
  phone,
  college: text("College", MAX.college),
  graduationYear: z.number().int().min(RANGE.year.min).max(RANGE.year.max).nullable().optional(),
  location: text("Location", MAX.location),
  skills: text("Skills", MAX.skills),
  about: text("About", MAX.about),
  resumeUrl: url,
  visibleToEmployers: z.boolean().optional(),
});

const employerSchema = z.object({
  name,
  companyName: z.string().trim().min(2, "Company name is required").max(MAX.companyName, tooLong("Company name", MAX.companyName)),
  companyWebsite: url,
  contactPhone: phone,
  city: text("City", MAX.location),
  bedCount: z.number().int().min(RANGE.bedCount.min).max(RANGE.bedCount.max).nullable().optional(),
  about: text("About", MAX.about),
});

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const userId = session.user.id;

  if (session.user.role === "JOBSEEKER") {
    const parsed = seekerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { name, ...profile } = parsed.data;
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { name } }),
      prisma.jobSeekerProfile.update({ where: { userId }, data: profile }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (session.user.role === "EMPLOYER") {
    const parsed = employerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    const { name, ...profile } = parsed.data;
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { name } }),
      prisma.employerProfile.update({ where: { userId }, data: profile }),
    ]);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
