// How much can be entered in each field. Shared by the forms (which stop the typing)
// and the API checks (which reject anything that gets past the form).
export const MAX = {
  personName: 100,
  companyName: 150,
  email: 254,
  password: 72, // bcrypt ignores everything after 72 bytes
  phone: 20,
  url: 500,
  headline: 120,
  specialty: 100,
  location: 100,
  college: 200,
  skills: 500,
  about: 2000,
  search: 100,

  jobTitle: 150,
  department: 100,
  qualification: 200,
  certifications: 300,
  jobDescription: 5000,

  credentialName: 150,
  credentialNumber: 100,
  credentialIssuer: 150,

  interviewLocation: 500,
  interviewNotes: 1000,
  message: 2000, // cover notes, offer messages, private notes
} as const;

export const RANGE = {
  year: { min: 1950, max: 2100 },
  yearsExperience: { min: 0, max: 60 },
  minExperience: { min: 0, max: 40 },
  bedCount: { min: 0, max: 100_000 },
  salary: { min: 0, max: 10_000_000 }, // rupees per month
} as const;

// Without these, date pickers accept 6-digit years
export const DATE_MIN = "1950-01-01";
export const DATE_MAX = "2100-12-31";

export const tooLong = (field: string, max: number) => `${field} can't be longer than ${max} characters`;

/** Digits, spaces and + - ( ) */
export const PHONE_PATTERN = /^[0-9+()\-\s]*$/;
export const PHONE_ERROR = "Phone number can only contain digits, spaces and + - ( )";
