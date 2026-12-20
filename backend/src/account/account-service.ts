import { HttpError } from "../lib/http-error.js";
import type { SignUpBody } from "./account-schemas.js";
import { OTP_LIFETIME_MS, type AuthProvider, type Tokens } from "./auth-provider.js";
import type { Profile, ProfileStore } from "./profile-store.js";
import { initialStatus, roleAccountType, type AccountStatus, type AccountType, type UserRole } from "./roles.js";

/** What the browser learns about the signed-in user. */
export type SessionUser = {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  accountType: AccountType;
  isAdmin: boolean;
};

export type UserSummary = SessionUser & { status: AccountStatus; organisation: string; employeeId: string; createdAt: string };

export type CodeSent = { expiresAt: string; demoCode?: string };

function toSessionUser(profile: Profile): SessionUser {
  const { userId, email, fullName, role, accountType, isAdmin } = profile;
  return { userId, email, fullName, role, accountType, isAdmin };
}

function toSummary(profile: Profile): UserSummary {
  const { status, organisation, employeeId, createdAt } = profile;
  return { ...toSessionUser(profile), status, organisation, employeeId, createdAt };
}

const emailTaken = () => new HttpError(409, "An account with this email already exists. Sign in instead.");

/** Why a profile may not sign in, or null when it may. */
function refusal(profile: Profile | null): HttpError | null {
  if (!profile) return new HttpError(403, "Finish creating your account: sign up again with this email to get a new code.");
  if (profile.status === "pendingApproval") {
    return new HttpError(403, "Your account is waiting for GHMC approval. You can sign in once it is approved.");
  }
  if (profile.status === "rejected") return new HttpError(403, "This account was not approved. Contact GHMC for help.");
  return null;
}

const codeSent = (sent: { demoCode?: string }): CodeSent => ({ expiresAt: new Date(Date.now() + OTP_LIFETIME_MS).toISOString(), ...sent });

/**
 * Sign-up, sign-in, password reset and user management (AGENTS.md feature `account`, supabase.md section 6).
 * Supabase Auth holds credentials; `profiles` holds who the user is and what they may do.
 */
export function createAccountService({ auth, profiles }: { auth: AuthProvider; profiles: ProfileStore }) {
  return {
    /** Details step: creates the unconfirmed auth user and sends the code. */
    async requestVerificationCode(body: SignUpBody): Promise<CodeSent> {
      const state = await profiles.accountState(body.email);
      if (state.kind === "complete") throw emailTaken();
      // A sign-up that never reached the Review step: start it again, so the new password and code apply.
      if (state.kind === "incomplete") await auth.deleteUser(state.userId);
      return codeSent(await auth.startSignUp(body.email, body.password));
    },

    async verifyCode(email: string, code: string): Promise<void> {
      await auth.confirmSignUp(email, code);
    },

    /** Review step: checks the email is confirmed and the password matches, then creates the profile. */
    async createAccount(body: SignUpBody): Promise<{ email: string; role: UserRole; status: AccountStatus }> {
      const session = await auth.signIn(body.email, body.password);
      try {
        const { password: _password, ...details } = body;
        const status = initialStatus(body.accountType);
        if (!(await profiles.insert({ ...details, userId: session.userId, status }))) throw emailTaken();
        return { email: body.email, role: body.role, status };
      } finally {
        await auth.signOut(session.accessToken);
      }
    },

    async login(email: string, password: string): Promise<{ user: SessionUser; tokens: Tokens }> {
      const session = await auth.signIn(email, password);
      const profile = await profiles.findById(session.userId);
      const refused = refusal(profile);
      if (refused) {
        await auth.signOut(session.accessToken);
        throw refused;
      }
      return { user: toSessionUser(profile!), tokens: session };
    },

    /**
     * The user behind a request's tokens, refreshing an expired access token when the refresh token still works.
     * The profile is read on every request, so an account that is rejected or changes role loses its old access at once.
     */
    async resolveSession(tokens: Partial<Tokens>): Promise<{ user: SessionUser | null; refreshed: Tokens | null }> {
      let owner = tokens.accessToken ? await auth.verifyAccessToken(tokens.accessToken) : null;
      let refreshed: Tokens | null = null;
      if (!owner && tokens.refreshToken) {
        const session = await auth.refresh(tokens.refreshToken);
        if (session) {
          owner = session;
          refreshed = { accessToken: session.accessToken, refreshToken: session.refreshToken };
        }
      }
      // Checking the session too means a token stops working at sign-out, not only when it expires.
      const profile = owner ? await profiles.findBySession(owner.userId, owner.sessionId) : null;
      return { user: profile && !refusal(profile) ? toSessionUser(profile) : null, refreshed };
    },

    async logout(accessToken: string | undefined): Promise<void> {
      if (accessToken) await auth.signOut(accessToken);
    },

    async requestPasswordReset(email: string): Promise<CodeSent> {
      return codeSent(await auth.startPasswordReset(email));
    },

    async resetPassword(email: string, code: string, password: string): Promise<void> {
      await auth.finishPasswordReset(email, code, password);
    },

    async listUsers(filter: { status?: AccountStatus }): Promise<UserSummary[]> {
      return (await profiles.list(filter)).map(toSummary);
    },

    async decideApproval(actorId: string, userId: string, decision: "approved" | "rejected", reason: string): Promise<UserSummary> {
      const user = await profiles.findById(userId);
      if (!user) throw new HttpError(404, "No such user.");
      if (user.status !== "pendingApproval") throw new HttpError(409, "This account is not waiting for approval.");
      const status: AccountStatus = decision === "approved" ? "active" : "rejected";
      const updated = await profiles.update(
        userId,
        { status },
        { actorId, action: "user.approval", before: { status: user.status }, after: { status }, reason },
      );
      return toSummary(updated!);
    },

    async changeRole(actorId: string, userId: string, role: UserRole, reason: string): Promise<UserSummary> {
      if (actorId === userId) throw new HttpError(409, "Ask another admin to change your own role.");
      const user = await profiles.findById(userId);
      if (!user) throw new HttpError(404, "No such user.");
      const accountType = roleAccountType[role];
      if (user.isAdmin && accountType !== "ghmc") throw new HttpError(409, "An admin must keep a GHMC role. Remove admin access first.");
      const updated = await profiles.update(
        userId,
        { role, accountType },
        {
          actorId,
          action: "user.roleChange",
          before: { role: user.role, accountType: user.accountType },
          after: { role, accountType },
          reason,
        },
      );
      return toSummary(updated!);
    },
  };
}

export type AccountService = ReturnType<typeof createAccountService>;
