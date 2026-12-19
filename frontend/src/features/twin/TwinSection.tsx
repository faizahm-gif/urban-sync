import TwinPage from "./pages/TwinPage";
import "./twin.css";

/** The "3D visualisation" page: the site's heading, then the 3D twin in a framed panel. */
export function TwinSection() {
  return (
    <section aria-labelledby="twin-title" className="mx-auto max-w-7xl px-4 py-8 lg:py-10">
      <h1 id="twin-title" className="text-molten font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        3D visualisation
      </h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        A 3D view of the Jeedimetla study area with reports, facilities and dust-control equipment. Sensors, risk zones and
        equipment are simulated demo data; equipment animations never reach a real device.
      </p>
      <div className="twin-root relative mt-6 h-[min(80vh,56rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-molten-400/40 bg-[#0F1419] shadow-glow-strong">
        <TwinPage />
      </div>
    </section>
  );
}
