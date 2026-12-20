import { randomUUID } from "node:crypto";
import request from "supertest";
import { expect } from "vitest";
import { createAccountService } from "../account/account-service.js";
import type { AuthProvider, SignedIn } from "../account/auth-provider.js";
import type { AccountState, AuditEntry, Profile, ProfileStore } from "../account/profile-store.js";
import { roleAccountType, type UserRole } from "../account/roles.js";
import { HttpError } from "../lib/http-error.js";

type AuthUser = { userId: string; email: string; password: string; confirmed: boolean; code: string | null };

/**
 * In-memory stand-ins for Supabase Auth and the profiles table, so route tests run without a network or database.
 * The real implementations are covered by supabase.integration.test.ts.
 */
export function fakeAccounts() {
  const users = new Map<string, AuthUser>();
  const profiles = new Map<string, Profile>();
  const audit: (AuditEntry & { targetId: string })[] = [];
  const sessions = new Map<string, string>(); // access token -> user id
  const refreshTokens = new Map<string, string>(); // refresh token -> user id
  const pairedRefresh = new Map<string, string>(); // access token -> the refresh token issued with it
  let nextCode = 100000;

  const byEmail = (email: string) => [...users.values()].find((user) => user.email === email);
  const newCode = () => String(nextCode++);
  function startSession(userId: string): SignedIn {
    const accessToken = `access-${randomUUID()}`;
    const refreshToken = `refresh-${randomUUID()}`;
    sessions.set(accessToken, userId);
    refreshTokens.set(refreshToken, userId);
    pairedRefresh.set(accessToken, refreshToken);
    return { userId, sessionId: accessToken, accessToken, refreshToken };
  }

  const auth: AuthProvider = {
    async startSignUp(email, password) {
      const userId = randomUUID();
      const code = newCode();
      users.set(userId, { userId, email, password, confirmed: false, code });
      return { demoCode: code };
    },
    async confirmSignUp(email, code) {
      const user = byEmail(email);
      if (!user || user.code !== code) throw new HttpError(400, "That code isn't right or has expired. Check it, or send a new one.");
      user.confirmed = true;
      user.code = null;
    },
    async signIn(email, password) {
      const user = byEmail(email);
      if (!user || user.password !== password) throw new HttpError(401, "Email or password is incorrect.");
      if (!user.confirmed) throw new HttpError(403, "Verify your email address first.");
      return startSession(user.userId);
    },
    async verifyAccessToken(accessToken) {
      // The fake checks the session here; the real provider leaves that to findBySession.
      const userId = sessions.get(accessToken);
      return userId ? { userId, sessionId: accessToken } : null;
    },
    async refresh(refreshToken) {
      const userId = refreshTokens.get(refreshToken);
      if (!userId) return null;
      refreshTokens.delete(refreshToken);
      return startSession(userId);
    },
    async signOut(accessToken, everywhere = false) {
      // Like Supabase, signing out a session also revokes the refresh token issued with it.
      const userId = sessions.get(accessToken);
      sessions.delete(accessToken);
      refreshTokens.delete(pairedRefresh.get(accessToken) ?? "");
      if (everywhere && userId) {
        for (const [token, id] of sessions) if (id === userId) sessions.delete(token);
        for (const [token, id] of refreshTokens) if (id === userId) refreshTokens.delete(token);
      }
    },
    async deleteUser(userId) {
      users.delete(userId);
    },
    async startPasswordReset(email) {
      const user = byEmail(email);
      if (!user) return {};
      user.code = newCode();
      return { demoCode: user.code };
    },
    async finishPasswordReset(email, code, password) {
      const user = byEmail(email);
      if (!user || !user.code || user.code !== code) throw new HttpError(400, "That code isn't right or has expired. Check it, or send a new one.");
      user.password = password;
      user.code = null;
      for (const [token, id] of sessions) if (id === user.userId) sessions.delete(token);
      for (const [token, id] of refreshTokens) if (id === user.userId) refreshTokens.delete(token);
    },
  };

  const store: ProfileStore = {
    async accountState(email): Promise<AccountState> {
      const user = byEmail(email);
      if (!user) return { kind: "none" };
      return profiles.has(user.userId) ? { kind: "complete" } : { kind: "incomplete", userId: user.userId };
    },
    async insert(profile) {
      if (profiles.has(profile.userId)) return false;
      const { userId, status, ...details } = profile;
      profiles.set(userId, { ...details, userId, status, isAdmin: false, createdAt: new Date().toISOString() });
      return true;
    },
    async findById(userId) {
      return profiles.get(userId) ?? null;
    },
    async findBySession(userId) {
      return profiles.get(userId) ?? null;
    },
    async list({ status }) {
      return [...profiles.values()].filter((profile) => !status || profile.status === status);
    },
    async update(userId, change, entry) {
      const profile = profiles.get(userId);
      if (!profile) return null;
      const updated = { ...profile, ...change };
      profiles.set(userId, updated);
      audit.push({ ...entry, targetId: userId });
      return updated;
    },
  };

  return { service: createAccountService({ auth, profiles: store }), users, profiles, audit, sessions };
}

export const PASSWORD = "Dustfree2026";

const accountDetails = (email: string, role: UserRole) => ({
  accountType: roleAccountType[role],
  role,
  fullName: "Asha Rao",
  email,
  phone: "98765 43210",
  languageCode: "en-IN",
  area: "Jeedimetla",
  employeeId: roleAccountType[role] === "ghmc" ? "GHMC-1042" : "",
  organisation: roleAccountType[role] === "partner" ? "Deccan Recyclers" : "",
  password: PASSWORD,
});

type Server = Parameters<typeof request>[0];

/** Runs the three sign-up calls the sign-up page makes, and returns the Review step's response. */
export async function signUp(server: Server, email: string, role: UserRole) {
  const body = accountDetails(email, role);
  const sent = await request(server).post("/api/auth/signup/code").send(body);
  expect(sent.status).toBe(201);
  expect((await request(server).post("/api/auth/signup/verify").send({ email, code: sent.body.demoCode })).status).toBe(204);
  return request(server).post("/api/auth/signup").send(body);
}

/** Signs up, activates the account (and makes it admin when asked), signs in, and returns the session cookies. */
export async function signedIn(
  server: Server,
  accounts: ReturnType<typeof fakeAccounts>,
  email: string,
  role: UserRole,
  { isAdmin = false } = {},
): Promise<string[]> {
  expect((await signUp(server, email, role)).status).toBe(201);
  const profile = [...accounts.profiles.values()].find((candidate) => candidate.email === email.toLowerCase())!;
  accounts.profiles.set(profile.userId, { ...profile, status: "active", isAdmin });
  const login = await request(server).post("/api/auth/login").send({ email, password: PASSWORD });
  expect(login.status).toBe(200);
  return login.headers["set-cookie"] as unknown as string[];
}
