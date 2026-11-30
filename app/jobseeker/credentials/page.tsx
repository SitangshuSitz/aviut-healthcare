import { Navbar } from "@/components/Navbar";
import { CredentialsManager } from "@/components/CredentialsManager";
import { AppPage, PageHeader } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { prisma } from "@/lib/prisma";

const toDateInput = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export default async function CredentialsPage() {
  const { profile } = await requireJobSeeker();
  const credentials = await prisma.credential.findMany({
    where: { jobSeekerId: profile.id },
    orderBy: [{ type: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-3xl">
        <PageHeader
          title="Licences & certifications"
          subtitle="Hospitals check these first. They appear on every application you send."
        />
        <div className="panel mt-5 bg-brand-blue/5 text-sm text-slate-600">
          <p className="font-medium text-brand-navy">Tips</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>Add your council registration, certifications (BLS, ACLS...) and degree.</li>
            <li>Add the expiry date, so companies can see it&apos;s current. We&apos;ll flag it when it&apos;s close to expiring.</li>
            <li>A link to a scan or photo helps companies check it quickly.</li>
          </ul>
        </div>
        <div className="mt-5">
          <CredentialsManager
            credentials={credentials.map((c) => ({
              id: c.id,
              type: c.type,
              name: c.name,
              number: c.number,
              issuer: c.issuer,
              issuedAt: toDateInput(c.issuedAt),
              expiresAt: toDateInput(c.expiresAt),
              documentUrl: c.documentUrl,
            }))}
          />
        </div>
      </AppPage>
    </div>
  );
}
