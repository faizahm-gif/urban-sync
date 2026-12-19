import { ApiError } from "../../lib/api-client";
import { normalisePhone, type AccountType, type SignUpDetails, type SignUpRole } from "./signup-rules";

/*
 * Front-end stand-in for account creation. The backend has no sign-up routes yet, so these functions
 * keep codes and accounts in memory for this browser tab only: nothing is sent, stored or emailed.
 * When the backend adds the routes, replace each body with an apiRequest call and add the routes to
 * AGENTS.md section 6.
 */

const SIMULATED_DELAY_MS = 300;
const CODE_LIFETIME_MS = 10 * 60_000;
const MAX_CODE_ATTEMPTS = 5;

type PendingCode = { code: string; expiresAt: number; attemptsLeft: number; verified: boolean };

const pendingCodes = new Map<string, PendingCode>();
const createdEmails = new Set<string>();

export type VerificationCodeSent = {
  /** Shown on screen in demo mode because no email is sent. A real backend never returns the code. */
  demoCode: string;
  expiresAt: number;
};

export type NewAccountRequest = {
  accountType: AccountType;
  role: SignUpRole;
  details: SignUpDetails;
};

export type CreatedAccount = {
  email: string;
  role: SignUpRole;
  status: "active" | "pendingApproval";
};

function wait(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
}

function emailKey(email: string): string {
  return email.trim().toLowerCase();
}

function randomCode(): string {
  const [value] = crypto.getRandomValues(new Uint32Array(1));
  return String(value % 1_000_000).padStart(6, "0");
}

export async function requestVerificationCode(email: string): Promise<VerificationCodeSent> {
  await wait();
  const key = emailKey(email);
  if (createdEmails.has(key)) throw new ApiError(409, "An account with this email already exists. Sign in instead.");

  const pending: PendingCode = {
    code: randomCode(),
    expiresAt: Date.now() + CODE_LIFETIME_MS,
    attemptsLeft: MAX_CODE_ATTEMPTS,
    verified: false,
  };
  pendingCodes.set(key, pending);
  return { demoCode: pending.code, expiresAt: pending.expiresAt };
}

export async function verifyCode(email: string, code: string): Promise<void> {
  await wait();
  const pending = pendingCodes.get(emailKey(email));
  if (!pending || pending.expiresAt < Date.now()) {
    throw new ApiError(410, "This code has expired. Send a new one.");
  }
  if (pending.attemptsLeft <= 0) throw new ApiError(429, "Too many wrong codes. Send a new one.");
  if (pending.code !== code.trim()) {
    pending.attemptsLeft -= 1;
    throw new ApiError(400, "That code isn't right. Check it and try again.");
  }
  pending.verified = true;
}

export async function createAccount({ accountType, role, details }: NewAccountRequest): Promise<CreatedAccount> {
  await wait();
  const key = emailKey(details.email);
  if (!pendingCodes.get(key)?.verified) throw new ApiError(403, "Verify your email address first.");
  if (createdEmails.has(key)) throw new ApiError(409, "An account with this email already exists. Sign in instead.");
  if (!normalisePhone(details.phone)) throw new ApiError(400, "Enter a 10-digit Indian mobile number.");

  createdEmails.add(key);
  pendingCodes.delete(key);
  return { email: key, role, status: accountType === "civilian" ? "active" : "pendingApproval" };
}

/** Turns a failed sign-up call into a message for the form. */
export function signUpErrorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}
