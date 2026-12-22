// Common answers offered while typing, so people can pick instead of type. Free text is always allowed.

export const SPECIALTIES = [
  "Staff Nurse", "Registered Nurse", "ICU Nurse", "Nursing Supervisor", "Nursing Assistant", "Midwife",
  "General Physician", "Resident Medical Officer", "Surgeon", "Anaesthetist", "Paediatrician", "Gynaecologist",
  "Cardiologist", "Orthopaedic Surgeon", "Radiologist", "Pathologist", "Dentist", "Physiotherapist",
  "Occupational Therapist", "Pharmacist", "Lab Technician", "Radiology Technician", "OT Technician",
  "Dialysis Technician", "Emergency Medical Technician", "Dietitian", "Medical Coder", "Hospital Administrator",
];

const PLACES: [city: string, state: string][] = [
  ["Mumbai", "Maharashtra"], ["Delhi", "Delhi"], ["Bengaluru", "Karnataka"], ["Kolkata", "West Bengal"],
  ["Chennai", "Tamil Nadu"], ["Hyderabad", "Telangana"], ["Pune", "Maharashtra"], ["Ahmedabad", "Gujarat"],
  ["Jaipur", "Rajasthan"], ["Lucknow", "Uttar Pradesh"], ["Noida", "Uttar Pradesh"], ["Gurugram", "Haryana"],
  ["Chandigarh", "Chandigarh"], ["Bhopal", "Madhya Pradesh"], ["Indore", "Madhya Pradesh"], ["Nagpur", "Maharashtra"],
  ["Nashik", "Maharashtra"], ["Surat", "Gujarat"], ["Vadodara", "Gujarat"], ["Patna", "Bihar"],
  ["Ranchi", "Jharkhand"], ["Bhubaneswar", "Odisha"], ["Guwahati", "Assam"], ["Siliguri", "West Bengal"],
  ["Durgapur", "West Bengal"], ["Howrah", "West Bengal"], ["Kochi", "Kerala"], ["Thiruvananthapuram", "Kerala"],
  ["Kozhikode", "Kerala"], ["Coimbatore", "Tamil Nadu"], ["Madurai", "Tamil Nadu"], ["Vellore", "Tamil Nadu"],
  ["Mysuru", "Karnataka"], ["Mangaluru", "Karnataka"], ["Visakhapatnam", "Andhra Pradesh"],
  ["Vijayawada", "Andhra Pradesh"], ["Raipur", "Chhattisgarh"], ["Dehradun", "Uttarakhand"],
  ["Ludhiana", "Punjab"], ["Panaji", "Goa"],
];
export const CITIES = PLACES.map(([city]) => city);
export const CITIES_WITH_STATE = PLACES.map(([city, state]) => (city === state ? city : `${city}, ${state}`));

export const QUALIFICATIONS = [
  "B.Sc Nursing / GNM", "GNM", "ANM", "M.Sc Nursing", "MBBS", "MBBS / MD", "MD / MS", "BDS", "BPT / MPT",
  "B.Pharm / D.Pharm", "DMLT / BMLT", "B.Sc Radiology", "Diploma in OT Technology", "MHA / MBA (Hospital Management)",
];

export const SKILLS = [
  "Patient care", "BLS", "ACLS", "IV cannulation", "Medication administration", "Wound care", "Ventilator care",
  "Infection control", "Triage", "Phlebotomy", "EMR", "Patient counselling",
];

/** Tapped to build a job's "required certifications". The names match those candidates pick for themselves. */
export const JOB_CERTIFICATIONS = [
  "Nursing Council registration", "NMC / State Medical Council registration", "BLS", "ACLS", "PALS", "NRP",
];

/** A starting point for a job description; the company edits it before publishing. */
export function descriptionTemplate(job: { title: string; department: string; qualification: string }) {
  const title = job.title.trim() || "healthcare professional";
  const department = job.department.trim();
  const qualification = job.qualification.trim();
  return [
    `We are hiring: ${title}${department ? `, ${department}` : ""}.`,
    "Responsibilities:\n- Provide safe, high-quality patient care\n- Keep accurate records\n- Follow infection control and safety protocols\n- Work closely with the wider care team",
    `Requirements:\n${qualification ? `- ${qualification}\n` : ""}- Good communication skills`,
  ].join("\n\n");
}
