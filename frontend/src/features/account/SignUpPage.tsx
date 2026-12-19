import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { authLinkClasses } from "./AuthField";
import { LoginBrandPanel } from "./LoginBrandPanel";
import { createAccount, requestVerificationCode, signUpErrorMessage, verifyCode, type CreatedAccount } from "./signup-api";
import { accountTypeOption, emptyDetails, type AccountType, type SignUpDetails, type SignUpRole } from "./signup-rules";
import { AccountTypeStep, DetailsStep, DoneStep, ReviewStep, VerifyStep } from "./SignUpSteps";

type Step = "accountType" | "details" | "verify" | "review" | "done";

const progressSteps: { step: Step; label: string }[] = [
  { step: "accountType", label: "Account type" },
  { step: "details", label: "Your details" },
  { step: "verify", label: "Verify email" },
  { step: "review", label: "Review" },
];

/** Create-account page: the sign-in layout with a four-step form in place of the sign-in form. */
export function SignUpPage() {
  return (
    <div className="grid min-h-screen bg-molten-950 font-sans lg:grid-cols-2">
      <LoginBrandPanel />
      <main className="flex flex-col bg-[radial-gradient(50rem_30rem_at_100%_0%,rgb(177_48_6_/_0.35),transparent_60%)] px-6 py-8 text-ink sm:px-10 lg:px-14 lg:py-12">
        <p className="self-end text-sm text-ink-muted">
          Already have an account?{" "}
          <Link to="/login" className={authLinkClasses}>
            Sign in
          </Link>
        </p>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <SignUpWizard />
        </div>
      </main>
    </div>
  );
}

function SignUpWizard() {
  const [step, setStep] = useState<Step>("accountType");
  const [accountType, setAccountType] = useState<AccountType>("civilian");
  const [role, setRole] = useState<SignUpRole>("resident");
  const [details, setDetails] = useState<SignUpDetails>(emptyDetails);
  const [createdAccount, setCreatedAccount] = useState<CreatedAccount | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  const sendCode = useMutation({ mutationFn: requestVerificationCode });
  const checkCode = useMutation({ mutationFn: (code: string) => verifyCode(details.email, code) });
  const create = useMutation({ mutationFn: createAccount, onSuccess: setCreatedAccount });

  // Move focus to the new step's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  function chooseAccountType(next: AccountType) {
    setAccountType(next);
    setRole(accountTypeOption(next).roles[0].role);
  }

  return (
    <div>
      {step !== "done" && <Progress current={step} />}

      {step === "accountType" && (
        <AccountTypeStep
          headingRef={headingRef}
          accountType={accountType}
          role={role}
          onAccountTypeChange={chooseAccountType}
          onRoleChange={setRole}
          onContinue={() => setStep("details")}
        />
      )}

      {step === "details" && (
        <DetailsStep
          headingRef={headingRef}
          accountType={accountType}
          details={details}
          onChange={setDetails}
          isSending={sendCode.isPending}
          sendError={sendCode.isError ? signUpErrorMessage(sendCode.error) : null}
          onBack={() => setStep("accountType")}
          onContinue={() => {
            checkCode.reset();
            sendCode.mutate(details.email.trim(), { onSuccess: () => setStep("verify") });
          }}
        />
      )}

      {step === "verify" && sendCode.data && (
        <VerifyStep
          headingRef={headingRef}
          email={details.email}
          demoCode={sendCode.data.demoCode}
          isChecking={checkCode.isPending}
          checkError={checkCode.isError ? signUpErrorMessage(checkCode.error) : null}
          isResending={sendCode.isPending}
          onResend={() => {
            checkCode.reset();
            sendCode.mutate(details.email.trim());
          }}
          onChangeEmail={() => setStep("details")}
          onVerify={(code) => checkCode.mutate(code, { onSuccess: () => setStep("review") })}
        />
      )}

      {step === "review" && (
        <ReviewStep
          headingRef={headingRef}
          accountType={accountType}
          role={role}
          details={details}
          isCreating={create.isPending}
          createError={create.isError ? signUpErrorMessage(create.error) : null}
          onEdit={() => setStep("details")}
          onCreate={() => create.mutate({ accountType, role, details }, { onSuccess: () => setStep("done") })}
        />
      )}

      {step === "done" && createdAccount && (
        <DoneStep headingRef={headingRef} account={createdAccount} fullName={details.fullName.trim()} />
      )}
    </div>
  );
}

function Progress({ current }: { current: Step }) {
  const currentIndex = progressSteps.findIndex((item) => item.step === current);

  return (
    <nav aria-label="Sign-up progress" className="mb-8">
      <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">
        Step {currentIndex + 1} of {progressSteps.length}
      </p>
      <ol className="mt-3 grid grid-cols-4 gap-2">
        {progressSteps.map((item, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming";
          return (
            <li key={item.step} aria-current={state === "current" ? "step" : undefined} className="flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                className={`h-1 rounded-full ${
                  state === "upcoming" ? "bg-molten-400/20" : "bg-linear-to-r from-molten-600 to-molten-300"
                }`}
              />
              <span className={`text-[11px] ${state === "current" ? "font-semibold text-ink" : "text-ink-muted/80"}`}>
                {item.label}
                {state === "done" && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
