/** A WAQI monitoring station the platform reads. `name` is used only when WAQI can't be reached. */
export type StationConfig = { waqiId: string; name: string };

/** Hyderabad monitoring stations on WAQI (https://aqicn.org), by WAQI station id. */
export const HYDERABAD_STATIONS: StationConfig[] = [
  { waqiId: "14135", name: "New Malakpet" },
  { waqiId: "14126", name: "IITH Kandi" },
  { waqiId: "8182", name: "Sanathnagar" },
  { waqiId: "8677", name: "Zoo Park, Bahadurpura" },
  { waqiId: "7022", name: "Hyderabad US Consulate" },
  { waqiId: "11284", name: "Central University" },
];
