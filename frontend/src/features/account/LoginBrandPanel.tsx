import { Link } from "react-router";
import { StarIcon } from "./login-icons";

const audiences = ["Residents", "GHMC staff", "Contractors", "Recyclers"];

/** Left half of the sign-in page: wordmark, value proposition, a short quote and who the platform is for. */
export function LoginBrandPanel() {
  return (
    <section
      aria-label="About Urban Sync"
      className="relative isolate flex flex-col justify-between gap-10 overflow-hidden bg-linear-160 from-molten-950 via-molten-900 to-molten-700 px-6 py-8 text-ink sm:px-10 lg:min-h-screen lg:px-14 lg:py-12"
    >
      {/* Molten glow rising from the lower edge, like light catching a dune crest. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_45%_at_80%_105%,var(--color-molten-300)_0%,var(--color-molten-400)_18%,var(--color-molten-600)_38%,transparent_70%)] opacity-80"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(var(--color-molten-600)_1.5px,transparent_1.5px)] bg-size-[22px_22px] opacity-20"
      />

      <Link
        to="/"
        className="text-molten font-display w-fit text-xl font-extrabold tracking-tight"
      >
        Urban Sync
      </Link>

      <div className="flex max-w-xl flex-col gap-8">
        <div>
          <h1 className="font-display text-4xl text-ink drop-shadow-[0_0_24px_rgb(246_155_9_/_0.35)] leading-[1.05] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Clear the dust. Recover the waste,{" "}
            <span className="text-molten underline decoration-molten-400 decoration-[6px] underline-offset-8">faster.</span>
          </h1>
          <p className="mt-5 text-base text-ink-muted sm:text-lg">
            One place for residents, GHMC staff and recyclers to report debris, track the cleanup and send material to
            the right recovery centre.
          </p>
        </div>

        <figure className="surface-molten p-5">
          <div className="flex gap-1 text-molten-300" role="img" aria-label="Rated 5 out of 5">
            {Array.from({ length: 5 }, (_, index) => (
              <StarIcon key={index} />
            ))}
          </div>
          <blockquote className="mt-3 text-ink">
            "We used to chase debris complaints across three spreadsheets. Now a photo becomes a task in minutes."
          </blockquote>
          <figcaption className="mt-4 flex items-center gap-3">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-linear-to-br from-molten-600 to-molten-300 text-sm font-semibold text-molten-950">
              S
            </span>
            <span className="text-sm">
              <span className="block font-semibold">Sample site manager</span>
              <span className="block text-ink-muted">Placeholder quote for the demo</span>
            </span>
          </figcaption>
        </figure>
      </div>

      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">Built for</p>
        <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 border-t border-molten-400/30 pt-4">
          {audiences.map((audience) => (
            <li key={audience} className="font-display text-sm font-bold tracking-wider text-ink/70 uppercase">
              {audience}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
