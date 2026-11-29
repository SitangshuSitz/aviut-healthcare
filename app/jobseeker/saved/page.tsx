import { Navbar } from "@/components/Navbar";
import { JobListItem } from "@/components/JobListItem";
import { AppPage, EmptyState, PageHeader } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export default async function SavedJobsPage() {
  const { profile } = await requireJobSeeker();

  const [saved, applications] = await Promise.all([
    prisma.savedJob.findMany({
      where: { jobSeekerId: profile.id },
      include: { job: { include: { employer: { select: { companyName: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.application.findMany({ where: { jobSeekerId: profile.id }, select: { jobId: true, status: true } }),
  ]);
  const appliedStatus = new Map(applications.map((a) => [a.jobId, a.status]));

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <PageHeader title="Saved jobs" subtitle="Jobs you bookmarked to look at or apply to later." />
        <div className="mt-6 space-y-3">
          {saved.length === 0 ? (
            <EmptyState
              title="Nothing saved yet"
              text="Tap ☆ Save on any job to keep it here."
              action={{ href: "/jobseeker/jobs", label: "Browse jobs" }}
            />
          ) : (
            saved.map((s) => (
              <JobListItem
                key={s.id}
                job={s.job}
                showStudentActions
                saved
                applicationStatus={appliedStatus.get(s.jobId)}
              />
            ))
          )}
        </div>
      </AppPage>
    </div>
  );
}
