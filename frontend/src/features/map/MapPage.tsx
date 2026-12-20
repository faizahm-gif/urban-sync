import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { config } from "../../lib/config";
import { ReportDetails } from "../incident/ReportDetails";
import { useWasteReports } from "../incident/WasteReportsContext";
import { WasteReportsPanel } from "../incident/WasteReportsPanel";
import type { WasteReport } from "../incident/waste-report";
import { AirQualityPanel } from "./AirQualityPanel";
import { aqiBand, estimateDustExposure, fetchAirQuality, isCurrentReading, nearestStation, type StationReading } from "./air-quality";
import { describeReply, type NearbyAirState, type ResultsState, type SearchState } from "./assistant-reply";
import { interpretPrompt, type PromptIntent } from "./interpret-prompt";
import { osmLayers, type OsmLayerId } from "./layers";
import { MapSidebar, type PlacesStatus } from "./MapSidebar";
import { DEFAULT_ZOOM, HYDERABAD_CENTER, MapView, reportMarkerId, stationMarkerId, type FlyTarget, type MapViewState, type SearchedPlace } from "./MapView";
import { PlaceDetails } from "./PlaceDetails";
import { fetchPlaces, geocodePlace, type Bounds, type Place } from "./places";
import type { PlaceSuggestion } from "./place-suggestions";
import { PromptBar } from "./PromptBar";
import { StationDetails } from "./StationDetails";

/** Below this zoom one request would cover too much of the city, so places wait until the visitor zooms in. */
const MIN_PLACES_ZOOM = 11;
/** The server refreshes WAQI about every 12 minutes; the page asks it every 10. */
const AIR_QUALITY_REFRESH_MS = 10 * 60_000;

/** The area the map opens on, also used for the list when the map itself can't draw. */
const DEFAULT_VIEW: MapViewState = {
  bounds: [HYDERABAD_CENTER[0] - 0.07, HYDERABAD_CENTER[1] - 0.05, HYDERABAD_CENTER[0] + 0.07, HYDERABAD_CENTER[1] + 0.05],
  zoom: DEFAULT_ZOOM,
};

/** Rounds bounds outward to about 100 m, so small pans reuse the places already loaded. */
const roundBounds = ([west, south, east, north]: Bounds): Bounds => [
  Math.floor(west * 1000) / 1000,
  Math.floor(south * 1000) / 1000,
  Math.ceil(east * 1000) / 1000,
  Math.ceil(north * 1000) / 1000,
];

const isWideScreen = () => window.matchMedia?.("(min-width: 1024px)").matches ?? true;

