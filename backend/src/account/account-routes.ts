import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { handle, parseBody } from "../lib/http-error.js";
import { approvalBody, emailBody, loginBody, passwordResetBody, roleChangeBody, signUpBody, verifyCodeBody } from "./account-schemas.js";
import type { AccountService } from "./account-service.js";
import { accountStatuses, type AccountStatus } from "./roles.js";
import { endSession, requirePermission, requireSignIn, sessionTokens, startSession } from "./session.js";

function limiter(limit: number) {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many attempts. Wait a minute and try again." },
  });
}

/** Sign-up, sign-in, password reset and user management (AGENTS.md section 6, feature `account`). */
export function accountRouter(accounts: AccountService | null): Router {
  const router = Router();
  if (!accounts) {
    router.use(["/auth", "/users"], (_request, response) => {
      response.status(503).json({
        message: "Accounts aren't configured on the server yet (set SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and DATABASE_URL).",
      });
    });
    return router;
  }

  router.post(
    "/auth/signup/code",
    limiter(5),
    handle(async (request, response) => {
      response.status(201).json(await accounts.requestVerificationCode(parseBody(signUpBody, request)));
    }),
  );

  router.post(
    "/auth/signup/verify",
    limiter(10),
    handle(async (request, response) => {
      const { email, code } = parseBody(verifyCodeBody, request);
      await accounts.verifyCode(email, code);
      response.status(204).end();
    }),
  );

  router.post(
    "/auth/signup",
    limiter(5),
    handle(async (request, response) => {
      response.status(201).json(await accounts.createAccount(parseBody(signUpBody, request)));
    }),
  );

  router.post(
    "/auth/login",
    limiter(10),
    handle(async (request, response) => {
      const { email, password } = parseBody(loginBody, request);
      const { user, tokens } = await accounts.login(email, password);
      startSession(response, tokens);
      response.json(user);
    }),
  );

  router.post(
    "/auth/logout",
    handle(async (request, response) => {
      await accounts.logout(sessionTokens(request).accessToken);
      endSession(response);
      response.status(204).end();
    }),
  );

  router.get("/auth/me", requireSignIn, (request, response) => {
    response.json(request.user);
  });

  router.post(
    "/auth/password/forgot",
    limiter(5),
    handle(async (request, response) => {
      const { email } = parseBody(emailBody, request);
      response.status(202).json(await accounts.requestPasswordReset(email));
    }),
  );

  router.post(
    "/auth/password/reset",
    limiter(10),
    handle(async (request, response) => {
      const { email, code, password } = parseBody(passwordResetBody, request);
      await accounts.resetPassword(email, code, password);
      endSession(response);
      response.status(204).end();
    }),
  );

  router.get(
    "/users",
    requirePermission("user.manage"),
    handle(async (request, response) => {
      const status = request.query.status;
      const filter = accountStatuses.includes(status as AccountStatus) ? { status: status as AccountStatus } : {};
      response.json(await accounts.listUsers(filter));
    }),
  );

  router.post(
    "/users/:userId/approval",
    requirePermission("user.manage"),
    handle(async (request, response) => {
      const { decision, reason } = parseBody(approvalBody, request);
      response.json(await accounts.decideApproval(request.user!.userId, String(request.params.userId), decision, reason));
    }),
  );

  router.patch(
    "/users/:userId/role",
    requirePermission("user.manage"),
    handle(async (request, response) => {
      const { role, reason } = parseBody(roleChangeBody, request);
      response.json(await accounts.changeRole(request.user!.userId, String(request.params.userId), role, reason));
    }),
  );

  return router;
}
