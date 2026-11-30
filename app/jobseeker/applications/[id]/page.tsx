import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { WithdrawButton } from "@/components/WithdrawButton";
import { PipelineSteps, Timeline } from "@/components/pipeline";
import { PickInterviewSlot, RespondToOffer } from "@/components/pipeline-actions";
import { AppPage, ApplicationBadge } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { WITHDRAWABLE_STATUSES, formatDate, formatDateTime, interviewModeLabel, statusInfo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function CandidateApplicationPage({ params }: { params: { id: string } }) {
  const { profile } = await requireJobSeeker();

  const app = await prisma.application.findUnique({
    where: { id: params.id },
    include: {
      job: { include: { employer: { select: { companyName: true, city: true } } } },
      offer: true,
      interviews: { include: { slots: { orderBy: { startsAt: "asc" } } }, orderBy: { createdAt: "desc" } },
      // The candidate sees the timeline, but never the company's private note
      events: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!app || app.jobSeekerId !== profile.id) notFound();

  const proposed = app.interviews.find((i) => i.status === "PROPOSED");
  const confirmed = app.interviews.find((i) => i.status === "CONFIRMED");
  const openOffer = app.offer?.status === "SENT" && app.status === "OFFERED" ? app.offer : null;

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-3xl">
        <Link href="/jobseeker/applications" className="text-sm text-brand-blue">
          ← My applications
        </Link>

        <div className="panel mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link href={`/jobs/${app.job.id}`} className="text-xl font-bold text-brand-navy hover:text-brand-blue">
                {app.job.title}
              </Link>
              <p className="text-sm text-slate-500">
                {app.job.employer.companyName} · {app.job.location}
              </p>
            </div>
            <ApplicationBadge status={app.status} />
          </div>
          <div className="mt-4">
            <PipelineSteps status={app.status} events={[...app.events].reverse()} />
          </div>
          <p className="mt-3 text-sm text-slate-600">{statusInfo(app.status).studentHint}</p>
        </div>

        {/* Things the candidate needs to act on */}
        {openOffer && (
          <div className="panel mt-4 border-brand-gold/50 bg-brand-gold/5">
            <h2 className="font-semibold text-brand-navy">You have a job offer</h2>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Monthly salary</dt>
                <dd className="text-lg font-bold text-brand-navy">₹{openOffer.salaryMonthly.toLocaleString("en-IN")}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Joining date</dt>
                <dd className="text-lg font-bold text-brand-navy">{formatDate(openOffer.joiningDate)}</dd>
              </div>
            </dl>
            {openOffer.message && <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{openOffer.message}</p>}
            <div className="mt-4">
              <RespondToOffer applicationId={app.id} />
            </div>
          </div>
        )}

        {proposed && (
          <div className="panel mt-4 border-l-4 border-l-brand-navy">
            <h2 className="font-semibold text-brand-navy">Interview invitation</h2>
            <p className="mt-1 text-sm text-slate-600">
              {interviewModeLabel(proposed.mode)} · {proposed.durationMins} min
              {proposed.location && ` · ${proposed.location}`}
            </p>
            {proposed.notes && <p className="mt-1 text-sm text-slate-500">{proposed.notes}</p>}
            <div className="mt-4">
              <PickInterviewSlot
                interviewId={proposed.id}
                slots={proposed.slots.map((s) => ({ id: s.id, startsAt: s.startsAt.toISOString() }))}
              />
            </div>
          </div>
        )}

        {confirmed && confirmed.scheduledAt && (
          <div className="panel mt-4 border-brand-green/40 bg-brand-green/5 text-sm">
            <h2 className="font-semibold text-brand-navy">Interview confirmed</h2>
            <p className="mt-1 text-base font-semibold text-brand-navy">{formatDateTime(confirmed.scheduledAt)}</p>
            <p className="text-slate-600">
              {interviewModeLabel(confirmed.mode)} · {confirmed.durationMins} min
            </p>
            {confirmed.location &&
              (/^https?:\/\//i.test(confirmed.location) ? (
                <a href={confirmed.location} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-blue hover:underline">
                  Join link ↗
                </a>
              ) : (
                <p className="text-slate-600">{confirmed.location}</p>
              ))}
            {confirmed.notes && <p className="mt-1 text-slate-500">{confirmed.notes}</p>}
          </div>
        )}

        {app.status === "HIRED" && app.offer?.status === "ACCEPTED" && (
          <div className="panel mt-4 border-brand-green/40 bg-brand-green/5 text-sm">
            <p className="font-semibold text-brand-green">You accepted this offer. Congratulations!</p>
            <p className="text-slate-600">
              ₹{app.offer.salaryMonthly.toLocaleString("en-IN")}/month · Joining {formatDate(app.offer.joiningDate)}
            </p>
          </div>
        )}

        <div className="panel mt-4">
          <h2 className="mb-3 font-semibold text-brand-navy">History</h2>
          <Timeline events={app.events} viewer="CANDIDATE" />
        </div>

        {app.coverNote && (
          <div className="panel mt-4 text-sm">
            <h2 className="font-semibold text-brand-navy">Your cover note</h2>
            <p className="mt-1 whitespace-pre-line text-slate-600">{app.coverNote}</p>
          </div>
        )}

        {WITHDRAWABLE_STATUSES.includes(app.status) && (
          <div className="mt-4 flex justify-end">
            <WithdrawButton applicationId={app.id} />
          </div>
        )}
      </AppPage>
    </div>
  );
}
