import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Empty strings from the form are stored as null.
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .optional();

const url = z
  .string()
  .trim()
  .transform((v) => v || null)
  .refine((v) => v === null || /^https?:\/\//i.test(v), { message: "Links must start with http:// or https://" })
  .nullable()
  .optional();

const name = z.string().trim().min(2, "Name is too short").max(100);

const seekerSchema = z.object({
  name,
  headline: text(120),
  specialty: text(100),
  yearsExperience: z.number().int().min(0).max(60).nullable().optional(),
  phone: text(20),
  college: text(200),
  graduationYear: z.number().int().min(1950).max(2100).nullable().optional(),
  location: text(100),
  skills: text(500),
  about: text(2000),
  resumeUrl: url,
  visibleToEmployers: z.boolean().optional(),
});

const employerSchema = z.object({
  name,
  companyName: z.string().trim().min(2, "Company name is required").max(150),
  companyWebsite: url,
  contactPhone: text(20),
  city: text(100),
  bedCount: z.number().int().min(0).max(100000).nullable().optional(),
  about: text(2000),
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
