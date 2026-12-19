import { ChatDock } from "../../features/chat/ChatDock";
import { AddressCard } from "./AddressCard";
import { OceanBackground } from "./OceanBackground";

/** Landing page: headline on the left and the address card on the right, over the animated ocean, with the Ask Sync chat on the right edge. */
export function HomePage() {
  return (
    <>
      <OceanBackground />
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 lg:grid-cols-[1fr_minmax(0,1.6fr)_minmax(18rem,1fr)] lg:py-20">
        <div className="text-center lg:text-left">
          <h1 className="text-molten text-4xl font-extrabold leading-tight sm:text-5xl">Clear the dust. Recover the waste.</h1>
          <p className="mt-4 text-ink-muted">
            Report construction debris, let AI suggest what it is, and route it to the right recovery centre.
          </p>
        </div>

        {/* Empty centre column: the animated ocean shows through here. */}
        <div aria-hidden="true" className="hidden lg:block" />

        <AddressCard />
      </section>
      <ChatDock />
    </>
  );
}
