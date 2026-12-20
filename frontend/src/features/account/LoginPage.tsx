import { useId, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { buttonClasses } from "../../components/Button";
import { loginErrorMessage } from "./api";
import { AuthField, authLinkClasses } from "./AuthField";
import { GoogleIcon, LockIcon, UserIcon } from "./login-icons";
import { LoginBrandPanel } from "./LoginBrandPanel";
import { safeNextPath } from "./RequireSignIn";
import { useLogin } from "./use-session";

const SIGN_UP_PATH = "/signup";
export const RESET_PASSWORD_PATH = "/reset-password";

/** Sign-in page for residents, GHMC staff and partners: brand panel on the left, form on the right. */
export function LoginPage() {
  return (
    <div className="grid min-h-screen bg-molten-950 font-sans lg:grid-cols-2">
      <LoginBrandPanel />
      <main className="flex flex-col bg-[radial-gradient(50rem_30rem_at_100%_0%,rgb(177_48_6_/_0.35),transparent_60%)] px-6 py-8 text-ink sm:px-10 lg:px-14 lg:py-12">
        <p className="self-end text-sm text-ink-muted">
          New here?{" "}
          <Link to={SIGN_UP_PATH} className={authLinkClasses}>
            Create account
          </Link>
        </p>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <LoginForm />
        </div>
      </main>
    </div>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const loginMutation = useLogin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const ssoNoteId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loginMutation.mutate({ username: username.trim(), password }, { onSuccess: () => navigate(safeNextPath(searchParams.get("next")), { replace: true }) });
  }

  return (
    <div>
      <h2 className="text-molten font-display text-3xl font-bold tracking-tight">Welcome back</h2>
      <p className="mt-2 text-ink-muted">Sign in to your account to continue</p>
      <p className="mt-3 rounded-[10px] border border-dashed border-molten-300/60 bg-molten-900/40 px-3 py-2 text-sm text-ink-muted">
        <span className="font-semibold text-molten-300">Demo sign-in:</span> username <span className="font-mono text-ink">admin</span>, password{" "}
        <span className="font-mono text-ink">admin</span>.
      </p>
      {searchParams.get("passwordChanged") && (
        <p role="status" className="mt-4 rounded-[10px] border border-molten-300/50 bg-molten-900/60 px-3 py-2 text-sm text-ink">
          Password changed. Sign in with your new password.
        </p>
      )}

      <div className="mt-8">
        <GoogleButton describedBy={ssoNoteId} />
      </div>
      <p id={ssoNoteId} className="mt-2 text-xs text-ink-muted">
        Google sign-in is coming soon. Use your email for now.
      </p>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-muted">
        <span className="h-px flex-1 bg-molten-400/25" />
        or continue with email
        <span className="h-px flex-1 bg-molten-400/25" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <AuthField
          label="Username"
          icon={<UserIcon />}
          type="text"
          autoComplete="username"
          placeholder="admin"
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <AuthField
          label="Password"
          icon={<LockIcon />}
          type={isPasswordVisible ? "text" : "password"}
          autoComplete="current-password"
          placeholder="••••••••"
          required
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

        <div className="flex items-center justify-between gap-4 text-sm">
          <label className="flex items-center gap-2 text-ink-muted">
            <input type="checkbox" name="remember" className="size-4 rounded accent-molten-400" />
            Remember me
          </label>
          <Link to={RESET_PASSWORD_PATH} className={authLinkClasses}>
            Forgot password?
          </Link>
        </div>

        {loginMutation.isError && (
          <p role="alert" className="rounded-[10px] border border-danger/40 bg-molten-900/60 px-3 py-2 text-sm text-danger">
            {loginErrorMessage()}
          </p>
        )}

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className={`${buttonClasses("primary")} w-full py-3`}
        >
          {loginMutation.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-muted">
        Don't have an account?{" "}
        <Link to={SIGN_UP_PATH} className={authLinkClasses}>
          Sign up
        </Link>
      </p>
      <p className="mt-3 text-center text-xs text-ink-muted">
        By signing in, you agree to our{" "}
        <Link to="/about" className="underline hover:text-molten-300">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link to="/about" className="underline hover:text-molten-300">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

/** Not wired yet: the backend only offers email and password sign-in (AGENTS.md section 3). */
function GoogleButton({ describedBy }: { describedBy: string }) {
  return (
    <button
      type="button"
      disabled
      aria-describedby={describedBy}
      className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-molten-400/40 bg-molten-950/80 px-4 py-2.5 text-sm font-medium text-ink disabled:cursor-not-allowed disabled:opacity-70"
    >
      <GoogleIcon />
      Continue with Google
    </button>
  );
}
