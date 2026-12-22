// Demo data for local testing: `npm run db:seed` (safe to run more than once).
// Demo accounts use the password in DEMO_PASSWORD (a private setting).
// Locally it falls back to "password123"; on the live site, always set your own DEMO_PASSWORD.
// Don't run this against the production database.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
/** n days from now at the given hour, India time. */
const daysFromNow = (n: number, hourIST = 11) => {
  const d = new Date(Date.now() + n * DAY);
  d.setUTCHours(hourIST - 5, 30, 0, 0); // IST = UTC+5:30
  return d;
};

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
    bedCount?: number;
    planId?: string;
    subscriptionStatus: string;
    subscriptionExpiresAt?: Date;
  }
) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash, emailVerifiedAt: new Date(), employerProfile: { update: profile } },
    create: { email, name, role: "EMPLOYER", passwordHash, emailVerifiedAt: new Date(), employerProfile: { create: profile } },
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
    update: { passwordHash, emailVerifiedAt: new Date(), jobSeekerProfile: { update: profile } },
    create: { email, name, role: "JOBSEEKER", passwordHash, emailVerifiedAt: new Date(), jobSeekerProfile: { create: profile } },
    include: { jobSeekerProfile: true },
  });
  return user.jobSeekerProfile!;
}

async function main() {
  const demoPassword = process.env.DEMO_PASSWORD || "password123";
  // Refuse the public default when seeding the live database
  if (!process.env.DEMO_PASSWORD && process.env.NODE_ENV === "production") {
    throw new Error("Set DEMO_PASSWORD before seeding the live database (the default password is public).");
  }
  if (demoPassword.length < 8) throw new Error("DEMO_PASSWORD must be at least 8 characters.");
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  // ---- Companies ----
  const sunrise = await upsertEmployer(passwordHash, "employer@demo.com", "Priya Sharma", {
    companyName: "Sunrise Multispecialty Hospital",
    companyWebsite: "https://sunrisehospital.example.com",
    contactPhone: "+91 98765 43210",
    city: "Mumbai",
    bedCount: 250,
    about:
      "A 250-bed NABH-accredited multispecialty hospital with ICU, cardiology, orthopaedics and a dedicated rehabilitation unit. We run a structured internship programme for nursing and physiotherapy students.",
    planId: "PRO", // 70 job posts / month
    subscriptionStatus: "ACTIVE",
    // 18 days into the current billing month, so the demo shows recent posts counted against the limit
    subscriptionExpiresAt: new Date(Date.now() + 12 * DAY),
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

  const meera = await upsertSeeker(passwordHash, "nurse@demo.com", "Meera Nair", {
    headline: "GNM nurse, 3 years in medical-surgical ward",
    specialty: "Staff Nurse",
    yearsExperience: 3,
    phone: "+91 90000 11122",
    college: "Government School of Nursing, Thrissur",
    graduationYear: 2022,
    location: "Mumbai",
    skills: "Med-surg, IV cannulation, Wound care",
    visibleToEmployers: true,
  });

  const seekerIds = [rahul.id, ananya.id, kabir.id, meera.id];

  // ---- Licences & certifications (re-created on every run) ----
  await prisma.credential.deleteMany({ where: { jobSeekerId: { in: seekerIds } } });
  await prisma.credential.createMany({
    data: [
      { jobSeekerId: rahul.id, type: "REGISTRATION", name: "Maharashtra Nursing Council registration", number: "MNC-2019-48213", issuer: "Maharashtra Nursing Council", expiresAt: daysFromNow(900) },
      { jobSeekerId: rahul.id, type: "CERTIFICATION", name: "BLS (Basic Life Support)", issuer: "American Heart Association", expiresAt: daysFromNow(40) },
      { jobSeekerId: rahul.id, type: "CERTIFICATION", name: "ACLS (Advanced Cardiac Life Support)", issuer: "American Heart Association", expiresAt: daysFromNow(500), documentUrl: "https://example.com/docs/rahul-acls.pdf" },
      { jobSeekerId: rahul.id, type: "DEGREE", name: "B.Sc Nursing", issuer: "Grant Medical College" },
      { jobSeekerId: ananya.id, type: "CERTIFICATION", name: "BLS (Basic Life Support)", issuer: "Indian Resuscitation Council", expiresAt: daysFromNow(600) },
      { jobSeekerId: kabir.id, type: "DEGREE", name: "BPT / MPT", number: "BPT-2025-1187", issuer: "MUHS" },
      { jobSeekerId: kabir.id, type: "REGISTRATION", name: "Maharashtra State OT & PT Council registration", number: "OTPT-7731" },
      { jobSeekerId: meera.id, type: "REGISTRATION", name: "Kerala Nurses and Midwives Council registration", number: "KNMC-55120", expiresAt: daysAgo(20) },
      { jobSeekerId: meera.id, type: "DEGREE", name: "GNM" },
    ],
  });

  // ---- Jobs (all at Sunrise, since it has an active plan) ----
  const jobsData = [
    {
      title: "ICU Registered Nurse",
      specialty: "Registered Nurse",
      location: "Mumbai, Maharashtra",
      employmentType: "FULL_TIME",
      description:
        "Join our 24-bed critical care unit caring for ventilated and post-operative patients, with a 1:2 nurse-patient ratio.",
      department: "ICU / Critical Care",
      shift: "ROTATIONAL",
      qualification: "B.Sc Nursing / GNM",
      requiredCertifications: "Nursing Council registration, BLS, ACLS",
      minExperience: 2,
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
      department: "General Ward",
      shift: "DAY",
      qualification: "B.Sc Nursing / GNM (final year or completed)",
      requiredCertifications: "BLS",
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
      department: "OPD",
      shift: "FLEXIBLE",
      qualification: "MBBS / MD (General Medicine)",
      requiredCertifications: "NMC / State Medical Council registration",
      minExperience: 3,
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
      department: "Physiotherapy / Rehab",
      shift: "DAY",
      qualification: "BPT / MPT",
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
      department: "Laboratory",
      shift: "NIGHT",
      qualification: "DMLT / BMLT",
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

  // ---- Applications: one at every stage of the pipeline (re-created on every run) ----
  await prisma.application.deleteMany({ where: { jobSeekerId: { in: seekerIds } } });

  type Ev = { actor: string; type: string; message: string; daysAgo: number; fromStatus?: string; toStatus?: string };
  const move = (from: string, to: string, label: string, actor: string, d: number): Ev => ({
    actor,
    type: "STATUS",
    fromStatus: from,
    toStatus: to,
    message: `Moved to ${label}`,
    daysAgo: d,
  });

  async function seedApplication(a: {
    job: string;
    seeker: string;
    status: string;
    daysAgo: number;
    coverNote?: string;
    employerNote?: string;
    events: Ev[];
  }) {
    return prisma.application.create({
      data: {
        jobId: jobs[a.job],
        jobSeekerId: a.seeker,
        status: a.status,
        coverNote: a.coverNote,
        employerNote: a.employerNote,
        createdAt: daysAgo(a.daysAgo),
        events: {
          create: [
            { actor: "CANDIDATE", type: "STATUS", toStatus: "APPLIED", message: "Applied", createdAt: daysAgo(a.daysAgo) },
            ...a.events.map(({ daysAgo: d, ...e }) => ({ ...e, createdAt: daysAgo(d) })),
          ],
        },
      },
    });
  }

  // 1. New, waiting for the company's review
  await seedApplication({
    job: "ICU Registered Nurse",
    seeker: meera.id,
    status: "APPLIED",
    daysAgo: 1,
    coverNote: "3 years in a busy med-surg ward and keen to move into critical care.",
    events: [],
  });

  // 2. Interview confirmed (shows on the company and jobseeker@demo.com dashboards)
  const rahulIcu = await seedApplication({
    job: "ICU Registered Nurse",
    seeker: rahul.id,
    status: "INTERVIEW",
    daysAgo: 10,
    coverNote: "I have 5 years of ICU experience at a 40-bed unit and hold current ACLS certification.",
    employerNote: "Strong ICU background. Check ACLS card at interview.",
    events: [
      move("APPLIED", "SCREENING", "Screening", "EMPLOYER", 8),
      { actor: "EMPLOYER", type: "INTERVIEW", message: "In person interview proposed", daysAgo: 6 },
      move("SCREENING", "INTERVIEW", "Interview", "EMPLOYER", 6),
      { actor: "CANDIDATE", type: "INTERVIEW", message: "Interview confirmed", daysAgo: 5 },
    ],
  });
  const rahulSlot = daysFromNow(2, 11);
  await prisma.interview.create({
    data: {
      applicationId: rahulIcu.id,
      mode: "IN_PERSON",
      location: "HR office, 2nd floor, Sunrise Hospital, Andheri",
      durationMins: 45,
      notes: "Please bring your original registration and BLS/ACLS cards.",
      status: "CONFIRMED",
      scheduledAt: rahulSlot,
      slots: { create: [{ startsAt: rahulSlot }, { startsAt: daysFromNow(3, 15) }] },
    },
  });

  // 3. Not selected
  await seedApplication({
    job: "General Physician",
    seeker: rahul.id,
    status: "REJECTED",
    daysAgo: 18,
    events: [move("APPLIED", "REJECTED", "Not selected", "EMPLOYER", 15)],
  });

  // 4. Interview invitation waiting for the student to pick a time (student@demo.com: "Action needed")
  const ananyaIntern = await seedApplication({
    job: "Nursing Intern – General Ward",
    seeker: ananya.id,
    status: "INTERVIEW",
    daysAgo: 2,
    coverNote: "I'm in my final year and available from June. I'd love to rotate through emergency.",
    events: [
      move("APPLIED", "SCREENING", "Screening", "EMPLOYER", 1),
      { actor: "EMPLOYER", type: "INTERVIEW", message: "Video call interview proposed", daysAgo: 0 },
      move("SCREENING", "INTERVIEW", "Interview", "EMPLOYER", 0),
    ],
  });
  await prisma.interview.create({
    data: {
      applicationId: ananyaIntern.id,
      mode: "VIDEO",
      location: "https://meet.google.com/demo-aviut-intern",
      durationMins: 30,
      slots: { create: [{ startsAt: daysFromNow(3, 10) }, { startsAt: daysFromNow(3, 16) }, { startsAt: daysFromNow(4, 11) }] },
    },
  });

  // 5. Withdrawn by the candidate
  await seedApplication({
    job: "ICU Registered Nurse",
    seeker: ananya.id,
    status: "WITHDRAWN",
    daysAgo: 9,
    events: [
      { actor: "CANDIDATE", type: "STATUS", fromStatus: "APPLIED", toStatus: "WITHDRAWN", message: "Candidate withdrew the application", daysAgo: 7 },
    ],
  });

  // 6. Offer waiting for an answer (physio@demo.com: "Action needed")
  const kabirPhysio = await seedApplication({
    job: "Physiotherapist (Part-time)",
    seeker: kabir.id,
    status: "OFFERED",
    daysAgo: 5,
    events: [
      move("APPLIED", "SCREENING", "Screening", "EMPLOYER", 4),
      { actor: "EMPLOYER", type: "INTERVIEW", message: "Phone interview proposed", daysAgo: 4 },
      move("SCREENING", "INTERVIEW", "Interview", "EMPLOYER", 4),
      { actor: "CANDIDATE", type: "INTERVIEW", message: "Interview confirmed", daysAgo: 3 },
      { actor: "EMPLOYER", type: "INTERVIEW", message: "Interview marked as done", daysAgo: 2 },
      { actor: "EMPLOYER", type: "OFFER", message: "Offer sent: ₹26,000/month", daysAgo: 1 },
      move("INTERVIEW", "OFFERED", "Offer", "EMPLOYER", 1),
    ],
  });
  await prisma.interview.create({
    data: {
      applicationId: kabirPhysio.id,
      mode: "PHONE",
      location: "+91 98765 43210",
      status: "COMPLETED",
      scheduledAt: daysAgo(2),
      slots: { create: [{ startsAt: daysAgo(2) }] },
    },
  });
  await prisma.offer.create({
    data: {
      applicationId: kabirPhysio.id,
      salaryMonthly: 26000,
      joiningDate: daysFromNow(14),
      message: "Mon–Fri, 8am–12pm in the rehab unit. Please bring your BPT certificate and council registration on day one.",
    },
  });

  // 7. Hired (offer accepted)
  const kabirLab = await seedApplication({
    job: "Lab Technician – Night Shift",
    seeker: kabir.id,
    status: "HIRED",
    daysAgo: 35,
    events: [
      { actor: "EMPLOYER", type: "OFFER", message: "Offer sent: ₹22,000/month", daysAgo: 30 },
      move("SCREENING", "OFFERED", "Offer", "EMPLOYER", 30),
      { actor: "CANDIDATE", type: "OFFER", message: "Candidate accepted the offer", daysAgo: 29 },
      move("OFFERED", "HIRED", "Hired", "CANDIDATE", 29),
    ],
  });
  await prisma.offer.create({
    data: { applicationId: kabirLab.id, salaryMonthly: 22000, joiningDate: daysAgo(20), status: "ACCEPTED", respondedAt: daysAgo(29) },
  });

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

  console.log(
    process.env.DEMO_PASSWORD
      ? "Seed complete. Demo accounts use your DEMO_PASSWORD."
      : "Seed complete. Demo accounts use the local default password (password123)."
  );
  console.table([
    { login: "employer@demo.com", tab: "Company", view: "Active plan; applicants at every stage" },
    { login: "company2@demo.com", tab: "Company", view: "No plan yet (subscribe prompts)" },
    { login: "jobseeker@demo.com", tab: "Student", view: "Confirmed interview, licences (one expiring)" },
    { login: "student@demo.com", tab: "Student", view: "Interview invite: pick a time" },
    { login: "physio@demo.com", tab: "Student", view: "Gold member with a job offer to answer" },
    { login: "nurse@demo.com", tab: "Student", view: "New applicant, expired registration" },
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
