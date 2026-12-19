import { Link } from "react-router";
import { Button, buttonClasses } from "../../components/Button";
import { useLogout, useSession } from "./use-session";

/** Top-right account control: "Sign in" for visitors, the user's email and "Sign out" once signed in. */
export function AccountButton() {
  const { data: user } = useSession();
  const logoutMutation = useLogout();

  if (!user) {
    return (
      <Link to="/login" className={buttonClasses("primary")}>
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden max-w-40 truncate text-sm text-ink-muted lg:inline">{user.email}</span>
      <Button variant="ghost" onClick={() => logoutMutation.mutate()} disabled={logoutMutation.isPending}>
        {logoutMutation.isPending ? "Signing out…" : "Sign out"}
      </Button>
    </div>
  );
}
