// Server-side helpers for the hiring pipeline: loading an application the caller is allowed
// to act on, and changing its status with a timeline entry.
import type { Prisma } from "@prisma/client";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { isSubscriptionActive } from "@/lib/access";
import { statusInfo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

type Actor = "EMPLOYER" | "CANDIDATE" | "SYSTEM";

export async function addEvent(
  tx: Prisma.TransactionClient,
  e: { applicationId: string; actor: Actor; type: "STATUS" | "INTERVIEW" | "OFFER"; message: string; fromStatus?: string; toStatus?: string }
) {
  await tx.applicationEvent.create({ data: e });
}

/** Change status and record it on the timeline (no-op if unchanged). */
export async function setStatus(
  tx: Prisma.TransactionClient,
  app: { id: string; status: string },
  toStatus: string,
  actor: Actor,
  message?: string
) {
  if (app.status === toStatus) return;
  await tx.application.update({ where: { id: app.id }, data: { status: toStatus } });
  await addEvent(tx, {
    applicationId: app.id,
    actor,
    type: "STATUS",
    fromStatus: app.status,
    toStatus,
    message: message ?? `Moved to ${statusInfo(toStatus).label}`,
  });
  app.status = toStatus;
}

const error = (message: string, status: number) => ({ error: NextResponse.json({ error: message }, { status }) });

/**
 * For API routes: the application, if the logged-in employer owns its job and has an active plan.
 * Returns { app } or { error: Response }.
 */
export async function employerApplication(applicationId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "EMPLOYER") return error("Unauthorized", 401);
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { job: { include: { employer: true } }, offer: true },
  });
  if (!app || app.job.employer.userId !== session.user.id) return error("Application not found", 404);
  if (!isSubscriptionActive(app.job.employer)) return error("An active subscription is required.", 402);
  return { app };
}

/** For API routes: the application, if it belongs to the logged-in candidate. */
export async function candidateApplication(applicationId: string) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "JOBSEEKER") return error("Unauthorized", 401);
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: { jobSeeker: true, offer: true },
  });
  if (!app || app.jobSeeker.userId !== session.user.id) return error("Application not found", 404);
  return { app };
}

export const FINAL_STATUSES = ["HIRED", "REJECTED", "WITHDRAWN", "DECLINED"];

/** What applicant lists load for each card (see components/ApplicantCard.tsx). */
export const applicantCardInclude = {
  job: { select: { id: true, title: true } },
  interviews: { select: { status: true, scheduledAt: true } },
  jobSeeker: {
    select: {
      headline: true,
      specialty: true,
      yearsExperience: true,
      college: true,
      graduationYear: true,
      location: true,
      user: { select: { name: true } },
      credentials: {
        select: { id: true, type: true, name: true, expiresAt: true },
        orderBy: { type: "asc" as const },
      },
    },
  },
} satisfies Prisma.ApplicationInclude;
