import { Link } from "react-router";
import { buttonClasses } from "../../components/Button";

const problems = [
  {
    problem: "Debris and dust go unreported or untracked",
    answer: "Anyone can report with a photo and a location, and every report follows a status trail with an audit log.",
  },
  {
    problem: "Useful material and e-waste get dumped or mixed",
    answer: "AI suggests a waste category, a person verifies it, and the material is matched to a suitable recycler.",
  },
  {
    problem: "Dust-control equipment isn't used where it's needed",
    answer: "Risk bands flag dusty hotspots, and coordinators switch sprinklers and misting cannons on where they help most.",
  },
  {
    problem: "No shared view across the people involved",
    answer: "One dashboard, a heatmap and a 3D view of the area, with each person seeing what their role needs.",
  },
];

const flowSteps = [
  "A resident or GHMC staff member reports debris with a photo",
  "AI suggests what the waste is",
  "A person checks and confirms the category",
  "The report appears on the map and the 3D view",
  "The material is matched to a recovery facility",
  "A cleanup task is assigned and its completion recorded",
  "Analytics update so everyone sees the impact",
];

const audiences = [
  { name: "Residents", detail: "Report debris and dust near home, and follow what happens next." },
  { name: "GHMC staff", detail: "Coordinators, site managers, field operators and analysts triage, assign and verify." },
  { name: "Contractors", detail: "Log construction waste from their sites and hand it over for recovery." },
  { name: "Recyclers", detail: "Receive matched material that suits their facility and capacity." },
];

const principles = [
  "AI only suggests. A person confirms every classification, match and equipment switch-on.",
  "No real sensors are connected yet. Air-quality readings come from a simulated feed and are always labelled so.",
  "Missing data shows as \"insufficient data\", never as zero.",
  "Permissions are checked on the server, and sensitive changes are logged.",
];

/** About page: the problem Urban Sync tackles, how it works and who it serves. */
export function AboutPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-16">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-ink-muted uppercase">About us</p>
        <h1 className="text-molten mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">
          Cutting Hyderabad's dust through better waste recovery
        </h1>
        <p className="mt-5 text-lg text-ink-muted">
          Construction and demolition waste, loose debris and careless material handling add to urban dust, block public
          spaces and waste useful material. Urban Sync connects the people who spot the problem with the people who can
          clear it, and sends what's recoverable to the right recycling centre.
        </p>
      </header>

      <section aria-labelledby="about-problems">
        <h2 id="about-problems" className="text-2xl font-bold text-molten-300">
          What we're solving
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {problems.map((item) => (
            <li key={item.problem} className="surface-molten p-5">
              <h3 className="font-semibold text-ink">{item.problem}</h3>
              <p className="mt-2 text-sm text-ink-muted">{item.answer}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about-flow">
        <h2 id="about-flow" className="text-2xl font-bold text-molten-300">
          How a report becomes recovered material
        </h2>
        <ol className="mt-6 grid gap-3">
          {flowSteps.map((step, index) => (
            <li key={step} className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-molten-600 to-molten-300 text-sm font-bold text-molten-950 shadow-glow"
              >
                {index + 1}
              </span>
              <span className="text-ink">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="about-audiences">
        <h2 id="about-audiences" className="text-2xl font-bold text-molten-300">
          Who it's for
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {audiences.map((audience) => (
            <li key={audience.name} className="surface-molten p-5">
              <h3 className="font-semibold text-molten-300">{audience.name}</h3>
              <p className="mt-2 text-sm text-ink-muted">{audience.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about-principles">
        <h2 id="about-principles" className="text-2xl font-bold text-molten-300">
          How we work
        </h2>
        <ul className="mt-6 flex flex-col gap-3">
          {principles.map((principle) => (
            <li key={principle} className="flex gap-3 text-ink-muted">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-molten-400" />
              {principle}
            </li>
          ))}
        </ul>
      </section>

      <div className="surface-molten flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-ink">Seen debris or dust in your area?</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/report" className={buttonClasses("primary")}>
            Report it
          </Link>
          <Link to="/contact" className={buttonClasses("ghost")}>
            Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}
