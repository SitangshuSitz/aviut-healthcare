import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Navbar } from "@/components/Navbar";
import { FilterForm, SuggestInput } from "@/components/inputs";
import { JobListItem } from "@/components/JobListItem";
import { AppPage, EmptyState, PageHeader } from "@/components/ui";
import { authOptions } from "@/lib/auth";
import { openJobsWhere, readJobFilters } from "@/lib/jobs";
import { DEPARTMENTS, EMPLOYMENT_TYPES, SHIFTS } from "@/lib/labels";
import { MAX } from "@/lib/limits";
import { CITIES, SPECIALTIES } from "@/lib/suggestions";
import { prisma } from "@/lib/prisma";

// Members only (middleware sends logged-out visitors to log in). Students also get Save buttons and "applied" badges.
export default async function BrowseJobsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const filters = readJobFilters(searchParams);
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/auth/login?callbackUrl=/jobseeker/jobs");

  const jobs = await prisma.job.findMany({
    where: openJobsWhere(filters),
    include: { employer: { select: { companyName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  let savedIds = new Set<string>();
  let appliedStatus = new Map<string, string>();
  const isStudent = session?.user?.role === "JOBSEEKER";
  if (isStudent) {
    const profile = await prisma.jobSeekerProfile.findUnique({
      where: { userId: session.user.id },
      select: {
        savedJobs: { select: { jobId: true } },
        applications: { select: { jobId: true, status: true } },
      },
    });
    savedIds = new Set(profile?.savedJobs.map((s) => s.jobId));
    appliedStatus = new Map(profile?.applications.map((a) => [a.jobId, a.status]));
  }

  const hasFilters = !!(filters.q || filters.location || filters.type || filters.freshers || filters.department || filters.shift);

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-4xl">
        <PageHeader title="Find healthcare jobs" subtitle={`${jobs.length} open job${jobs.length === 1 ? "" : "s"}`} />

        {/* Plain GET form: filters live in the URL so results can be bookmarked or shared */}
        <FilterForm className="panel mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SuggestInput
            options={SPECIALTIES}
            name="q"
            className="input lg:col-span-2"
            placeholder="Job title, specialty or company"
            maxLength={MAX.search}
            defaultValue={filters.q}
          />
          <SuggestInput options={CITIES} name="location" className="input" placeholder="City" maxLength={MAX.search} defaultValue={filters.location} />
          <select name="type" className="input" defaultValue={filters.type ?? ""}>
            <option value="">Any job type</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select name="department" className="input" defaultValue={filters.department ?? ""}>
            <option value="">Any department</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select name="shift" className="input" defaultValue={filters.shift ?? ""}>
            <option value="">Any shift</option>
            {SHIFTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 lg:col-span-2">
            <input
              type="checkbox"
              name="freshers"
              value="1"
              defaultChecked={filters.freshers}
              className="h-4 w-4 accent-brand-blue"
            />
            Only jobs open to freshers / students
          </label>
          <div className="flex gap-2 lg:col-span-4 lg:justify-end">
            {hasFilters && (
              <Link href="/jobseeker/jobs" className="btn-secondary">
                Clear
              </Link>
            )}
            <button type="submit" className="btn-primary flex-1 lg:flex-none">
              Search
            </button>
          </div>
        </FilterForm>

        <div className="mt-5 space-y-3">
          {jobs.length === 0 ? (
            <EmptyState
              title="No jobs match your search"
              text="Try a broader keyword, another city, or clear the filters."
            />
          ) : (
            jobs.map((job) => (
              <JobListItem
                key={job.id}
                job={job}
                showStudentActions={isStudent}
                saved={savedIds.has(job.id)}
                applicationStatus={appliedStatus.get(job.id)}
              />
            ))
          )}
        </div>
      </AppPage>
    </div>
  );
}
