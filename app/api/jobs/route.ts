import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSubscriptionActive } from "@/lib/access";
import { postingQuota } from "@/lib/billing";
import { jobSchema, openJobsWhere, readJobFilters } from "@/lib/jobs";

export async function GET(req: Request) {
  // Job listings are for members only
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Log in to see jobs" }, { status: 401 });

  const filters = readJobFilters(new URL(req.url).searchParams);

  const jobs = await prisma.job.findMany({
    where: openJobsWhere(filters),
    include: { employer: { select: { companyName: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ jobs });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "EMPLOYER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.employerProfile.findUnique({ where: { userId: session.user.id } });
  if (!profile) return NextResponse.json({ error: "Employer profile not found" }, { status: 404 });

  if (!isSubscriptionActive(profile)) {
    return NextResponse.json(
      { error: "Choose a plan to start posting jobs." },
      { status: 402 }
    );
  }

  // Starter / Growth / Pro: monthly post limit
  const quota = await postingQuota(profile);
  if (quota.limit !== null && quota.used >= quota.limit) {
    return NextResponse.json(
      {
        error: `You've used all ${quota.limit} job posts on your ${quota.plan?.name} plan this billing month. Upgrade your plan to post more.`,
      },
      { status: 402 }
    );
  }

  const body = await req.json();
  const parsed = jobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const job = await prisma.job.create({
    data: { ...parsed.data, employerId: profile.id },
  });

  return NextResponse.json({ job });
}
