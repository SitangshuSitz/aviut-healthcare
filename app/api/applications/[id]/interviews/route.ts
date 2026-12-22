import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX, tooLong } from "@/lib/limits";
import { prisma } from "@/lib/prisma";
import { formatDateTime, interviewModeLabel } from "@/lib/labels";
import { addEvent, employerApplication, setStatus } from "@/lib/pipeline";

const schema = z.object({
  mode: z.enum(["IN_PERSON", "PHONE", "VIDEO"]),
  location: z.string().trim().max(MAX.interviewLocation, tooLong("Location", MAX.interviewLocation)).optional(),
  notes: z.string().trim().max(MAX.interviewNotes, tooLong("Note", MAX.interviewNotes)).optional(),
  durationMins: z.number().int().min(10).max(240).default(30),
  slots: z
    .array(z.string().datetime({ offset: true }))
    .min(1, "Add at least one time slot")
    .max(3, "Offer up to 3 time slots"),
});

// Employer proposes interview time slots; the candidate then picks one.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const res = await employerApplication(params.id);
  if ("error" in res) return res.error;
  const { app } = res;

  // Strict pipeline: interviews only after screening
  if (app.status === "APPLIED") {
    return NextResponse.json({ error: "Move the candidate to Screening before scheduling an interview." }, { status: 409 });
  }
  if (!["SCREENING", "INTERVIEW"].includes(app.status)) {
    return NextResponse.json({ error: "You can't schedule an interview at this stage." }, { status: 409 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  const { slots, ...details } = parsed.data;

  const times = slots.map((s) => new Date(s));
  if (times.some((t) => t.getTime() < Date.now())) {
    return NextResponse.json({ error: "Interview times must be in the future" }, { status: 400 });
  }

  const interview = await prisma.$transaction(async (tx) => {
    // Replace any proposal the candidate hasn't answered yet
    await tx.interview.updateMany({ where: { applicationId: app.id, status: "PROPOSED" }, data: { status: "CANCELLED" } });
    const created = await tx.interview.create({
      data: {
        ...details,
        location: details.location || null,
        notes: details.notes || null,
        applicationId: app.id,
        slots: { create: times.map((startsAt) => ({ startsAt })) },
      },
    });
    await addEvent(tx, {
      applicationId: app.id,
      actor: "EMPLOYER",
      type: "INTERVIEW",
      message: `${interviewModeLabel(details.mode)} interview proposed: ${times.map((t) => formatDateTime(t)).join(" / ")}`,
    });
    await setStatus(tx, app, "INTERVIEW", "EMPLOYER");
    return created;
  });

  return NextResponse.json({ interview });
}
