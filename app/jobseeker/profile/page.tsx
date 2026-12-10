import { Navbar } from "@/components/Navbar";
import { StudentProfileForm } from "@/components/ProfileForms";
import { AppPage, PageHeader } from "@/components/ui";
import { requireJobSeeker } from "@/lib/access";
import { profileCompleteness } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export default async function StudentProfilePage() {
  const { user, profile } = await requireJobSeeker();
  const credentialCount = await prisma.credential.count({ where: { jobSeekerId: profile.id } });
  const { percent } = profileCompleteness({ ...profile, credentialCount });
  const name = profile.user.name; // current name (the session keeps the one from login time)

  return (
    <div className="min-h-screen bg-brand-bg">
      <Navbar />
      <AppPage width="max-w-3xl">
        <PageHeader
          title="My profile"
          subtitle={`${percent}% complete · Companies you apply to see this profile.`}
        />
        <div className="mt-6">
          <StudentProfileForm
            initial={{
              name,
              headline: profile.headline,
              specialty: profile.specialty,
              yearsExperience: profile.yearsExperience,
              phone: profile.phone,
              college: profile.college,
              graduationYear: profile.graduationYear,
              location: profile.location,
              skills: profile.skills,
              about: profile.about,
              resumeUrl: profile.resumeUrl,
              visibleToEmployers: profile.visibleToEmployers,
            }}
          />
        </div>
      </AppPage>
    </div>
  );
}
