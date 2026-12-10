import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isGoldActive } from "@/lib/access";
import { jobSchema } from "@/lib/jobs";

// Either a status change (close / reopen) or a full edit of the job's details.
const patchSchema = z.union([z.object({ status: z.enum(["DRAFT", "OPEN", "CLOSED"]) }).strict(), jobSchema]);

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  // Job details are for members only
  if (!session?.user) return NextResponse.json({ error: "Log in to see this job" }, { status: 401 });

  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: {
      employer: {
        select: {
          companyName: true,
          companyWebsite: true,
          contactPhone: true,
          city: true,
          about: true,
          user: { select: { email: true } },
        },
      },
    },
  });
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  let canViewContact = false;
  let saved = false;
  let myApplicationStatus: string | null = null;
  if (session?.user?.role === "JOBSEEKER") {
    const seekerProfile = await prisma.jobSeekerProfile.findUnique({ where: { userId: session.user.id } });
    if (seekerProfile) {
      canViewContact = isGoldActive(seekerProfile);
      const [savedRow, application] = await Promise.all([
        prisma.savedJob.findUnique({
          where: { jobSeekerId_jobId: { jobSeekerId: seekerProfile.id, jobId: job.id } },
        }),
        prisma.application.findUnique({
          where: { jobId_jobSeekerId: { jobId: job.id, jobSeekerId: seekerProfile.id } },
        }),
      ]);
      saved = !!savedRow;
      myApplicationStatus = application?.status ?? null;
    }
  }

  const { employer, ...rest } = job;
  return NextResponse.json({
    job: {
      ...rest,
      employer: {
        companyName: employer.companyName,
        companyWebsite: employer.companyWebsite,
        city: employer.city,
        about: employer.about,
        contactEmail: canViewContact ? employer.user.email : null,
        contactPhone: canViewContact ? employer.contactPhone : null,
      },
    },
    canViewContact,
    saved,
    myApplicationStatus,
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "EMPLOYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await prisma.job.findUnique({ where: { id: params.id }, include: { employer: true } });
  if (!job || job.employer.userId !== session.user.id) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const updated = await prisma.job.update({ where: { id: params.id }, data: parsed.data });
  return NextResponse.json({ job: updated });
}
