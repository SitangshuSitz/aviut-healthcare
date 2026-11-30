import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/labels";
import { addEvent, candidateApplication, employerApplication } from "@/lib/pipeline";

const candidateSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("confirm"), slotId: z.string() }),
  z.object({ action: z.literal("request_other_times") }),
]);
const employerSchema = z.object({ action: z.enum(["complete", "cancel"]) });

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const interview = await prisma.interview.findUnique({ where: { id: params.id }, include: { slots: true } });
  if (!interview) return NextResponse.json({ error: "Interview not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));

  if (session?.user?.role === "JOBSEEKER") {
    const res = await candidateApplication(interview.applicationId);
    if ("error" in res) return res.error;
    const parsed = candidateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    if (interview.status !== "PROPOSED") {
      return NextResponse.json({ error: "This interview invitation is no longer open" }, { status: 409 });
    }

    if (parsed.data.action === "confirm") {
      const { slotId } = parsed.data;
      const slot = interview.slots.find((s) => s.id === slotId);
      if (!slot) return NextResponse.json({ error: "Pick one of the offered times" }, { status: 400 });
      if (slot.startsAt.getTime() < Date.now()) {
        return NextResponse.json({ error: "That time has passed. Ask the company for new times." }, { status: 409 });
      }
      await prisma.$transaction(async (tx) => {
        await tx.interview.update({ where: { id: interview.id }, data: { status: "CONFIRMED", scheduledAt: slot.startsAt } });
        await addEvent(tx, {
          applicationId: interview.applicationId,
          actor: "CANDIDATE",
          type: "INTERVIEW",
          message: `Interview confirmed for ${formatDateTime(slot.startsAt)}`,
        });
      });
    } else {
      await prisma.$transaction(async (tx) => {
        await tx.interview.update({ where: { id: interview.id }, data: { status: "CANCELLED" } });
        await addEvent(tx, {
          applicationId: interview.applicationId,
          actor: "CANDIDATE",
          type: "INTERVIEW",
          message: "Candidate asked for different interview times",
        });
      });
    }
    return NextResponse.json({ ok: true });
  }

  const res = await employerApplication(interview.applicationId);
  if ("error" in res) return res.error;
  const parsed = employerSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (!["PROPOSED", "CONFIRMED"].includes(interview.status)) {
    return NextResponse.json({ error: "This interview is already closed" }, { status: 409 });
  }

  const done = parsed.data.action === "complete";
  await prisma.$transaction(async (tx) => {
    await tx.interview.update({ where: { id: interview.id }, data: { status: done ? "COMPLETED" : "CANCELLED" } });
    await addEvent(tx, {
      applicationId: interview.applicationId,
      actor: "EMPLOYER",
      type: "INTERVIEW",
      message: done ? "Interview marked as done" : "Interview cancelled by the company",
    });
  });
  return NextResponse.json({ ok: true });
}
