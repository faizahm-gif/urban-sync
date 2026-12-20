import { z } from "zod";
import { accountTypes, roleAccountType, userRoles } from "./roles.js";

/*
 * Request bodies for the account routes. They repeat the sign-up form's checks
 * (frontend/src/features/account/signup-rules.ts) because the server must not trust the browser.
 * Move them to shared/ once that package exists (AGENTS.md section 6).
 */

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter an email address like name@example.com.");

/** Indian mobile number as ten digits. Accepts spaces, dashes and a +91 or 0 prefix. */
const phone = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."));

const password = z
  .string()
  .min(10, "Choose a password of at least 10 characters.")
  .max(128, "Use 128 characters or fewer.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/\d/, "Include a number.");

export const emailBody = z.object({ email });

const code = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.");

export const verifyCodeBody = z.object({ email, code });

export const passwordResetBody = z.object({ email, code, password });

export const signUpBody = z
  .object({
    accountType: z.enum(accountTypes),
    role: z.enum(userRoles),
    fullName: z.string().trim().min(2, "Enter your full name.").max(80, "Use 80 characters or fewer."),
    email,
    phone,
    languageCode: z.enum(["en-IN", "hi-IN", "te-IN"]),
    area: z.string().trim().max(120).default(""),
    employeeId: z.string().trim().max(20).default(""),
    organisation: z.string().trim().max(120).default(""),
    password,
  })
  .superRefine((body, context) => {
    if (roleAccountType[body.role] !== body.accountType) {
      context.addIssue({ code: "custom", path: ["role"], message: "That role doesn't belong to this account type." });
    }
    if (body.accountType === "ghmc" && !/^[A-Za-z0-9-]{4,20}$/.test(body.employeeId)) {
      context.addIssue({
        code: "custom",
        path: ["employeeId"],
        message: "Enter your GHMC employee ID (4 to 20 letters, digits or dashes).",
      });
    }
    if (body.accountType === "partner" && body.organisation.length < 2) {
      context.addIssue({ code: "custom", path: ["organisation"], message: "Enter your company or organisation name." });
    }
  })
  .transform((body) => ({
    ...body,
    employeeId: body.accountType === "ghmc" ? body.employeeId : "",
    organisation: body.accountType === "partner" ? body.organisation : "",
  }));
export type SignUpBody = z.infer<typeof signUpBody>;

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });

export const approvalBody = z.object({
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500).default(""),
});

export const roleChangeBody = z.object({ role: z.enum(userRoles), reason: z.string().trim().max(500).default("") });
