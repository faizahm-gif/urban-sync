/**
 * Form checks for creating an account. Every sign-up is a resident account; signup-api.ts sends that fixed type and role.
 * Replace the types with the shared/ Zod schemas once they exist; the backend must repeat every check.
 */

export type LanguageCode = "en-IN" | "hi-IN" | "te-IN";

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
  password: string;
  confirmPassword: string;
};

export const emptyDetails: SignUpDetails = {
  fullName: "",
  email: "",
  phone: "",
  languageCode: "en-IN",
  area: "",
  password: "",
  confirmPassword: "",
};

export type DetailErrors = Partial<Record<keyof SignUpDetails, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
export function validateDetails(details: SignUpDetails): DetailErrors {
  const errors: DetailErrors = {};
  const fullName = details.fullName.trim();

  if (fullName.length < 2) errors.fullName = "Enter your full name.";
  else if (fullName.length > 80) errors.fullName = "Use 80 characters or fewer.";

  if (!EMAIL_PATTERN.test(details.email.trim())) errors.email = "Enter an email address like name@example.com.";

  if (!normalisePhone(details.phone)) errors.phone = "Enter a 10-digit Indian mobile number.";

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
