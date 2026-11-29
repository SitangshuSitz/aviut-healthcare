import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { JobForm } from "@/components/JobForm";
import { AppPage, PageHeader } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";

export default async function NewJobPage() {
  const { profile } = await requireEmployer();
  if (!isSubscriptionActive(profile)) redirect("/employer/billing");

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-2xl">
        <PageHeader title="Post a job" subtitle={`Posting as ${profile.companyName}`} />
        <div className="mt-6">
          <JobForm />
        </div>
      </AppPage>
    </div>
  );
}
