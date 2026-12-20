import { Link } from "react-router";
import { buttonClasses } from "../../components/Button";
import { ChatDock } from "../../features/chat/ChatDock";
import { AddressCard } from "./AddressCard";
import { MapPreview } from "./MapPreview";
import { OceanBackground } from "./OceanBackground";
import { PageTeaser } from "./PageTeaser";
import { ScrollCue } from "./ScrollCue";

/** Landing page: headline on the left and the address card on the right, over the animated ocean, with the Ask Sync button in the bottom-right corner. */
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
          <div className="mt-10 flex flex-wrap justify-center gap-3 lg:mt-24 lg:justify-start">
            <Link to="/report" className={buttonClasses("primary")}>
              Report waste
            </Link>
          </div>
        </div>

        {/* Empty centre column: the animated ocean shows through here. */}
        <div aria-hidden="true" className="hidden lg:block" />

        <div className="flex flex-col gap-4">
          <MapPreview />
          <AddressCard />
        </div>
      </section>
      <PageTeaser
        id="vision-model"
        title="Vision model"
        body="How the AI suggests a waste category from a photo, checked by a person. Upload a photo of construction waste and see what the detector finds."
        to="/vision-model"
        buttonLabel="Open the Vision model"
      />
      <PageTeaser
        id="3d-visualisation"
        title="3D visualisation"
        body="A 3D view of the study area with reports and dust-control equipment. See where waste is reported and which equipment is running."
        to="/twin"
        buttonLabel="Open the 3D visualisation"
      />
      <ScrollCue />
      <ChatDock />
    </>
  );
}
