import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { JobForm } from "@/components/JobForm";
import { AppPage, PageHeader } from "@/components/ui";
import { requireEmployer, isSubscriptionActive } from "@/lib/access";
import { postingQuota } from "@/lib/billing";
import { formatDate } from "@/lib/labels";

export default async function NewJobPage() {
  const { profile } = await requireEmployer();
  // No plan, no posting: choose one on the Billing page first
  if (!isSubscriptionActive(profile)) redirect("/employer/billing");

  const quota = await postingQuota(profile);
  const limitReached = quota.limit !== null && quota.used >= quota.limit;

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-2xl">
        <PageHeader
          title="Post a job"
          subtitle={
            quota.limit === null
              ? `Posting as ${profile.companyName}`
              : `Posting as ${profile.companyName} · ${quota.used} of ${quota.limit} posts used this month on ${quota.plan?.name}`
          }
        />
        <div className="mt-6">
          {limitReached ? (
            <div className="panel border-red-200 bg-red-50/40">
              <p className="font-semibold text-brand-navy">You&apos;ve used all {quota.limit} job posts this month</p>
              <p className="mt-1 text-sm text-slate-600">
                Your {quota.plan?.name} plan allows {quota.limit} posts per month
                {quota.resetsAt ? `. More become available on ${formatDate(quota.resetsAt)}` : ""}. Upgrade to post more now.
              </p>
              <Link href="/employer/billing" className="btn-primary mt-4">
                See plans
              </Link>
            </div>
          ) : (
            <JobForm />
          )}
        </div>
      </AppPage>
    </div>
  );
}
