import { useMutation } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { buttonClasses } from "../../components/Button";
import { AuthField, authLinkClasses } from "./AuthField";
import { CheckIcon, DotIcon, LockIcon, MailIcon, ShieldIcon } from "./login-icons";
import { LoginBrandPanel } from "./LoginBrandPanel";
import { requestPasswordReset, resetErrorMessage, resetPassword } from "./password-api";
import type { VerificationCodeSent } from "./signup-api";
import { LOGIN_PATH } from "./RequireSignIn";
import { maskEmail, passwordChecks } from "./signup-rules";
import { ErrorBanner, StepHeading } from "./SignUpSteps";

/** Forgot password: the sign-in layout with two steps, email then code and new password (supabase.md section 6). */
export function ResetPasswordPage() {
  return (
    <div className="grid min-h-screen bg-molten-950 font-sans lg:grid-cols-2">
      <LoginBrandPanel />
      <main className="flex flex-col bg-[radial-gradient(50rem_30rem_at_100%_0%,rgb(177_48_6_/_0.35),transparent_60%)] px-6 py-8 text-ink sm:px-10 lg:px-14 lg:py-12">
        <p className="self-end text-sm text-ink-muted">
          Remembered it?{" "}
          <Link to={LOGIN_PATH} className={authLinkClasses}>
            Sign in
          </Link>
        </p>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <ResetPasswordForm />
        </div>
      </main>
    </div>
  );
}

function ResetPasswordForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const checklistId = useId();

  const [sent, setSent] = useState<VerificationCodeSent | null>(null);
  const sendCode = useMutation({ mutationFn: requestPasswordReset, onSuccess: setSent });
  const reset = useMutation({
    mutationFn: () => resetPassword(email, code, password),
    onSuccess: () => navigate(`${LOGIN_PATH}?passwordChanged=1`, { replace: true }),
  });
  const codeSent = sent !== null;

  // Move focus to the second step's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (codeSent) headingRef.current?.focus();
  }, [codeSent]);

  const checks = passwordChecks(password);
  const canReset = /^\d{6}$/.test(code) && checks.every((check) => check.met);

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendCode.mutate(email);
  }

  function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canReset) reset.mutate();
  }

  if (!sent) {
    return (
      <form onSubmit={handleSend} className="flex flex-col gap-5">
        <StepHeading headingRef={headingRef} title="Reset your password">
          Enter the email address you signed up with. We'll send you a 6-digit code.
        </StepHeading>
        <AuthField
          label="Email address"
          icon={<MailIcon />}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <ErrorBanner message={sendCode.isError ? resetErrorMessage(sendCode.error) : null} />
        <button type="submit" disabled={sendCode.isPending} className={`${buttonClasses("primary")} w-full py-3`}>
          {sendCode.isPending ? "Sending…" : "Send reset code"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleReset} className="flex flex-col gap-5">
      <StepHeading headingRef={headingRef} title="Choose a new password">
        If <span className="font-semibold text-ink">{maskEmail(email)}</span> has an account, we sent it a 6-digit code. It works
        for 10 minutes.
      </StepHeading>

      {sent.demoCode && (
        <p className="rounded-[10px] border border-dashed border-molten-300/60 bg-molten-900/40 px-3 py-2 text-sm text-ink-muted">
          <span className="font-semibold text-molten-300">Demo mode:</span> no email is sent yet. Your code is{" "}
          <span className="font-mono font-semibold tracking-widest text-ink">{sent.demoCode}</span>.
        </p>
      )}

      <AuthField
        label="Reset code"
        icon={<ShieldIcon />}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
      />
      <div className="flex flex-col gap-2">
        <AuthField
          label="New password"
          icon={<LockIcon />}
          type={isPasswordVisible ? "text" : "password"}
          autoComplete="new-password"
          placeholder="••••••••••"
          aria-describedby={checklistId}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          trailing={
            <button
              type="button"
              aria-label={isPasswordVisible ? "Hide password" : "Show password"}
              onClick={() => setIsPasswordVisible((visible) => !visible)}
              className="rounded px-1 text-xs font-semibold text-molten-300 hover:text-molten-400"
            >
              {isPasswordVisible ? "Hide" : "Show"}
            </button>
          }
        />
        <ul id={checklistId} aria-label="Password rules" className="flex flex-col gap-1 text-xs">
          {checks.map((check) => (
            <li key={check.label} className={`flex items-center gap-1.5 ${check.met ? "text-molten-300" : "text-ink-muted/80"}`}>
              {check.met ? <CheckIcon className="size-3.5" /> : <DotIcon className="size-3.5" />}
              {check.label}
              <span className="sr-only">{check.met ? " (met)" : " (not met yet)"}</span>
            </li>
          ))}
        </ul>
      </div>

      <ErrorBanner message={reset.isError ? resetErrorMessage(reset.error) : null} />

      <button type="submit" disabled={!canReset || reset.isPending} className={`${buttonClasses("primary")} w-full py-3`}>
        {reset.isPending ? "Changing…" : "Change password"}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={() => setSent(null)} className={authLinkClasses}>
          Change email
        </button>
        <button type="button" onClick={() => sendCode.mutate(email)} disabled={sendCode.isPending} className={`${authLinkClasses} disabled:opacity-60`}>
          {sendCode.isPending ? "Sending…" : "Send a new code"}
        </button>
      </div>
    </form>
  );
}
