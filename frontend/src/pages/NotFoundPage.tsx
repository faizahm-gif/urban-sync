import { Link } from "react-router";
import { buttonClasses } from "../components/Button";

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-24 text-center">
      <h1 className="text-molten text-4xl font-bold">Page not found</h1>
      <p className="text-ink-muted">The page you asked for doesn't exist.</p>
      <Link to="/" className={buttonClasses("primary")}>
        Back to home
      </Link>
    </section>
  );
}
