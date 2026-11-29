// Demo data for local testing: `npm run db:seed` (safe to run more than once).
// All demo accounts use the password: password123
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);

async function upsertEmployer(
  passwordHash: string,
  email: string,
  name: string,
  profile: {
    companyName: string;
    companyWebsite?: string;
    contactPhone?: string;
    city?: string;
    about?: string;
    subscriptionStatus: string;
    subscriptionExpiresAt?: Date;
  }
) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { employerProfile: { update: profile } },
    create: { email, name, role: "EMPLOYER", passwordHash, employerProfile: { create: profile } },
    include: { employerProfile: true },
  });
  return user.employerProfile!;
}

async function upsertSeeker(
  passwordHash: string,
  email: string,
  name: string,
  profile: {
    headline?: string;
    specialty?: string;
    yearsExperience?: number;
    phone?: string;
    college?: string;
    graduationYear?: number;
    location?: string;
    skills?: string;
    about?: string;
    resumeUrl?: string;
    visibleToEmployers?: boolean;
    isGold?: boolean;
    goldExpiresAt?: Date;
  }
) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { jobSeekerProfile: { update: profile } },
    create: { email, name, role: "JOBSEEKER", passwordHash, jobSeekerProfile: { create: profile } },
    include: { jobSeekerProfile: true },
  });
  return user.jobSeekerProfile!;
}

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  // ---- Companies ----
  const sunrise = await upsertEmployer(passwordHash, "employer@demo.com", "Priya Sharma", {
    companyName: "Sunrise Multispecialty Hospital",
    companyWebsite: "https://sunrisehospital.example.com",
    contactPhone: "+91 98765 43210",
    city: "Mumbai",
    about:
      "A 250-bed NABH-accredited multispecialty hospital with ICU, cardiology, orthopaedics and a dedicated rehabilitation unit. We run a structured internship programme for nursing and physiotherapy students.",
    subscriptionStatus: "ACTIVE",
    subscriptionExpiresAt: new Date(Date.now() + 30 * DAY),
  });

  // Company without a plan, to see the "Subscribe to start hiring" view
  await upsertEmployer(passwordHash, "company2@demo.com", "Arjun Mehta", {
    companyName: "CareWell Clinics",
    city: "Pune",
    subscriptionStatus: "NONE",
  });

  // ---- Students / professionals ----
  const rahul = await upsertSeeker(passwordHash, "jobseeker@demo.com", "Rahul Verma", {
    headline: "Registered Nurse, 5 years ICU experience",
    specialty: "Registered Nurse",
    yearsExperience: 5,
    phone: "+91 91234 56789",
    college: "Grant Medical College, Mumbai",
    graduationYear: 2019,
    location: "Mumbai",
    skills: "ICU, BLS, ACLS, Ventilator care, EMR",
    about: "Critical care nurse looking for a senior ICU role in Mumbai or Pune.",
    resumeUrl: "https://example.com/resumes/rahul-verma.pdf",
    visibleToEmployers: true,
  });

  const ananya = await upsertSeeker(passwordHash, "student@demo.com", "Ananya Iyer", {
    headline: "Final-year B.Sc Nursing student looking for an internship",
    specialty: "Nurse",
    yearsExperience: 0,
    phone: "+91 99887 66554",
    college: "Manipal College of Nursing",
    graduationYear: 2027,
    location: "Bengaluru",
    skills: "Patient care, BLS, Vital signs",
    visibleToEmployers: true,
    // Left without "about" and résumé on purpose, to show the profile-completeness bar
  });

  const kabir = await upsertSeeker(passwordHash, "physio@demo.com", "Kabir Khan", {
    headline: "BPT graduate, sports rehab",
    specialty: "Physiotherapist",
    yearsExperience: 1,
    college: "KEM Hospital College of Physiotherapy",
    graduationYear: 2025,
    location: "Pune",
    skills: "Sports rehab, Manual therapy, Electrotherapy",
    visibleToEmployers: true,
    isGold: true,
    goldExpiresAt: new Date(Date.now() + 300 * DAY),
  });

  // ---- Jobs (all at Sunrise, since it has an active plan) ----
  const jobsData = [
    {
      title: "ICU Registered Nurse",
      specialty: "Registered Nurse",
      location: "Mumbai, Maharashtra",
      employmentType: "FULL_TIME",
      description:
        "We are looking for an experienced ICU Registered Nurse to join our critical care team.\n\nRequirements:\n- B.Sc / GNM Nursing\n- 2+ years ICU experience\n- BLS/ACLS certification",
      salaryMin: 35000,
      salaryMax: 55000,
      createdAt: daysAgo(12),
    },
    {
      title: "Nursing Intern – General Ward",
      specialty: "Nurse",
      location: "Mumbai, Maharashtra",
      employmentType: "INTERNSHIP",
      freshersWelcome: true,
      description:
        "6-month paid internship for final-year nursing students and fresh graduates. Rotations across general ward, OPD and emergency with a dedicated mentor.",
      salaryMin: 12000,
      salaryMax: 15000,
      createdAt: daysAgo(2),
    },
    {
      title: "General Physician",
      specialty: "Physician",
      location: "Pune, Maharashtra",
      employmentType: "FULL_TIME",
      description: "Seeking an MBBS/MD General Physician for our outpatient department. Flexible shifts available.",
      salaryMin: 80000,
      salaryMax: 120000,
      createdAt: daysAgo(20),
    },
    {
      title: "Physiotherapist (Part-time)",
      specialty: "Physiotherapist",
      location: "Bengaluru, Karnataka",
      employmentType: "PART_TIME",
      freshersWelcome: true,
      description: "Part-time physiotherapist needed for our rehabilitation unit, 4 hours a day, 5 days a week.",
      salaryMin: 20000,
      salaryMax: 30000,
      createdAt: daysAgo(5),
    },
    {
      title: "Lab Technician – Night Shift",
      specialty: "Lab Technician",
      location: "Mumbai, Maharashtra",
      employmentType: "CONTRACT",
      status: "CLOSED",
      description: "DMLT/BMLT lab technician for night shifts. Position filled.",
      salaryMin: 18000,
      salaryMax: 24000,
      createdAt: daysAgo(40),
    },
  ];

  const jobs: Record<string, string> = {};
  for (const data of jobsData) {
    const existing = await prisma.job.findFirst({ where: { title: data.title, employerId: sunrise.id } });
    const job = existing
      ? await prisma.job.update({ where: { id: existing.id }, data })
      : await prisma.job.create({ data: { ...data, employerId: sunrise.id } });
    jobs[data.title] = job.id;
  }

  // ---- Applications (different statuses so every badge/filter has something) ----
  const applications = [
    { job: "ICU Registered Nurse", seeker: rahul.id, status: "SHORTLISTED", daysAgo: 10,
      coverNote: "I have 5 years of ICU experience at a 40-bed unit and hold current ACLS certification.",
      employerNote: "Strong ICU background. Schedule interview for Monday." },
    { job: "General Physician", seeker: rahul.id, status: "REJECTED", daysAgo: 18 },
    { job: "Nursing Intern – General Ward", seeker: ananya.id, status: "APPLIED", daysAgo: 1,
      coverNote: "I'm in my final year and available from June. I'd love to rotate through emergency." },
    { job: "ICU Registered Nurse", seeker: ananya.id, status: "WITHDRAWN", daysAgo: 9 },
    { job: "Physiotherapist (Part-time)", seeker: kabir.id, status: "APPLIED", daysAgo: 3 },
    { job: "Lab Technician – Night Shift", seeker: kabir.id, status: "HIRED", daysAgo: 35 },
  ];
  for (const a of applications) {
    const jobId = jobs[a.job];
    const data = {
      status: a.status,
      coverNote: a.coverNote ?? null,
      employerNote: a.employerNote ?? null,
      createdAt: daysAgo(a.daysAgo),
    };
    await prisma.application.upsert({
      where: { jobId_jobSeekerId: { jobId, jobSeekerId: a.seeker } },
      update: data,
      create: { ...data, jobId, jobSeekerId: a.seeker },
    });
  }

  // ---- Saved jobs ----
  const saved = [
    { seeker: rahul.id, job: "Nursing Intern – General Ward" },
    { seeker: ananya.id, job: "Physiotherapist (Part-time)" },
    { seeker: ananya.id, job: "ICU Registered Nurse" },
  ];
  for (const s of saved) {
    const jobId = jobs[s.job];
    await prisma.savedJob.upsert({
      where: { jobSeekerId_jobId: { jobSeekerId: s.seeker, jobId } },
      update: {},
      create: { jobSeekerId: s.seeker, jobId },
    });
  }

  console.log("Seed complete. Password for every account: password123");
  console.table([
    { login: "employer@demo.com", view: "Company (active plan, has jobs & applicants)" },
    { login: "company2@demo.com", view: "Company (no plan yet)" },
    { login: "jobseeker@demo.com", view: "Professional, 5 yrs experience" },
    { login: "student@demo.com", view: "Student / fresher, incomplete profile" },
    { login: "physio@demo.com", view: "Professional with Gold membership" },
  ]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
