import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { JobForm } from "@/components/JobForm";
import { AppPage, PageHeader } from "@/components/ui";
import { requireEmployer } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export default async function EditJobPage({ params }: { params: { id: string } }) {
  const { profile } = await requireEmployer();
  const job = await prisma.job.findUnique({ where: { id: params.id } });
  if (!job || job.employerId !== profile.id) notFound();

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-2xl">
        <Link href={`/employer/jobs/${job.id}`} className="text-sm text-brand-blue">
          ← Back to job
        </Link>
        <div className="mt-3">
          <PageHeader title="Edit job" subtitle="Changes show up for candidates straight away." />
        </div>
        <div className="mt-6">
          <JobForm
            jobId={job.id}
            initial={{
              title: job.title,
              specialty: job.specialty,
              location: job.location,
              employmentType: job.employmentType,
              freshersWelcome: job.freshersWelcome,
              description: job.description,
              salaryMin: job.salaryMin,
              salaryMax: job.salaryMax,
              department: job.department,
              shift: job.shift,
              qualification: job.qualification,
              requiredCertifications: job.requiredCertifications,
              minExperience: job.minExperience,
            }}
          />
        </div>
      </AppPage>
    </div>
  );
}
