import { ApiError, apiRequest } from "../../lib/api-client";
import type { VerificationCodeSent } from "./signup-api";

/** Emails a 6-digit reset code (shown on screen instead while AUTH_DEMO_CODES=true). Answers the same for unknown emails. */
export function requestPasswordReset(email: string): Promise<VerificationCodeSent> {
  return apiRequest<VerificationCodeSent>("/auth/password/forgot", { method: "POST", body: { email: email.trim() } });
}

export function resetPassword(email: string, code: string, password: string): Promise<void> {
  return apiRequest<void>("/auth/password/reset", { method: "POST", body: { email: email.trim(), code: code.trim(), password } });
}

export function resetErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 429) return "Too many attempts. Wait a minute and try again.";
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}
