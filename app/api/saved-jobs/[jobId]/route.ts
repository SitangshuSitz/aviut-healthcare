import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function seekerProfileId() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "JOBSEEKER") return null;
  const profile = await prisma.jobSeekerProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  return profile?.id ?? null;
}

// Save a job
export async function POST(_req: Request, { params }: { params: { jobId: string } }) {
  const jobSeekerId = await seekerProfileId();
  if (!jobSeekerId) return NextResponse.json({ error: "Log in as a student / professional to save jobs" }, { status: 401 });

  const job = await prisma.job.findUnique({ where: { id: params.jobId }, select: { id: true } });
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });

  await prisma.savedJob.upsert({
    where: { jobSeekerId_jobId: { jobSeekerId, jobId: job.id } },
    create: { jobSeekerId, jobId: job.id },
    update: {},
  });
  return NextResponse.json({ saved: true });
}

// Unsave a job
export async function DELETE(_req: Request, { params }: { params: { jobId: string } }) {
  const jobSeekerId = await seekerProfileId();
  if (!jobSeekerId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.savedJob.deleteMany({ where: { jobSeekerId, jobId: params.jobId } });
  return NextResponse.json({ saved: false });
}
