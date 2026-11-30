import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { InterviewSummary } from "@/components/pipeline";
import { AppPage, EmptyState, PageHeader, SubscriptionRequired } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export default async function EmployerInterviewsPage() {
  const { profile } = await requireEmployer();
  const active = isSubscriptionActive(profile);

  const interviews = active
    ? await prisma.interview.findMany({
        where: {
          status: { in: ["PROPOSED", "CONFIRMED"] },
          application: { job: { employerId: profile.id } },
        },
        include: {
          slots: { orderBy: { startsAt: "asc" } },
          application: {
            select: { id: true, job: { select: { title: true } }, jobSeeker: { select: { user: { select: { name: true } } } } },
          },
        },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      })
    : [];

  const confirmed = interviews.filter((i) => i.status === "CONFIRMED");
  const waiting = interviews.filter((i) => i.status === "PROPOSED");

  const Card = ({ i }: { i: (typeof interviews)[number] }) => (
    <Link href={`/employer/applications/${i.application.id}`} className="panel block hover:border-brand-blue">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-blue">{i.application.job.title}</p>
      <p className="mb-2 font-semibold text-brand-navy">{i.application.jobSeeker.user.name}</p>
      <InterviewSummary interview={i} />
    </Link>
  );

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <PageHeader title="Interviews" subtitle="Upcoming interviews and invitations waiting for a reply." />
        {!active ? (
          <div className="mt-6">
            <SubscriptionRequired what="schedule and manage interviews" />
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            <section>
              <h2 className="mb-3 text-lg font-semibold text-brand-navy">Confirmed ({confirmed.length})</h2>
              {confirmed.length === 0 ? (
                <EmptyState title="No confirmed interviews" text="When a candidate picks a time, it shows up here." />
              ) : (
                <div className="space-y-3">
                  {confirmed.map((i) => (
                    <Card key={i.id} i={i} />
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-lg font-semibold text-brand-navy">Waiting for the candidate ({waiting.length})</h2>
              {waiting.length === 0 ? (
                <EmptyState
                  title="Nothing pending"
                  text="Open an applicant and click 'Schedule interview' to invite them."
                  action={{ href: "/employer/applicants", label: "Go to applicants" }}
                />
              ) : (
                <div className="space-y-3">
                  {waiting.map((i) => (
                    <Card key={i.id} i={i} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </AppPage>
    </div>
  );
}
