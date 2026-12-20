import type { AuthError, SupabaseClient } from "@supabase/supabase-js";
import { HttpError } from "../lib/http-error.js";

/** A signed-in Supabase session, kept in the browser's httpOnly cookies. */
export type Tokens = { accessToken: string; refreshToken: string };
export type SignedIn = Tokens & { userId: string; sessionId: string };
/** Who an access token belongs to, and which Supabase session issued it. */
export type TokenOwner = { userId: string; sessionId: string };

/** Present only while AUTH_DEMO_CODES=true: the code is returned for the screen and no email is sent. */
export type CodeSent = { demoCode?: string };

/**
 * Every call the account service makes to the auth provider. Passwords live only there (Supabase Auth).
 * Route tests use an in-memory fake of this interface; `createSupabaseAuth` is the real one.
 */
export type AuthProvider = {
  /** Creates an unconfirmed user and sends (or, in demo mode, returns) a 6-digit confirmation code. */
  startSignUp(email: string, password: string): Promise<CodeSent>;
  confirmSignUp(email: string, code: string): Promise<void>;
  /** Throws 401 for a wrong email or password, 403 while the email is unconfirmed. */
  signIn(email: string, password: string): Promise<SignedIn>;
  /**
   * The owner of a validly signed, unexpired access token, or null. The signature check is local, so a token
   * outlives sign-out until it expires: the caller must also check the session still exists.
   */
  verifyAccessToken(accessToken: string): Promise<TokenOwner | null>;
  /** New tokens for a refresh token, or null when it is no longer valid. */
  refresh(refreshToken: string): Promise<SignedIn | null>;
  /** Ends the session the access token belongs to; `everywhere` ends all the user's sessions. */
  signOut(accessToken: string, everywhere?: boolean): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  /** Sends (or returns) a 6-digit recovery code. Says nothing about whether the account exists. */
  startPasswordReset(email: string): Promise<CodeSent>;
  finishPasswordReset(email: string, code: string, password: string): Promise<void>;
};

/** Reads the user and session ids from an access token Supabase has just issued (so its signature needs no check). */
function signedIn(accessToken: string, refreshToken: string): SignedIn {
  const claims = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8")) as { sub: string; session_id: string };
  return { userId: claims.sub, sessionId: claims.session_id, accessToken, refreshToken };
}

export const OTP_LIFETIME_MS = 10 * 60_000; // auth.email.otp_expiry = 600 (supabase/config.jsonc)

const wrongCode = () => new HttpError(400, "That code isn't right or has expired. Check it, or send a new one.");

function fail(context: string, error: AuthError): never {
  console.error(`Supabase Auth ${context} failed:`, error.code ?? error.status, error.message);
  if (error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
    throw new HttpError(429, "Too many attempts. Wait a minute and try again.");
  }
  throw new HttpError(502, "The sign-in service isn't answering properly. Try again in a minute.");
}

export function createSupabaseAuth(clients: { anon: () => SupabaseClient; admin: SupabaseClient }, { demoCodes }: { demoCodes: boolean }): AuthProvider {
  const { anon, admin } = clients;

  async function signOut(accessToken: string, everywhere = false) {
    const { error } = await admin.auth.admin.signOut(accessToken, everywhere ? "global" : "local");
    // An expired or already-revoked token is already signed out.
    if (error && error.status !== 401 && error.status !== 403 && error.status !== 404) fail("signOut", error);
  }

  return {
    signOut,

    async startSignUp(email, password) {
      if (demoCodes) {
        const { data, error } = await admin.auth.admin.generateLink({ type: "signup", email, password });
        if (error) fail("generateLink(signup)", error);
        return { demoCode: data.properties.email_otp };
      }
      const { error } = await anon().auth.signUp({ email, password });
      if (error) {
        if (error.code === "weak_password") throw new HttpError(400, "Choose a stronger password.");
        fail("signUp", error);
      }
      return {};
    },

    async confirmSignUp(email, code) {
      const { data, error } = await anon().auth.verifyOtp({ email, token: code, type: "email" });
      if (error) {
        if (error.code === "otp_expired" || error.code === "otp_disabled" || error.status === 403) throw wrongCode();
        fail("verifyOtp(email)", error);
      }
      // Confirming signs the user in. The account isn't finished until the Review step, so end that session.
      if (data.session) await signOut(data.session.access_token);
    },

    async signIn(email, password) {
      const { data, error } = await anon().auth.signInWithPassword({ email, password });
      if (error) {
        if (error.code === "email_not_confirmed") throw new HttpError(403, "Verify your email address first.");
        if (error.code === "invalid_credentials" || error.status === 400) throw new HttpError(401, "Email or password is incorrect.");
        fail("signInWithPassword", error);
      }
      return signedIn(data.session.access_token, data.session.refresh_token);
    },

    async verifyAccessToken(accessToken) {
      const { data, error } = await anon().auth.getClaims(accessToken);
      if (error || !data) return null;
      const { sub, session_id: sessionId } = data.claims;
      return typeof sub === "string" && typeof sessionId === "string" ? { userId: sub, sessionId } : null;
    },

    async refresh(refreshToken) {
      const { data, error } = await anon().auth.refreshSession({ refresh_token: refreshToken });
      if (error || !data.session) return null;
      return signedIn(data.session.access_token, data.session.refresh_token);
    },

    async deleteUser(userId) {
      const { error } = await admin.auth.admin.deleteUser(userId);
      if (error && error.status !== 404) fail("deleteUser", error);
    },

    async startPasswordReset(email) {
      if (demoCodes) {
        const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
        // No such user: answer as if a code were sent, so the form can't be used to find accounts.
        if (error) return {};
        return { demoCode: data.properties.email_otp };
      }
      const { error } = await anon().auth.resetPasswordForEmail(email);
      if (error && (error.status === 429 || error.code?.startsWith("over_"))) fail("resetPasswordForEmail", error);
      return {};
    },

    async finishPasswordReset(email, code, password) {
      const { data, error } = await anon().auth.verifyOtp({ email, token: code, type: "recovery" });
      if (error || !data.user || !data.session) {
        if (!error || error.code === "otp_expired" || error.status === 403) throw wrongCode();
        fail("verifyOtp(recovery)", error);
      }
      // End every session first, including any an attacker may hold with the old password. Changing the
      // password ends the recovery session, so this must come before it.
      await signOut(data.session.access_token, true);
      const updated = await admin.auth.admin.updateUserById(data.user.id, { password });
      if (updated.error) {
        if (updated.error.code === "weak_password") throw new HttpError(400, "Choose a stronger password.");
        fail("updateUserById", updated.error);
      }
    },
  };
}
