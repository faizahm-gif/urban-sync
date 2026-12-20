import { ApiError, apiRequest } from "../../lib/api-client";

/** The signed-in user, as the backend's GET /auth/me returns it. A dummy sign-in is kept in this browser and takes precedence. */
export type SessionUser = {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  accountType: string;
  isAdmin: boolean;
};

export type LoginCredentials = {
  username: string;
  password: string;
};

/** Dummy sign-in for the demo: one account, admin / admin. Nothing is sent to the server. */
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin";
const DEMO_SESSION_KEY = "urban-sync.demoSession";

const demoUser: SessionUser = {
  userId: "admin",
  email: DEMO_USERNAME,
  fullName: "Admin",
  role: "admin",
  accountType: "demo",
  isAdmin: true,
};

export function login(credentials: LoginCredentials): Promise<SessionUser> {
  if (credentials.username !== DEMO_USERNAME || credentials.password !== DEMO_PASSWORD) {
    return Promise.reject(new Error("Username or password is incorrect."));
  }
  localStorage.setItem(DEMO_SESSION_KEY, "true");
  return Promise.resolve(demoUser);
}

export function logout(): Promise<void> {
  localStorage.removeItem(DEMO_SESSION_KEY);
  return Promise.resolve();
}

/** Returns the signed-in user, or null when nobody is signed in or the server can't be reached. */
export async function fetchSessionUser(): Promise<SessionUser | null> {
  if (localStorage.getItem(DEMO_SESSION_KEY) === "true") return demoUser;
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
export function loginErrorMessage(): string {
  return "Username or password is incorrect.";
}
