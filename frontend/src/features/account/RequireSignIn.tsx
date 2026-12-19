import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useSession } from "./use-session";

export const LOGIN_PATH = "/login";

/** The sign-in URL that returns to `path` afterwards. */
export const loginPathFor = (path: string) => `${LOGIN_PATH}?${new URLSearchParams({ next: path })}`;

/**
 * Where to go after sign-in: `next` when it is a path on this site, else the dashboard.
 * "//evil.example" and "https://..." would leave the site, so they are ignored.
 */
export function safeNextPath(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}

/**
 * Shows its page only to a signed-in user, and sends anyone else to sign in first.
 * Convenience only: the backend refuses every report route without a session (supabase.md section 6).
 */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const session = useSession();
  const location = useLocation();
  if (session.isPending) {
    return (
      <p role="status" className="px-4 py-24 text-center text-ink-muted">
        Checking your sign-in…
      </p>
    );
  }
  if (!session.data) return <Navigate to={loginPathFor(`${location.pathname}${location.search}`)} replace />;
  return children;
}
