/**
 * Dashboard summary types and demo data.
 *
 * Names follow AGENTS.md section 6. Replace these types with the shared/ Zod schemas, and
 * `fetchDashboardSummary` with `apiRequest("/analytics/summary")`, once the backend serves them.
 */

export type IncidentStatus =
  | "submitted"
  | "triaged"
  | "underReview"
  | "assigned"
  | "actionInProgress"
  | "resolved"
  | "rejected"
  | "duplicate"
  | "closed";

export type WasteCategory =
  | "concreteRubble"
  | "brickCeramic"
  | "metal"
  | "wood"
  | "plastic"
  | "mixedCd"
  | "eWaste"
  | "unknown";

export type RiskBand = "low" | "medium" | "high" | "insufficientData";
export type EquipmentKind = "sprinkler" | "misting" | "wheelWash" | "roadCleaning" | "filtration";
export type EquipmentState = "off" | "on" | "outOfService";
export type ReportSource = "app" | "chat" | "voice";

export type IncidentSummary = {
  incidentId: string;
  area: string;
  category: WasteCategory;
  status: IncidentStatus;
  reportSource: ReportSource;
  createdAt: string;
};

export type InspectionSummary = {
  inspectionId: string;
  site: string;
  findings: number;
  outcome: "compliant" | "actionNeeded";
  createdAt: string;
};

export type HotspotSummary = {
  hotspotId: string;
  name: string;
  band: RiskBand;
  /** The factors that drove the band (AGENTS.md section 9). */
  drivers: string;
};

export type EquipmentSummary = {
  equipmentId: string;
  name: string;
  kind: EquipmentKind;
  state: EquipmentState;
  hotspot: string;
};

export type DashboardSummary = {
  /** True while the summary comes from this file rather than the backend. */
  isDemo: boolean;
  reportsThisWeek: number;
  medianTriageHours: number;
  openTasks: number;
  verifiedMatches: number;
  incidentsByStatus: Record<IncidentStatus, number>;
  /** Tonnes of material at each stage, counted separately (AGENTS.md section 18.15). */
  materialTonnesByStage: { stage: string; tonnes: number }[];
  recentIncidents: IncidentSummary[];
  recentInspections: InspectionSummary[];
  hotspots: HotspotSummary[];
  equipment: EquipmentSummary[];
};

const demoSummary: DashboardSummary = {
  isDemo: true,
  reportsThisWeek: 48,
  medianTriageHours: 3.2,
  openTasks: 14,
  verifiedMatches: 9,
  incidentsByStatus: {
    submitted: 7,
    triaged: 5,
    underReview: 4,
    assigned: 6,
    actionInProgress: 8,
    resolved: 11,
    rejected: 2,
    duplicate: 3,
    closed: 23,
  },
  materialTonnesByStage: [
    { stage: "Listed", tonnes: 62 },
    { stage: "Collected", tonnes: 48 },
    { stage: "Received", tonnes: 41 },
    { stage: "Processed", tonnes: 33 },
    { stage: "Reused or recycled", tonnes: 27 },
  ],
  recentIncidents: [
    { incidentId: "INC-1048", area: "Jeedimetla Phase II", category: "concreteRubble", status: "submitted", reportSource: "app", createdAt: "2026-12-19T08:40:00Z" },
    { incidentId: "INC-1047", area: "Shapur Nagar", category: "mixedCd", status: "underReview", reportSource: "voice", createdAt: "2026-12-19T06:15:00Z" },
    { incidentId: "INC-1045", area: "Gajularamaram", category: "brickCeramic", status: "assigned", reportSource: "app", createdAt: "2026-12-18T13:05:00Z" },
    { incidentId: "INC-1043", area: "Suchitra Circle", category: "eWaste", status: "actionInProgress", reportSource: "chat", createdAt: "2026-12-18T09:30:00Z" },
    { incidentId: "INC-1040", area: "IDA Bollaram road", category: "wood", status: "resolved", reportSource: "app", createdAt: "2026-12-17T11:50:00Z" },
  ],
  recentInspections: [
    { inspectionId: "INS-212", site: "Jeedimetla C&D plant", findings: 0, outcome: "compliant", createdAt: "2026-12-18T10:00:00Z" },
    { inspectionId: "INS-211", site: "Kompally tower site", findings: 3, outcome: "actionNeeded", createdAt: "2026-12-17T07:30:00Z" },
    { inspectionId: "INS-209", site: "Fathullaguda C&D plant", findings: 1, outcome: "actionNeeded", createdAt: "2026-12-16T12:15:00Z" },
  ],
  hotspots: [
    { hotspotId: "HS-01", name: "Jeedimetla industrial belt", band: "high", drivers: "High PM10, 6 repeat complaints, active demolition" },
    { hotspotId: "HS-02", name: "Shapur Nagar market", band: "medium", drivers: "Open debris piles, moderate PM10" },
    { hotspotId: "HS-03", name: "Gajularamaram lake road", band: "low", drivers: "Low PM10, no open reports" },
    { hotspotId: "HS-04", name: "Dundigal outer ring", band: "insufficientData", drivers: "Nearest station stale for 9 hours" },
  ],
  equipment: [
    { equipmentId: "EQ-07", name: "Sprinkler S-07", kind: "sprinkler", state: "on", hotspot: "Jeedimetla industrial belt" },
    { equipmentId: "EQ-03", name: "Misting cannon M-03", kind: "misting", state: "on", hotspot: "Jeedimetla industrial belt" },
    { equipmentId: "EQ-11", name: "Wheel wash W-11", kind: "wheelWash", state: "off", hotspot: "Shapur Nagar market" },
    { equipmentId: "EQ-14", name: "Road sweeper R-14", kind: "roadCleaning", state: "outOfService", hotspot: "Gajularamaram lake road" },
  ],
};

/** The dashboard's numbers and lists. Demo data until GET /api/analytics/summary exists. */
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  return demoSummary;
}

export const incidentStatusLabels: Record<IncidentStatus, string> = {
  submitted: "Submitted",
  triaged: "Triaged",
  underReview: "Under review",
  assigned: "Assigned",
  actionInProgress: "Action in progress",
  resolved: "Resolved",
  rejected: "Rejected",
  duplicate: "Duplicate",
  closed: "Closed",
};

export const wasteCategoryLabels: Record<WasteCategory, string> = {
  concreteRubble: "Concrete / rubble",
  brickCeramic: "Brick / ceramic",
  metal: "Metal",
  wood: "Wood",
  plastic: "Plastic",
  mixedCd: "Mixed C&D debris",
  eWaste: "E-waste",
  unknown: "Unknown / other",
};

export const equipmentKindLabels: Record<EquipmentKind, string> = {
  sprinkler: "Sprinkler",
  misting: "Misting cannon",
  wheelWash: "Wheel wash",
  roadCleaning: "Road cleaning",
  filtration: "Filtration",
};

export const reportSourceLabels: Record<ReportSource, string> = { app: "App", chat: "Chat", voice: "Phone" };
