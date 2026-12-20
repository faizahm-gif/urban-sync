import { ApiError, apiRequest } from "../../lib/api-client";
import { normalisePhone, type SignUpDetails } from "./signup-rules";

export type VerificationCodeSent = {
  expiresAt: string;
  /** Only present while the server runs with AUTH_DEMO_CODES=true, because no email is sent yet. */
  demoCode?: string;
};

export type CreatedAccount = {
  email: string;
  status: "active" | "pendingApproval";
};

/**
 * The body both the code step and the Review step send: the server checks it in full each time.
 * Every sign-up is a resident account, so the account type and role are fixed here.
 */
function signUpBody(details: SignUpDetails) {
  return {
    accountType: "civilian",
    role: "resident",
    fullName: details.fullName.trim(),
    email: details.email.trim(),
    phone: normalisePhone(details.phone) ?? details.phone,
    languageCode: details.languageCode,
    area: details.area.trim(),
    employeeId: "",
    organisation: "",
    password: details.password,
  };
}

/** Creates the unconfirmed account and emails a 6-digit code (shown on screen instead while AUTH_DEMO_CODES=true). */
export function requestVerificationCode(details: SignUpDetails): Promise<VerificationCodeSent> {
  return apiRequest<VerificationCodeSent>("/auth/signup/code", { method: "POST", body: signUpBody(details) });
}

export function verifyCode(email: string, code: string): Promise<void> {
  return apiRequest<void>("/auth/signup/verify", { method: "POST", body: { email: email.trim(), code: code.trim() } });
}

/** Review step: finishes the account once the email is confirmed. */
export function createAccount(details: SignUpDetails): Promise<CreatedAccount> {
  return apiRequest<CreatedAccount>("/auth/signup", { method: "POST", body: signUpBody(details) });
}

/** Turns a failed sign-up call into a message for the form. */
export function signUpErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) return "Too many attempts. Wait a minute and try again.";
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}
