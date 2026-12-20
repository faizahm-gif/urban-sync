import { lazy, Suspense, useState } from "react";
import { Button } from "../../components/Button";
import { formatCoordinates, type ReportLocation } from "./waste-report";

// MapLibre is about 1 MB, so the picker map loads only when someone asks for it.
const LocationPickerMap = lazy(() => import("./LocationPickerMap"));

type LocationFieldProps = {
  value: ReportLocation | null;
  onChange: (location: ReportLocation | null) => void;
  /** The readable address for `value`: undefined while it loads, null when none was found. */
  address: string | null | undefined;
  addressError: string | null;
  error?: string;
};

/** Report location: the device's position, or a pin placed on the map. Either can be adjusted on the map. */
export function LocationField({ value, onChange, address, addressError, error }: LocationFieldProps) {
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isMapUnavailable, setIsMapUnavailable] = useState(false);

  function locateMe() {
    if (!navigator.geolocation) {
      setGpsError("This browser can't share your location. Pick the spot on the map instead.");
      return;
    }
    setIsLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        onChange({
          coordinates: [position.coords.longitude, position.coords.latitude],
          source: "deviceGps",
          accuracyMetres: Math.round(position.coords.accuracy),
        });
      },
      (failure) => {
        setIsLocating(false);
        setGpsError(
          failure.code === failure.PERMISSION_DENIED
            ? "Location permission was refused. Allow it in your browser, or pick the spot on the map."
            : "Your location couldn't be found. Try again, or pick the spot on the map.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  return (
    <fieldset aria-describedby={error ? "report-location-error" : undefined} className="flex flex-col gap-3">
      <legend className="text-sm font-medium text-ink-muted">
        Location <span className="text-molten-300">(required)</span>
      </legend>

      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={locateMe} disabled={isLocating}>
          {isLocating ? "Finding you…" : "Use my current location"}
        </Button>
        <Button variant="ghost" onClick={() => setIsMapOpen((open) => !open)} aria-expanded={isMapOpen}>
          {isMapOpen ? "Hide map" : value ? "Adjust on map" : "Select location on map"}
        </Button>
      </div>

      {gpsError && (
        <p role="alert" className="text-sm text-danger">
          {gpsError}
        </p>
      )}

      {isMapOpen &&
        (isMapUnavailable ? (
          <p className="rounded-xl border border-molten-400/40 bg-molten-900/50 px-4 py-3 text-sm text-ink-muted">
            The map can't be drawn in this browser (it needs WebGL). Use your current location instead.
          </p>
        ) : (
          <>
            <p className="text-xs text-ink-muted">Click the map to drop the pin, then drag it to fine-tune.</p>
            <Suspense fallback={<p className="h-72 text-sm text-ink-muted">Loading the map…</p>}>
              <LocationPickerMap
                value={value?.coordinates ?? null}
                onPick={(coordinates) => onChange({ coordinates, source: "manualPin", accuracyMetres: null })}
                onUnavailable={() => setIsMapUnavailable(true)}
              />
            </Suspense>
          </>
        ))}

      {value && (
        <div className="surface-molten flex flex-col gap-1 px-4 py-3 text-sm">
          <p className="text-ink">
            <span className="text-ink-muted">Coordinates: </span>
            {formatCoordinates(value.coordinates)}
            <span className="text-ink-muted">
              {" "}
              · {value.source === "deviceGps" ? `from your device${value.accuracyMetres ? `, ±${value.accuracyMetres} m` : ""}` : "placed on the map"}
            </span>
          </p>
          <p className="text-ink-muted">
            {address === undefined ? "Looking up the address…" : address ?? addressError ?? "No street address found for this spot."}
          </p>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="self-start text-xs font-semibold text-molten-300 underline hover:text-molten-400"
          >
            Clear location
          </button>
        </div>
      )}

      {error && (
        <p id="report-location-error" role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
