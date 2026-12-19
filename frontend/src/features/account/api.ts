import { ApiError, apiRequest } from "../../lib/api-client";

/** The signed-in user. Replace with the shared/ Zod schema once it exists (AGENTS.md section 6). */
export type SessionUser = {
  userId: string;
  email: string;
  role: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
};

export function login(credentials: LoginCredentials): Promise<SessionUser> {
  return apiRequest<SessionUser>("/auth/login", { method: "POST", body: credentials });
}

export function logout(): Promise<void> {
  return apiRequest<void>("/auth/logout", { method: "POST" });
}

/** Returns the signed-in user, or null when nobody is signed in or the server can't be reached. */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  try {
    return await apiRequest<SessionUser>("/auth/me");
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 0)) {
      return null;
    }
    throw error;
  }
}

/** Turns a failed sign-in into a message for the form. */
export function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Email or password is incorrect.";
    if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
    return error.message;
  }
  return "Something went wrong. Try again.";
}
