import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { ApplicationStatusSelect } from "@/components/ApplicationStatusSelect";
import { EmployerNote } from "@/components/EmployerNote";
import { CredentialList, InterviewSummary, PipelineSteps, Timeline } from "@/components/pipeline";
import { InterviewEmployerActions, NextStepPanel, WithdrawOfferButton } from "@/components/pipeline-actions";
import { AppPage, SubscriptionRequired } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { formatDate, splitSkills } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { Icon } from "@/components/Icon";

export default async function EmployerApplicationPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { action?: string };
}) {
  const { profile } = await requireEmployer();

  const app = await prisma.application.findUnique({
    where: { id: params.id },
    include: {
      job: true,
      offer: true,
      interviews: { include: { slots: { orderBy: { startsAt: "asc" } } }, orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
      jobSeeker: {
        include: {
          user: { select: { name: true, email: true } },
          credentials: { orderBy: [{ type: "asc" }, { createdAt: "asc" }] },
        },
      },
    },
  });
  if (!app || app.job.employerId !== profile.id) notFound();

  const active = isSubscriptionActive(profile);
  const s = app.jobSeeker;
  const ended = ["HIRED", "REJECTED", "WITHDRAWN", "DECLINED"].includes(app.status);
  const openInterviews = app.interviews.filter((i) => ["PROPOSED", "CONFIRMED"].includes(i.status));
  const interviewDone = app.interviews.some((i) => i.status === "COMPLETED");
  // ?action=interview|offer (from the stage dropdown) opens that form straight away
  const initialOpen = searchParams.action === "interview" || searchParams.action === "offer" ? searchParams.action : null;
  const pastInterviews = app.interviews.filter((i) => !["PROPOSED", "CONFIRMED"].includes(i.status));
  const skills = splitSkills(s.skills);
  const required = splitSkills(app.job.requiredCertifications);
  const hasCredential = (name: string) =>
    s.credentials.some((c) => c.name.toLowerCase().includes(name.toLowerCase()) && !(c.expiresAt && c.expiresAt < new Date()));

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage>
        <Link href={`/employer/jobs/${app.job.id}`} className="text-sm text-brand-blue">
          ← {app.job.title}
        </Link>

        {!active ? (
          <div className="mt-4">
            <SubscriptionRequired what="see applicant details and move candidates through hiring" />
          </div>
        ) : (
          <div className="mt-4 grid gap-5 lg:grid-cols-3">
            {/* Left: candidate */}
            <div className="space-y-5 lg:col-span-2">
              <div className="panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold text-brand-navy">{s.user.name}</h1>
                    {s.headline && <p className="text-sm text-slate-600">{s.headline}</p>}
                    <p className="mt-1 text-xs text-slate-500">
                      {[
                        s.specialty,
                        s.yearsExperience ? `${s.yearsExperience} yrs experience` : "Fresher",
                        s.location,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <ApplicationStatusSelect applicationId={app.id} status={app.status} interviewDone={interviewDone} onPage />
                </div>
                <div className="mt-4">
                  <PipelineSteps status={app.status} events={[...app.events].reverse()} />
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  <a href={`mailto:${s.user.email}`} className="btn-secondary gap-1.5 px-3 py-1.5 text-xs">
                    <Icon name="mail" className="h-3.5 w-3.5" /> {s.user.email}
                  </a>
                  {s.phone && (
                    <a href={`tel:${s.phone}`} className="btn-secondary gap-1.5 px-3 py-1.5 text-xs">
                      <Icon name="phone" className="h-3.5 w-3.5" /> {s.phone}
                    </a>
                  )}
                  {s.resumeUrl && (
                    <a href={s.resumeUrl} target="_blank" rel="noopener noreferrer nofollow" className="btn-secondary px-3 py-1.5 text-xs">
                      Résumé ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Next step */}
              {!ended && (
                <div id="next-step" className="panel scroll-mt-20 space-y-4">
                  <h2 className="font-semibold text-brand-navy">Next step</h2>

                  {openInterviews.map((i) => (
                    <div key={i.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <InterviewSummary interview={i} />
                      <div className="mt-3">
                        <InterviewEmployerActions interviewId={i.id} status={i.status} />
                      </div>
                    </div>
                  ))}

                  {app.offer?.status === "SENT" && (
                    <div className="rounded-lg border border-brand-gold/40 bg-brand-gold/5 p-4 text-sm">
                      <p className="font-medium text-brand-navy">
                        Offer sent: ₹{app.offer.salaryMonthly.toLocaleString("en-IN")}/month, joining {formatDate(app.offer.joiningDate)}
                      </p>
                      <p className="text-slate-500">Waiting for the candidate to accept or decline.</p>
                      <div className="mt-2">
                        <WithdrawOfferButton applicationId={app.id} />
                      </div>
                    </div>
                  )}

                  <NextStepPanel
                    applicationId={app.id}
                    status={app.status}
                    interviewDone={interviewDone}
                    initialOpen={initialOpen}
                    hasOpenInterview={openInterviews.length > 0}
                    offer={
                      app.offer?.status === "SENT"
                        ? {
                            salaryMonthly: app.offer.salaryMonthly,
                            joiningDate: app.offer.joiningDate.toISOString().slice(0, 10),
                            message: app.offer.message,
                          }
                        : null
                    }
                  />
                </div>
              )}

              {app.status === "HIRED" && app.offer?.status === "ACCEPTED" && (
                <div className="panel border-brand-green/40 bg-brand-green/5 text-sm">
                  <p className="font-semibold text-brand-green">Offer accepted</p>
                  <p className="text-slate-600">
                    ₹{app.offer.salaryMonthly.toLocaleString("en-IN")}/month · Joining {formatDate(app.offer.joiningDate)}
                  </p>
                </div>
              )}

              <div className="panel">
                <h2 className="font-semibold text-brand-navy">Licences & certifications</h2>
                {required.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500">This job requires:</span>
                    {required.map((r) => (
                      <span
                        key={r}
                        className={`badge gap-1 ${hasCredential(r) ? "bg-brand-green/15 text-brand-green" : "bg-brand-red/10 text-brand-red"}`}
                      >
                        <Icon name={hasCredential(r) ? "check" : "x"} className="h-3 w-3" strokeWidth={3} /> {r}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2">
                  <CredentialList credentials={s.credentials} />
                </div>
              </div>

              <div className="panel space-y-3 text-sm">
                <h2 className="font-semibold text-brand-navy">Profile</h2>
                {(s.college || s.graduationYear) && (
                  <p>
                    <span className="text-slate-500">Education: </span>
                    {s.college}
                    {s.graduationYear && ` (${s.graduationYear})`}
                  </p>
                )}
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((sk) => (
                      <span key={sk} className="badge bg-slate-100 text-slate-600">
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
                {s.about && <p className="whitespace-pre-line text-slate-600">{s.about}</p>}
                {app.coverNote && (
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs font-medium text-slate-400">Cover note</p>
                    <p className="whitespace-pre-line text-slate-600">{app.coverNote}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right: notes + history */}
            <div className="space-y-5">
              <div className="panel">
                <EmployerNote applicationId={app.id} initialNote={app.employerNote} />
              </div>
              {pastInterviews.length > 0 && (
                <div className="panel space-y-3">
                  <h2 className="font-semibold text-brand-navy">Past interviews</h2>
                  {pastInterviews.map((i) => (
                    <div key={i.id} className="text-sm text-slate-500">
                      {i.status === "COMPLETED" ? "Done" : "Cancelled"} · {i.scheduledAt ? formatDate(i.scheduledAt) : formatDate(i.createdAt)}
                    </div>
                  ))}
                </div>
              )}
              <div className="panel">
                <h2 className="mb-3 font-semibold text-brand-navy">History</h2>
                <Timeline events={app.events} viewer="EMPLOYER" />
              </div>
            </div>
          </div>
        )}
      </AppPage>
    </div>
  );
}
