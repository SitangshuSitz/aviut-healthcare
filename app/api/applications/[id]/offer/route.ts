import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX, RANGE, tooLong } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/labels";
import { addEvent, candidateApplication, employerApplication, setStatus } from "@/lib/pipeline";

const offerSchema = z.object({
  salaryMonthly: z.number().int().positive("Enter the monthly salary").max(RANGE.salary.max, "That monthly salary is too high"),
  joiningDate: z.string().date("Pick a joining date"),
  message: z.string().trim().max(MAX.message, tooLong("Message", MAX.message)).optional(),
});

const responseSchema = z.object({ response: z.enum(["ACCEPT", "DECLINE"]) });

// Employer sends (or updates) an offer.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const res = await employerApplication(params.id);
  if ("error" in res) return res.error;
  const { app } = res;

  // Strict pipeline: an offer needs a finished interview (or it's an update to an open offer)
  if (app.status !== "OFFERED") {
    if (app.status !== "INTERVIEW") {
      return NextResponse.json({ error: "Interview the candidate before sending an offer." }, { status: 409 });
    }
    const interviewDone = await prisma.interview.count({ where: { applicationId: app.id, status: "COMPLETED" } });
    if (!interviewDone) {
      return NextResponse.json({ error: "Mark the interview as done before sending an offer." }, { status: 409 });
    }
  }
  const parsed = offerSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });

  const data = {
    salaryMonthly: parsed.data.salaryMonthly,
    joiningDate: new Date(parsed.data.joiningDate),
    message: parsed.data.message || null,
    status: "SENT",
    respondedAt: null,
  };
  if (data.joiningDate.getTime() < Date.now() - 86_400_000) {
    return NextResponse.json({ error: "Joining date can't be in the past" }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.offer.upsert({ where: { applicationId: app.id }, create: { ...data, applicationId: app.id }, update: data });
    await addEvent(tx, {
      applicationId: app.id,
      actor: "EMPLOYER",
      type: "OFFER",
      message: `${app.offer ? "Offer updated" : "Offer sent"}: ₹${data.salaryMonthly.toLocaleString("en-IN")}/month, joining ${formatDate(data.joiningDate)}`,
    });
    await setStatus(tx, app, "OFFERED", "EMPLOYER");
  });
  return NextResponse.json({ ok: true });
}

// Employer withdraws the offer; the application goes back to the interview stage.
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const res = await employerApplication(params.id);
  if ("error" in res) return res.error;
  const { app } = res;
  if (app.offer?.status !== "SENT") return NextResponse.json({ error: "There's no open offer" }, { status: 409 });

  await prisma.$transaction(async (tx) => {
    await tx.offer.update({ where: { id: app.offer!.id }, data: { status: "WITHDRAWN" } });
    await addEvent(tx, { applicationId: app.id, actor: "EMPLOYER", type: "OFFER", message: "Offer withdrawn" });
    await setStatus(tx, app, "INTERVIEW", "EMPLOYER");
  });
  return NextResponse.json({ ok: true });
}

// Candidate accepts or declines.
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const res = await candidateApplication(params.id);
  if ("error" in res) return res.error;
  const { app } = res;
  const parsed = responseSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (app.offer?.status !== "SENT" || app.status !== "OFFERED") {
    return NextResponse.json({ error: "This offer is no longer open" }, { status: 409 });
  }

  const accept = parsed.data.response === "ACCEPT";
  await prisma.$transaction(async (tx) => {
    await tx.offer.update({
      where: { id: app.offer!.id },
      data: { status: accept ? "ACCEPTED" : "DECLINED", respondedAt: new Date() },
    });
    await addEvent(tx, {
      applicationId: app.id,
      actor: "CANDIDATE",
      type: "OFFER",
      message: accept ? "Candidate accepted the offer" : "Candidate declined the offer",
    });
    await setStatus(tx, app, accept ? "HIRED" : "DECLINED", "CANDIDATE");
  });
  return NextResponse.json({ ok: true });
}
