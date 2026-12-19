import { Link, useSearchParams } from "react-router";
import type { NavLink } from "../app/navigation";
import { buttonClasses } from "../components/Button";

/** Placeholder page for a section that is not built yet. Shows the address chosen on the home page, if any. */
export function SectionPage({ section }: { section: NavLink }) {
  const [searchParams] = useSearchParams();
  const address = searchParams.get("address");

  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center">
      <h1 className="text-molten text-4xl font-bold">{section.label}</h1>
      <p className="text-lg text-ink-muted">{section.description}</p>
      {address && (
        <p className="surface-molten px-5 py-3">
          Area: <strong className="text-molten-300">{address}</strong>
        </p>
      )}
      <p className="text-sm text-ink-muted">This section is coming soon.</p>
      <Link to="/" className={buttonClasses("ghost")}>
        Back to home
      </Link>
    </section>
  );
}
