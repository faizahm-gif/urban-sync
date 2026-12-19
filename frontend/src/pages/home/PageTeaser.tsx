import { Link } from "react-router";
import { buttonClasses } from "../../components/Button";

type PageTeaserProps = {
  /** In-page anchor id for the section. */
  id: string;
  title: string;
  body: string;
  /** Route of the full page the button opens. */
  to: string;
  buttonLabel: string;
};

/** A short section on the home page that introduces one feature and links to its full page. */
export function PageTeaser({ id, title, body, to, buttonLabel }: PageTeaserProps) {
  const titleId = `${id}-title`;
  return (
    <section aria-labelledby={titleId} id={id} className="mx-auto flex max-w-3xl scroll-mt-24 flex-col items-center gap-4 px-4 py-20 text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">Waste &amp; recovery</p>
      <h2 id={titleId} className="text-molten text-3xl font-extrabold tracking-tight">
        {title}
      </h2>
      <p className="text-ink-muted">{body}</p>
      <Link to={to} className={buttonClasses("ghost")}>
        {buttonLabel}
      </Link>
    </section>
  );
}
