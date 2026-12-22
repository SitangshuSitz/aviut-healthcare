import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { MAX, tooLong } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { EMPLOYER_MOVES, WITHDRAWABLE_STATUSES, statusInfo } from "@/lib/labels";
import { addEvent, candidateApplication, employerApplication, setStatus } from "@/lib/pipeline";

const employerSchema = z
  .object({
    status: z.enum(["APPLIED", "SCREENING", "HIRED", "REJECTED"]).optional(),
    employerNote: z.string().max(MAX.message, tooLong("Note", MAX.message)).optional(),
  })
  .refine((d) => d.status !== undefined || d.employerNote !== undefined, { message: "Nothing to update" });

const candidateSchema = z.object({ status: z.literal("WITHDRAWN") });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const body = await req.json().catch(() => ({}));

  // Candidate withdrawing their own application
  if (session?.user?.role === "JOBSEEKER") {
    const res = await candidateApplication(params.id);
    if ("error" in res) return res.error;
    const { app } = res;
    if (!candidateSchema.safeParse(body).success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    if (!WITHDRAWABLE_STATUSES.includes(app.status)) {
      return NextResponse.json({ error: "This application can no longer be withdrawn" }, { status: 409 });
    }
    await prisma.$transaction(async (tx) => {
      await tx.interview.updateMany({
        where: { applicationId: app.id, status: { in: ["PROPOSED", "CONFIRMED"] } },
        data: { status: "CANCELLED" },
      });
      await setStatus(tx, app, "WITHDRAWN", "CANDIDATE", "Candidate withdrew the application");
    });
    return NextResponse.json({ ok: true });
  }

  // Employer moving the candidate through the pipeline, or editing their private note
  const res = await employerApplication(params.id);
  if ("error" in res) return res.error;
  const { app } = res;

  const parsed = employerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { status, employerNote } = parsed.data;

  // Strict pipeline: only the moves listed in EMPLOYER_MOVES. Interview / offer stages are reached by
  // scheduling an interview or sending an offer, not from here.
  if (status && status !== app.status && !(EMPLOYER_MOVES[app.status] ?? []).includes(status)) {
    const hint =
      ["WITHDRAWN", "DECLINED"].includes(app.status)
        ? "The candidate has left this process."
        : app.status === "HIRED"
          ? "This candidate is already hired."
          : `You can't move from ${statusInfo(app.status).label} to ${statusInfo(status).label}.`;
    return NextResponse.json({ error: hint }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    if (employerNote !== undefined) {
      await tx.application.update({ where: { id: app.id }, data: { employerNote } });
    }
    if (status && status !== app.status) {
      if (app.offer?.status === "SENT") {
        if (status === "HIRED") {
          // Candidate accepted outside the app
          await tx.offer.update({ where: { id: app.offer.id }, data: { status: "ACCEPTED", respondedAt: new Date() } });
          await addEvent(tx, { applicationId: app.id, actor: "EMPLOYER", type: "OFFER", message: "Offer acceptance confirmed by the company" });
        } else {
          await tx.offer.update({ where: { id: app.offer.id }, data: { status: "WITHDRAWN" } });
          await addEvent(tx, { applicationId: app.id, actor: "EMPLOYER", type: "OFFER", message: "Offer withdrawn" });
        }
      }
      // Moving back before the interview stage, or rejecting, cancels open interviews
      if (["REJECTED", "SCREENING", "APPLIED"].includes(status)) {
        await tx.interview.updateMany({
          where: { applicationId: app.id, status: { in: ["PROPOSED", "CONFIRMED"] } },
          data: { status: "CANCELLED" },
        });
      }
      await setStatus(tx, app, status, "EMPLOYER");
    }
  });

  return NextResponse.json({ ok: true });
}
