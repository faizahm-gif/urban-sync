import type { CookieOptions, Request, RequestHandler, Response } from "express";
import type { AccountService, SessionUser } from "./account-service.js";
import type { Tokens } from "./auth-provider.js";
import { can, type Action } from "./roles.js";

/** The Supabase access and refresh tokens. httpOnly, so page scripts never see them. */
export const ACCESS_COOKIE = "urbanSyncAccess";
export const REFRESH_COOKIE = "urbanSyncRefresh";
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;

declare module "express-serve-static-core" {
  interface Request {
    /** Set by `authenticate` when the request carries a valid session for an active account. */
    user?: SessionUser;
  }
}

function cookieOptions(): CookieOptions {
  return { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api" };
}

export function startSession(response: Response, tokens: Tokens): void {
  const options = { ...cookieOptions(), maxAge: SESSION_LIFETIME_MS };
  response.cookie(ACCESS_COOKIE, tokens.accessToken, options);
  response.cookie(REFRESH_COOKIE, tokens.refreshToken, options);
}

export function endSession(response: Response): void {
  response.clearCookie(ACCESS_COOKIE, cookieOptions());
  response.clearCookie(REFRESH_COOKIE, cookieOptions());
}

export function sessionTokens(request: Request): Partial<Tokens> {
  const cookie = (name: string) => (typeof request.cookies?.[name] === "string" ? (request.cookies[name] as string) : undefined);
  return { accessToken: cookie(ACCESS_COOKIE), refreshToken: cookie(REFRESH_COOKIE) };
}

/** Reads the session cookies and sets `request.user`, renewing the cookies when the access token was refreshed. */
export function authenticate(accounts: AccountService): RequestHandler {
  return async (request, response, next) => {
    const tokens = sessionTokens(request);
    if (!tokens.accessToken && !tokens.refreshToken) return next();
    try {
      const { user, refreshed } = await accounts.resolveSession(tokens);
      if (refreshed) startSession(response, refreshed);
      request.user = user ?? undefined;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireSignIn: RequestHandler = (request, response, next) => {
  if (!request.user) {
    response.status(401).json({ message: "Sign in to continue." });
    return;
  }
  next();
};

/** Refuses the request unless the signed-in user's role allows the action (see `can` in roles.ts). */
export function requirePermission(action: Action): RequestHandler {
  return (request, response, next) => {
    if (!request.user) {
      response.status(401).json({ message: "Sign in to continue." });
      return;
    }
    if (!can(request.user, action)) {
      response.status(403).json({ message: "Your role doesn't allow this." });
      return;
    }
    next();
  };
}
