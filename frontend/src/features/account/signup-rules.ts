/**
 * Account types, roles and form checks for creating an account (AGENTS.md section 2: three account types).
 * Replace the types with the shared/ Zod schemas once they exist; the backend must repeat every check.
 */

export type AccountType = "civilian" | "ghmc" | "partner";

export type SignUpRole =
  | "resident"
  | "coordinator"
  | "siteManager"
  | "fieldOperator"
  | "analyst"
  | "contractor"
  | "recycler";

export type LanguageCode = "en-IN" | "hi-IN" | "te-IN";

type RoleOption = { role: SignUpRole; label: string; description: string };

type AccountTypeOption = {
  accountType: AccountType;
  label: string;
  description: string;
  roles: RoleOption[];
  /** Staff and partner accounts carry more access, so a GHMC admin approves them before first sign-in. */
  needsApproval: boolean;
};

export const accountTypeOptions: AccountTypeOption[] = [
  {
    accountType: "civilian",
    label: "Resident",
    description: "Report debris and dust near you and follow the cleanup.",
    roles: [{ role: "resident", label: "Resident", description: "Report and track your own reports." }],
    needsApproval: false,
  },
  {
    accountType: "ghmc",
    label: "GHMC employee",
    description: "Triage reports, run cleanups and operate dust-control equipment.",
    roles: [
      { role: "coordinator", label: "Coordinator", description: "Triage reports, assign tasks, switch equipment." },
      { role: "siteManager", label: "Site manager", description: "Manage sites and material leaving them." },
      { role: "fieldOperator", label: "Field operator", description: "Carry out tasks and record evidence." },
      { role: "analyst", label: "Analyst", description: "Read dashboards, analytics and air-quality data." },
    ],
    needsApproval: true,
  },
  {
    accountType: "partner",
    label: "Partner",
    description: "Contractors and recyclers who move or recover material.",
    roles: [
      { role: "contractor", label: "Contractor", description: "List material batches and schedule pickups." },
      { role: "recycler", label: "Recycler", description: "Accept matched material and record outcomes." },
    ],
    needsApproval: true,
  },
];

export function accountTypeOption(accountType: AccountType): AccountTypeOption {
  const option = accountTypeOptions.find((candidate) => candidate.accountType === accountType);
  if (!option) throw new Error(`Unknown account type: ${accountType}`);
  return option;
}

export function roleLabel(role: SignUpRole): string {
  for (const option of accountTypeOptions) {
    const match = option.roles.find((candidate) => candidate.role === role);
    if (match) return match.label;
  }
  return role;
}

export const languageOptions: { languageCode: LanguageCode; label: string }[] = [
  { languageCode: "en-IN", label: "English" },
  { languageCode: "hi-IN", label: "हिन्दी (Hindi)" },
  { languageCode: "te-IN", label: "తెలుగు (Telugu)" },
];

export type SignUpDetails = {
  fullName: string;
  email: string;
  phone: string;
  languageCode: LanguageCode;
  area: string;
  /** GHMC accounts only. */
  employeeId: string;
  /** Partner accounts only. */
  organisation: string;
  password: string;
  confirmPassword: string;
};

export const emptyDetails: SignUpDetails = {
  fullName: "",
  email: "",
  phone: "",
  languageCode: "en-IN",
  area: "",
  employeeId: "",
  organisation: "",
  password: "",
  confirmPassword: "",
};

export type DetailErrors = Partial<Record<keyof SignUpDetails, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPLOYEE_ID_PATTERN = /^[A-Za-z0-9-]{4,20}$/;

/** Indian mobile number as ten digits, or null when it isn't one. Accepts spaces, dashes and a +91 or 0 prefix. */
export function normalisePhone(phone: string): string | null {
  const digits = phone.replace(/[\s-]/g, "").replace(/^(\+91|0)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function passwordChecks(password: string): { label: string; met: boolean }[] {
  return [
    { label: "At least 10 characters", met: password.length >= 10 },
    { label: "An uppercase and a lowercase letter", met: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "A number", met: /\d/.test(password) },
  ];
}

/** Checks the details form. An empty result means every field is valid. */
export function validateDetails(accountType: AccountType, details: SignUpDetails): DetailErrors {
  const errors: DetailErrors = {};
  const fullName = details.fullName.trim();

  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > 80) errors.fullName = "Use 80 characters or fewer.";

  if (!EMAIL_PATTERN.test(details.email.trim())) errors.email = "Enter an email address like name@example.com.";

  if (!normalisePhone(details.phone)) errors.phone = "Enter a 10-digit Indian mobile number.";

  if (accountType === "ghmc" && !EMPLOYEE_ID_PATTERN.test(details.employeeId.trim())) {
    errors.employeeId = "Enter your GHMC employee ID (4 to 20 letters, digits or dashes).";
  }

  if (accountType === "partner" && details.organisation.trim().length < 2) {
    errors.organisation = "Enter your company or organisation name.";
  }

  if (!passwordChecks(details.password).every((check) => check.met)) {
    errors.password = "Choose a password that meets every rule below.";
  }
  if (details.confirmPassword !== details.password) errors.confirmPassword = "The passwords don't match.";

  return errors;
}

/** Shows most of an email address while hiding the rest, for "we sent a code to…". */
export function maskEmail(email: string): string {
  const [name, domain] = email.trim().split("@");
  if (!name || !domain) return email;
  return `${name.slice(0, 2)}${"•".repeat(Math.max(1, name.length - 2))}@${domain}`;
}
