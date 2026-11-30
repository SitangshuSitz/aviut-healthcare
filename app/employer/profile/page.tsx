import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { CompanyProfileForm } from "@/components/ProfileForms";
import { AppPage, PageHeader } from "@/components/ui";
import { requireEmployer } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export default async function CompanyProfilePage() {
  const { user, profile } = await requireEmployer();
  // Read from the DB, since the session keeps the name from login time
  const { name, email } = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { name: true, email: true },
  });

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-3xl">
        <PageHeader
          title="Company profile"
          subtitle={
            <>
              Logged in as {email}.{" "}
              <Link href="/employer/billing" className="text-brand-blue">
                Billing &amp; plan
              </Link>
            </>
          }
        />
        <div className="mt-6">
          <CompanyProfileForm
            initial={{
              name,
              companyName: profile.companyName,
              companyWebsite: profile.companyWebsite,
              contactPhone: profile.contactPhone,
              city: profile.city,
              bedCount: profile.bedCount,
              about: profile.about,
            }}
          />
        </div>
      </AppPage>
    </div>
  );
}