/** Interactive map: OpenStreetMap layers for the area in view, a request bar that drives them, and place details. */
export function MapPage() {
  const [searchParams] = useSearchParams();
  // An address typed on the home page arrives as ?address=… and runs as the first request.
  const initialAddress = searchParams.get("address")?.trim() ?? "";
  const [intent, setIntent] = useState<PromptIntent | null>(() => (initialAddress ? interpretPrompt(initialAddress) : null));
  const [search, setSearch] = useState<{ query: string; key: number } | null>(() =>
    intent?.place ? { query: intent.place, key: 0 } : null,
  );

  const [activeIds, setActiveIds] = useState<OsmLayerId[]>(() => intent?.layerIds ?? []);
  const [view, setView] = useState<MapViewState>(DEFAULT_VIEW);
  const { reports } = useWasteReports();
  // A report opened from the Report page arrives as ?report=…: show it selected and centred.
  // The report list loads from the server, so the linked report may arrive after the first render.
  const linkedReportId = searchParams.get("report");
  const linkedReport = reports.find((report) => report.reportId === linkedReportId) ?? null;
  const [appliedLinkId, setAppliedLinkId] = useState<string | null>(null);
  const [showReports, setShowReports] = useState(true);
  const [flyTarget, setFlyTarget] = useState<FlyTarget | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Applies the link once, when its report first appears (React's pattern for adjusting state to a changed prop).
  if (linkedReport && linkedReport.reportId !== appliedLinkId) {
    setAppliedLinkId(linkedReport.reportId);
    setSelectedId(reportMarkerId(linkedReport.reportId));
    if (linkedReport.location) setFlyTarget({ key: 0, center: linkedReport.location.coordinates });
  }
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [isSidebarOpen, setIsSidebarOpen] = useState(isWideScreen);
  const [isMapUnavailable, setIsMapUnavailable] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showStations, setShowStations] = useState(() => Boolean(intent?.place)); // A searched area shows its air quality.
  const [isRefreshingAir, setIsRefreshingAir] = useState(false);
  const queryClient = useQueryClient();

  // Live AQI from the backend (which holds the WAQI token and caches). Loaded once, then every 10 minutes.
  const airQuery = useQuery({
    queryKey: ["air-quality"],
    queryFn: () => fetchAirQuality(),
    staleTime: AIR_QUALITY_REFRESH_MS,
    refetchInterval: AIR_QUALITY_REFRESH_MS,
    retry: 1,
  });
  // Only current readings go on the map; outdated ones are listed in the panel as such.
  const okStations = useMemo<StationReading[]>(
    () =>
      (airQuery.data?.stations ?? []).filter(
        (station): station is StationReading => station.status === "ok" && isCurrentReading(station),
      ),
    [airQuery.data],
  );
  const heatmapStations = showHeatmap ? okStations : null;
  const heatmapCount = okStations.filter((station) => station.aqi !== null).length;
  const visibleStations = showStations ? okStations : [];
  const selectedStation = okStations.find((station) => stationMarkerId(station.stationId) === selectedId) ?? null;
  const visibleReports = showReports ? reports : [];
  const selectedReport = visibleReports.find((report) => reportMarkerId(report.reportId) === selectedId) ?? null;

  const geocodeQuery = useQuery({
    queryKey: ["geocode", search?.query],
    queryFn: ({ signal }) => geocodePlace(search!.query, signal),
    enabled: Boolean(search),
    staleTime: Infinity,
    retry: 1,
  });
  const found = search ? geocodeQuery.data : undefined;

  const searchedPlace = useMemo<SearchedPlace | null>(
    () => (found && search ? { key: search.key, name: found.name, location: found.location, bounds: found.bounds } : null),
    [found, search],
  );

  // Without a drawn map, a found place still moves the list to its area.
  const effectiveView = isMapUnavailable && found ? { bounds: found.bounds, zoom: MIN_PLACES_ZOOM } : view;
  const bounds = roundBounds(effectiveView.bounds);
  const canLoadPlaces = activeIds.length > 0 && effectiveView.zoom >= MIN_PLACES_ZOOM;
  const placesQuery = useQuery({
    queryKey: ["map-places", activeIds, bounds],
    queryFn: ({ signal }) => fetchPlaces(activeIds, bounds, signal),
    enabled: canLoadPlaces,
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
    retry: 1,
  });

  const places: Place[] = canLoadPlaces ? (placesQuery.data ?? []) : [];
  const selectedPlace = places.find((place) => place.id === selectedId) ?? null;

  const placesStatus: PlacesStatus = (() => {
    if (activeIds.length === 0) return { kind: "idle" };
    if (effectiveView.zoom < MIN_PLACES_ZOOM) return { kind: "zoomIn" };
    if (placesQuery.isError) {
      return { kind: "error", message: placesQuery.error.message, onRetry: () => void placesQuery.refetch() };
    }
    if (placesQuery.isPending || placesQuery.isPlaceholderData) return { kind: "loading" };
    return { kind: "ready", places };
  })();

  const reply = intent ? describeReply(intent, searchState(), resultsState(), nearbyAirState()) : null;

  function nearbyAirState(): NearbyAirState {
    if (!found) return { status: "none" };
    if (airQuery.isPending) return { status: "loading" };
    const nearest = nearestStation(okStations, found.location);
    const band = nearest && aqiBand(nearest.station.aqi);
    if (!nearest || !band || nearest.station.aqi === null) return { status: "unavailable" };
    return { status: "found", stationName: nearest.station.name, aqi: nearest.station.aqi, bandLabel: band.label, distanceKm: nearest.distanceKm };
  }

  async function refreshAirQuality() {
    setIsRefreshingAir(true);
    try {
      queryClient.setQueryData(["air-quality"], await fetchAirQuality({ refresh: true }));
    } catch {
      await airQuery.refetch(); // Shows the error in the panel, keeping the last readings.
    } finally {
      setIsRefreshingAir(false);
    }
  }

  function searchState(): SearchState {
    if (!search) return { status: "none" };
    if (geocodeQuery.isPending) return { status: "pending", query: search.query };
    if (geocodeQuery.isError) return { status: "error", message: geocodeQuery.error.message };
    return geocodeQuery.data ? { status: "found", name: geocodeQuery.data.name } : { status: "notFound", query: search.query };
  }

  function resultsState(): ResultsState {
    if (placesStatus.kind === "ready") return { status: "ready", places: placesStatus.places };
    if (placesStatus.kind === "zoomIn") return { status: "zoomIn" };
    if (placesStatus.kind === "error") return { status: "error" };
    return { status: "loading" };
  }

  function runPrompt(prompt: string) {
    const nextIntent = interpretPrompt(prompt);
    setIntent(nextIntent);
    setSelectedId(null);
    if (nextIntent.layerIds.length > 0) setActiveIds(nextIntent.layerIds);
    setSearch(nextIntent.place ? { query: nextIntent.place, key: Date.now() } : null);
    // A searched area shows its air quality too.
    if (nextIntent.place) setShowStations(true);
  }

  function pickPlace(prompt: string, place: PlaceSuggestion) {
    // The picked suggestion already has a position, so the search doesn't need to geocode it again.
    const placeQuery = interpretPrompt(prompt).place;
    if (placeQuery) queryClient.setQueryData(["geocode", placeQuery], { name: place.name, location: place.location, bounds: place.bounds });
    runPrompt(prompt);
  }

  function selectStation(stationId: string) {
    const station = okStations.find((candidate) => candidate.stationId === stationId);
    if (!station) return;
    setShowStations(true);
    setSelectedId(stationMarkerId(stationId));
    setFlyTarget({ key: Date.now(), center: station.location.coordinates });
    if (!isWideScreen()) setIsSidebarOpen(false);
  }

  function selectReport(report: WasteReport) {
    setSelectedId(reportMarkerId(report.reportId));
    if (report.location) setFlyTarget({ key: Date.now(), center: report.location.coordinates });
    if (!isWideScreen()) setIsSidebarOpen(false);
  }

  function toggleLayer(id: OsmLayerId) {
    setActiveIds((current) =>
      osmLayers.map((layer) => layer.id).filter((layerId) => (layerId === id ? !current.includes(id) : current.includes(layerId))),
    );
  }

  function selectPlace(place: Place) {
    setSelectedId(place.id);
    setFlyTarget({ key: Date.now(), center: place.location });
    if (!isWideScreen()) setIsSidebarOpen(false);
  }

  return (
    <section aria-labelledby="map-title" className="mx-auto max-w-7xl px-4 py-8 lg:py-10">
      <h1 id="map-title" className="text-molten font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
        Interactive map of Hyderabad
      </h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Ask for hospitals, schools, parks, transport or construction sites in any part of the city. Every place comes from
        OpenStreetMap.
      </p>

      <div className="relative mt-6 flex h-[min(78vh,52rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-molten-400/40 bg-molten-950 shadow-glow-strong">
        {isSidebarOpen && (
          <MapSidebar
            activeIds={activeIds}
            onToggleLayer={toggleLayer}
            status={placesStatus}
            selectedId={selectedId}
            onSelectPlace={selectPlace}
            onClose={() => setIsSidebarOpen(false)}
            airQuality={
              <AirQualityPanel
                showHeatmap={showHeatmap}
                showStations={showStations}
                onToggleHeatmap={() => setShowHeatmap((current) => !current)}
                onToggleStations={() => setShowStations((current) => !current)}
                data={airQuery.data}
                isLoading={airQuery.isPending}
                isRefreshing={isRefreshingAir || (airQuery.isFetching && !airQuery.isPending)}
                error={airQuery.isError ? airQuery.error.message : null}
                onRefresh={() => void refreshAirQuality()}
                selectedStationId={selectedStation?.stationId ?? null}
                onSelectStation={selectStation}
              />
            }
            wasteReports={
              <WasteReportsPanel
                reports={reports}
                isVisible={showReports}
                onToggle={() => setShowReports((current) => !current)}
                selectedReportId={selectedReport?.reportId ?? null}
                onSelect={selectReport}
              />
            }
          />
        )}

        <div className="relative min-w-0 flex-1 bg-molten-950">
          {isMapUnavailable ? (
            <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
              <div className="max-w-sm">
                <h2 className="font-display text-xl font-bold text-ink">The map can't be drawn in this browser</h2>
                <p className="mt-2 text-sm text-ink-muted">
                  It needs WebGL. You can still search and browse places in the panel.
                </p>
              </div>
            </div>
          ) : (
            <MapView
              styleUrl={theme === "dark" ? config.mapStyleDarkUrl : config.mapStyleLightUrl}
              places={places}
              searchedPlace={searchedPlace}
              stations={visibleStations}
              reports={visibleReports}
              heatmapStations={heatmapStations}
              selectedId={selectedId}
              flyTarget={flyTarget}
              onSelect={setSelectedId}
              onViewChange={setView}
              onUnavailable={() => {
                setIsMapUnavailable(true);
                setIsSidebarOpen(true);
              }}
            />
          )}

          <div className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-3 sm:px-6 lg:pr-36 lg:pl-32">
            <PromptBar
              initialValue={initialAddress}
              reply={reply}
              isBusy={Boolean(search) && geocodeQuery.isFetching}
              onSubmit={runPrompt}
              onPickPlace={pickPlace}
              onDismissReply={() => setIntent(null)}
            />
          </div>

          {!isSidebarOpen && (
            <div className="absolute bottom-24 left-3 z-10 lg:top-4 lg:bottom-auto lg:left-4">
              <MapButton onClick={() => setIsSidebarOpen(true)}>Layers</MapButton>
            </div>
          )}

          {!isMapUnavailable && (
            <div className="absolute top-20 right-3 z-10 sm:right-4 lg:top-4">
              <MapButton pressed={theme === "light"} onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}>
                Light map
              </MapButton>
            </div>
          )}

          {showHeatmap && !isMapUnavailable && !selectedId && airQuery.data && (
            <p className="pointer-events-none absolute bottom-10 left-3 z-10 max-w-64 rounded-lg bg-molten-950/85 px-3 py-2 text-xs text-ink-muted backdrop-blur-md">
              {heatmapCount > 0
                ? `Heatmap estimated between ${heatmapCount} live ${heatmapCount === 1 ? "station" : "stations"}. Only the stations are measured.`
                : "No station has a current reading, so there's no heatmap to draw."}
            </p>
          )}

          {selectedReport && <ReportDetails report={selectedReport} onClose={() => setSelectedId(null)} />}
          {selectedStation && <StationDetails station={selectedStation} onClose={() => setSelectedId(null)} />}
          {selectedPlace && (
            <PlaceDetails
              place={selectedPlace}
              onClose={() => setSelectedId(null)}
              dustExposure={airQuery.data ? estimateDustExposure(okStations, selectedPlace.location) : airQuery.isPending ? undefined : null}
            />
          )}
        </div>
      </div>
    </section>
  );
}

function MapButton({ children, onClick, pressed }: { children: string; onClick: () => void; pressed?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="rounded-full border border-molten-400/40 bg-molten-950/90 px-4 py-2 text-sm font-medium text-ink shadow-glow backdrop-blur-md hover:border-molten-300 hover:text-molten-300"
    >
      {children}
    </button>
  );
}
