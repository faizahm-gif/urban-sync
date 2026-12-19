import { useId, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { Link } from "react-router";
import { buttonClasses } from "../../components/Button";
import { AuthField, authLinkClasses } from "./AuthField";
import {
  BadgeIcon,
  BuildingIcon,
  CheckIcon,
  DotIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  ShieldIcon,
  UserIcon,
} from "./login-icons";
import type { CreatedAccount } from "./signup-api";
import {
  accountTypeOption,
  accountTypeOptions,
  languageOptions,
  maskEmail,
  normalisePhone,
  passwordChecks,
  roleLabel,
  validateDetails,
  type AccountType,
  type LanguageCode,
  type SignUpDetails,
  type SignUpRole,
} from "./signup-rules";

type HeadingRef = RefObject<HTMLHeadingElement | null>;

function StepHeading({ headingRef, title, children }: { headingRef: HeadingRef; title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 ref={headingRef} tabIndex={-1} className="text-molten font-display text-3xl font-bold tracking-tight focus:outline-none">
        {title}
      </h2>
      <p className="mt-2 text-ink-muted">{children}</p>
    </div>
  );
}

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-[10px] border border-danger/40 bg-molten-900/60 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

function StepActions({ onBack, backLabel = "Back", children }: { onBack?: () => void; backLabel?: string; children: ReactNode }) {
  return (
    <div className="mt-2 flex items-center gap-3">
      {onBack && (
        <button type="button" onClick={onBack} className={`${buttonClasses("ghost")} py-3`}>
          {backLabel}
        </button>
      )}
      {children}
    </div>
  );
}

const choiceClasses =
  "flex cursor-pointer items-start gap-3 rounded-[10px] border border-molten-400/30 bg-molten-950/60 p-4 transition has-checked:border-molten-300 has-checked:bg-molten-900/50 has-checked:shadow-glow has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-molten-300";

// Step 1 -------------------------------------------------------------------------------------------

type AccountTypeStepProps = {
  headingRef: HeadingRef;
  accountType: AccountType;
  role: SignUpRole;
  onAccountTypeChange: (accountType: AccountType) => void;
  onRoleChange: (role: SignUpRole) => void;
  onContinue: () => void;
};

export function AccountTypeStep({ headingRef, accountType, role, onAccountTypeChange, onRoleChange, onContinue }: AccountTypeStepProps) {
  const roles = accountTypeOption(accountType).roles;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onContinue();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <StepHeading headingRef={headingRef} title="Create your account">
        Tell us who you are, so you see the right tools.
      </StepHeading>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-[13px] font-semibold text-ink-muted">I am a…</legend>
        {accountTypeOptions.map((option) => (
          <label key={option.accountType} className={choiceClasses}>
            <input
              type="radio"
              name="accountType"
              value={option.accountType}
              checked={accountType === option.accountType}
              onChange={() => onAccountTypeChange(option.accountType)}
              className="mt-1 size-4 accent-molten-400"
            />
            <span>
              <span className="block font-semibold text-ink">{option.label}</span>
              <span className="block text-sm text-ink-muted">{option.description}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {roles.length > 1 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 text-[13px] font-semibold text-ink-muted">Your role</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {roles.map((option) => (
              <label key={option.role} className={`${choiceClasses} p-3`}>
                <input
                  type="radio"
                  name="role"
                  value={option.role}
                  checked={role === option.role}
                  onChange={() => onRoleChange(option.role)}
                  className="mt-1 size-4 accent-molten-400"
                />
                <span>
                  <span className="block text-sm font-semibold text-ink">{option.label}</span>
                  <span className="block text-xs text-ink-muted">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-1 flex items-start gap-2 text-xs text-ink-muted">
            <ShieldIcon className="mt-0.5 size-4 shrink-0 text-molten-300" />A GHMC admin checks staff and partner accounts
            before they can sign in.
          </p>
        </fieldset>
      )}

      <button type="submit" className={`${buttonClasses("primary")} w-full py-3`}>
        Continue
      </button>
    </form>
  );
}

// Step 2 -------------------------------------------------------------------------------------------

type DetailsStepProps = {
  headingRef: HeadingRef;
  accountType: AccountType;
  details: SignUpDetails;
  onChange: (details: SignUpDetails) => void;
  isSending: boolean;
  sendError: string | null;
  onBack: () => void;
  onContinue: () => void;
};

export function DetailsStep({ headingRef, accountType, details, onChange, isSending, sendError, onBack, onContinue }: DetailsStepProps) {
  const [showErrors, setShowErrors] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const languageId = useId();
  const checklistId = useId();
  const errors = showErrors ? validateDetails(accountType, details) : {};

  function update<Key extends keyof SignUpDetails>(key: Key, value: SignUpDetails[Key]) {
    onChange({ ...details, [key]: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateDetails(accountType, details);
    setShowErrors(true);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    onContinue();
  }

  const passwordToggle = (
    <button
      type="button"
      aria-label={isPasswordVisible ? "Hide password" : "Show password"}
      onClick={() => setIsPasswordVisible((visible) => !visible)}
      className="rounded px-1 text-xs font-semibold text-molten-300 hover:text-molten-400"
    >
      {isPasswordVisible ? "Hide" : "Show"}
    </button>
  );

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
      <StepHeading headingRef={headingRef} title="Your details">
        We use these to verify you and keep you updated on your reports.
      </StepHeading>

      <AuthField
        label="Full name"
        name="fullName"
        icon={<UserIcon />}
        autoComplete="name"
        placeholder="As on your ID"
        value={details.fullName}
        onChange={(event) => update("fullName", event.target.value)}
        error={errors.fullName}
      />
      <AuthField
        label="Email address"
        name="email"
        type="email"
        icon={<MailIcon />}
        autoComplete="email"
        placeholder="you@example.com"
        hint="We send a code here to check it's yours."
        value={details.email}
        onChange={(event) => update("email", event.target.value)}
        error={errors.email}
      />
      <AuthField
        label="Mobile number"
        name="phone"
        type="tel"
        inputMode="tel"
        icon={
          <>
            <PhoneIcon />
            <span className="text-sm text-ink-muted">+91</span>
          </>
        }
        autoComplete="tel-national"
        placeholder="98765 43210"
        value={details.phone}
        onChange={(event) => update("phone", event.target.value)}
        error={errors.phone}
      />

      {accountType === "ghmc" && (
        <AuthField
          label="GHMC employee ID"
          name="employeeId"
          icon={<BadgeIcon />}
          autoComplete="off"
          placeholder="GHMC-12345"
          hint="An admin matches this against GHMC records."
          value={details.employeeId}
          onChange={(event) => update("employeeId", event.target.value)}
          error={errors.employeeId}
        />
      )}
      {accountType === "partner" && (
        <AuthField
          label="Company or organisation"
          name="organisation"
          icon={<BuildingIcon />}
          autoComplete="organization"
          placeholder="Deccan Recyclers Pvt Ltd"
          value={details.organisation}
          onChange={(event) => update("organisation", event.target.value)}
          error={errors.organisation}
        />
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <AuthField
          label="Area or ward (optional)"
          name="area"
          icon={<PinIcon />}
          autoComplete="address-level3"
          placeholder="Jeedimetla"
          value={details.area}
          onChange={(event) => update("area", event.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={languageId} className="text-[13px] font-semibold text-ink-muted">
            Preferred language
          </label>
          <select
            id={languageId}
            name="languageCode"
            value={details.languageCode}
            onChange={(event) => update("languageCode", event.target.value as LanguageCode)}
            className="rounded-[10px] border border-molten-400/40 bg-molten-950 px-3 py-2.5 text-sm text-ink focus:border-molten-300 focus:shadow-glow focus:outline-none"
          >
            {languageOptions.map((option) => (
              <option key={option.languageCode} value={option.languageCode}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <AuthField
          label="Password"
          name="password"
          type={isPasswordVisible ? "text" : "password"}
          icon={<LockIcon />}
          autoComplete="new-password"
          placeholder="••••••••••"
          aria-describedby={checklistId}
          value={details.password}
          onChange={(event) => update("password", event.target.value)}
          trailing={passwordToggle}
          error={errors.password}
        />
        <ul id={checklistId} aria-label="Password rules" className="flex flex-col gap-1 text-xs">
          {passwordChecks(details.password).map((check) => (
            <li key={check.label} className={`flex items-center gap-1.5 ${check.met ? "text-molten-300" : "text-ink-muted/80"}`}>
              {check.met ? <CheckIcon className="size-3.5" /> : <DotIcon className="size-3.5" />}
              {check.label}
              <span className="sr-only">{check.met ? " (met)" : " (not met yet)"}</span>
            </li>
          ))}
        </ul>
      </div>
      <AuthField
        label="Confirm password"
        name="confirmPassword"
        type={isPasswordVisible ? "text" : "password"}
        icon={<LockIcon />}
        autoComplete="new-password"
        placeholder="••••••••••"
        value={details.confirmPassword}
        onChange={(event) => update("confirmPassword", event.target.value)}
        error={errors.confirmPassword}
      />

      <ErrorBanner message={sendError} />

      <StepActions onBack={onBack}>
        <button type="submit" disabled={isSending} className={`${buttonClasses("primary")} flex-1 py-3`}>
          {isSending ? "Sending code…" : "Send verification code"}
        </button>
      </StepActions>
    </form>
  );
}

// Step 3 -------------------------------------------------------------------------------------------

type VerifyStepProps = {
  headingRef: HeadingRef;
  email: string;
  demoCode: string;
  isChecking: boolean;
  checkError: string | null;
  isResending: boolean;
  onResend: () => void;
  onChangeEmail: () => void;
  onVerify: (code: string) => void;
};

export function VerifyStep(props: VerifyStepProps) {
  const { headingRef, email, demoCode, isChecking, checkError, isResending, onResend, onChangeEmail, onVerify } = props;
  const [code, setCode] = useState("");
  const isComplete = /^\d{6}$/.test(code);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isComplete) onVerify(code);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <StepHeading headingRef={headingRef} title="Verify your email">
        We sent a 6-digit code to <span className="font-semibold text-ink">{maskEmail(email)}</span>. It works for 10
        minutes.
      </StepHeading>

      <p className="rounded-[10px] border border-dashed border-molten-300/60 bg-molten-900/40 px-3 py-2 text-sm text-ink-muted">
        <span className="font-semibold text-molten-300">Demo mode:</span> no email is sent yet. Your code is{" "}
        <span className="font-mono font-semibold tracking-widest text-ink">{demoCode}</span>.
      </p>

      <AuthField
        label="Verification code"
        name="code"
        icon={<ShieldIcon />}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
      />

      <ErrorBanner message={checkError} />

      <button type="submit" disabled={!isComplete || isChecking} className={`${buttonClasses("primary")} w-full py-3`}>
        {isChecking ? "Checking…" : "Verify"}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onChangeEmail} className={authLinkClasses}>
          Change email
        </button>
        <button type="button" onClick={onResend} disabled={isResending} className={`${authLinkClasses} disabled:opacity-60`}>
          {isResending ? "Sending…" : "Send a new code"}
        </button>
      </div>
    </form>
  );
}

// Step 4 -------------------------------------------------------------------------------------------

type ReviewStepProps = {
  headingRef: HeadingRef;
  accountType: AccountType;
  role: SignUpRole;
  details: SignUpDetails;
  isCreating: boolean;
  createError: string | null;
  onEdit: () => void;
  onCreate: () => void;
};

export function ReviewStep({ headingRef, accountType, role, details, isCreating, createError, onEdit, onCreate }: ReviewStepProps) {
  const [hasAgreed, setHasAgreed] = useState(false);
  const option = accountTypeOption(accountType);
  const phone = normalisePhone(details.phone);
  const language = languageOptions.find((candidate) => candidate.languageCode === details.languageCode)?.label;

  const rows: [string, string][] = [
    ["Account type", option.label],
    ["Role", roleLabel(role)],
    ["Full name", details.fullName.trim()],
    ["Email", `${details.email.trim()} (verified)`],
    ["Mobile", phone ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : details.phone],
    ...(accountType === "ghmc" ? [["Employee ID", details.employeeId.trim()] as [string, string]] : []),
    ...(accountType === "partner" ? [["Organisation", details.organisation.trim()] as [string, string]] : []),
    ["Area or ward", details.area.trim() || "Not given"],
    ["Language", language ?? details.languageCode],
  ];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasAgreed) onCreate();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <StepHeading headingRef={headingRef} title="Check and create">
        Make sure everything is right before we create your account.
      </StepHeading>

      <dl className="surface-molten divide-y divide-molten-400/20 px-4 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4 py-2.5">
            <dt className="text-ink-muted">{term}</dt>
            <dd className="text-right font-medium break-all text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {option.needsApproval && (
        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <ShieldIcon className="mt-0.5 size-4 shrink-0 text-molten-300" />A GHMC admin will check your details. You can
          sign in once they approve the account.
        </p>
      )}

      <label className="flex items-start gap-2 text-sm text-ink-muted">
        <input
          type="checkbox"
          checked={hasAgreed}
          onChange={(event) => setHasAgreed(event.target.checked)}
          className="mt-0.5 size-4 accent-molten-400"
        />
        <span>
          I agree to the{" "}
          <Link to="/about" className="underline hover:text-molten-300">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link to="/about" className="underline hover:text-molten-300">
            Privacy Policy
          </Link>
          .
        </span>
      </label>

      <ErrorBanner message={createError} />

      <StepActions onBack={onEdit} backLabel="Edit details">
        <button type="submit" disabled={!hasAgreed || isCreating} className={`${buttonClasses("primary")} flex-1 py-3`}>
          {isCreating ? "Creating account…" : "Create account"}
        </button>
      </StepActions>
    </form>
  );
}

// Done ---------------------------------------------------------------------------------------------

export function DoneStep({ headingRef, account, fullName }: { headingRef: HeadingRef; account: CreatedAccount; fullName: string }) {
  const isActive = account.status === "active";
  const firstName = fullName.split(/\s+/)[0];

  return (
    <div className="flex flex-col items-center gap-5 text-center" role="status">
      <span className="flex size-16 items-center justify-center rounded-full bg-linear-to-br from-molten-600 to-molten-300 text-molten-950 shadow-glow-strong">
        {isActive ? <CheckIcon className="size-8" /> : <ShieldIcon className="size-8" />}
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="text-molten font-display text-3xl font-bold tracking-tight focus:outline-none">
        {isActive ? `Welcome, ${firstName}` : "Request sent"}
      </h2>
      <p className="text-ink-muted">
        {isActive
          ? "Your resident account is ready. Sign in to report debris and follow the cleanup."
          : `Your ${roleLabel(account.role).toLowerCase()} account is waiting for a GHMC admin to approve it. We'll email ${maskEmail(account.email)} when it's ready.`}
      </p>
      <Link to={isActive ? "/login" : "/"} className={`${buttonClasses("primary")} w-full py-3`}>
        {isActive ? "Go to sign in" : "Back to home"}
      </Link>
    </div>
  );
}
