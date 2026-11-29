import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSubscriptionActive } from "@/lib/access";
import { EMPLOYER_APPLICATION_STATUSES } from "@/lib/labels";

const employerSchema = z
  .object({
    status: z.enum(EMPLOYER_APPLICATION_STATUSES).optional(),
    employerNote: z.string().max(2000).optional(),
  })
  .refine((d) => d.status !== undefined || d.employerNote !== undefined, { message: "Nothing to update" });

const seekerSchema = z.object({ status: z.literal("WITHDRAWN") });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const application = await prisma.application.findUnique({
    where: { id: params.id },
    include: { job: { include: { employer: true } }, jobSeeker: true },
  });
  const body = await req.json().catch(() => ({}));

  // Candidate withdrawing their own application
  if (session.user.role === "JOBSEEKER") {
    if (!application || application.jobSeeker.userId !== session.user.id) {
      return NextResponse.json({ error: "Application not found" }, { status: 404 });
    }
    if (!seekerSchema.safeParse(body).success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    if (!["APPLIED", "SHORTLISTED"].includes(application.status)) {
      return NextResponse.json({ error: "This application can no longer be withdrawn" }, { status: 409 });
    }
    const updated = await prisma.application.update({ where: { id: params.id }, data: { status: "WITHDRAWN" } });
    return NextResponse.json({ application: updated });
  }

  // Employer updating status or their private note
  if (session.user.role !== "EMPLOYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!application || application.job.employer.userId !== session.user.id) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }
  if (!isSubscriptionActive(application.job.employer)) {
    return NextResponse.json({ error: "An active subscription is required to manage applicants." }, { status: 402 });
  }
  if (application.status === "WITHDRAWN") {
    return NextResponse.json({ error: "The candidate withdrew this application" }, { status: 409 });
  }

  const parsed = employerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const updated = await prisma.application.update({
    where: { id: params.id },
    data: parsed.data,
  });

  return NextResponse.json({ application: updated });
}
