/**
 * Records the 3D twin renders.
 *
 * These use the canonical vocabulary in AGENTS.md §5–§6. Serverpod owns the records;
 * src/twin/serverScene.ts maps server responses into these shapes. The twin never
 * changes them.
 */

export const WASTE_CATEGORIES = [
  'concreteRubble',
  'brickCeramic',
  'metal',
  'wood',
  'plastic',
  'mixedCd',
  'eWaste',
  'unknown',
] as const;
export type WasteCategory = (typeof WASTE_CATEGORIES)[number];

export const INCIDENT_STATUSES = [
  'submitted',
  'triaged',
  'underReview',
  'assigned',
  'actionInProgress',
  'resolved',
  'rejected',
  'duplicate',
  'closed',
] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const TASK_STATUSES = [
  'proposed',
  'approved',
  'assigned',
  'accepted',
  'inProgress',
  'blocked',
  'completed',
  'verified',
  'cancelled',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const REVIEW_DECISIONS = ['confirmed', 'changed', 'unableToDetermine'] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const FACILITY_TYPES = [
  'cdProcessor',
  'metalRecycler',
  'woodRecovery',
  'eWaste',
  'transporter',
  'dustControl',
] as const;
export type FacilityType = (typeof FACILITY_TYPES)[number];

/**
 * `simulated`, `testSensor` and `liveDevice` are the canonical sensor sources.
 * `record` is twin-only: a stored Serverpod record that is not demo data. It is never
 * presented as a live sensor reading.
 */
export const DATA_SOURCES = ['simulated', 'testSensor', 'liveDevice', 'record'] as const;
export type DataSource = (typeof DATA_SOURCES)[number];

export const RISK_BANDS = ['low', 'medium', 'high', 'insufficientData'] as const;
export type RiskBand = (typeof RISK_BANDS)[number];

export const METRICS = ['pm25', 'pm10'] as const;
export type Metric = (typeof METRICS)[number];

/** Viewer-only vocabularies (not persisted enums). */
export const INCIDENT_PRIORITIES = ['normal', 'high'] as const;
export type IncidentPriority = (typeof INCIDENT_PRIORITIES)[number];

export const SENSOR_STATUSES = ['online', 'stale', 'offline'] as const;
export type SensorStatus = (typeof SENSOR_STATUSES)[number];

export const EQUIPMENT_TYPES = [
  'waterTanker',
  'mistCannon',
  'excavator',
  'tipper',
  'sweeper',
  'waterSprinkler',
  'conveyorBelt',
  'mobileShredder',
  'wasteCrusher',
] as const;
export type EquipmentType = (typeof EQUIPMENT_TYPES)[number];

export const EQUIPMENT_STATES = ['idle', 'active'] as const;
export type EquipmentState = (typeof EQUIPMENT_STATES)[number];

export const RECORD_KINDS = ['incident', 'sensor', 'facility', 'task', 'riskZone', 'equipment'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** WGS84 / EPSG:4326. */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

interface BaseRecord {
  /** Opaque record identifier issued by Serverpod (e.g. "incident-12"). */
  id: string;
  location: GeoPoint;
  dataSource: DataSource;
}

export interface Incident extends BaseRecord {
  kind: 'incident';
  status: IncidentStatus;
  category: WasteCategory;
  priority: IncidentPriority;
  description?: string;
  /** Model confidence 0..1 for the suggested category; null when no suggestion exists. */
  confidence?: number | null;
  modelVersion?: string | null;
  reviewDecision?: ReviewDecision | null;
  reportedAt?: string;
  accuracyMetres?: number | null;
  locationSource?: 'deviceGps' | 'manualPin';
  assignedTaskId?: string | null;
}

export interface SensorReading {
  metric: Metric;
  /** µg/m³. null means insufficient data — never zero. */
  value: number | null;
  observedAt?: string;
}

export interface Sensor extends BaseRecord {
  kind: 'sensor';
  name: string;
  status: SensorStatus;
  readings: SensorReading[];
  riskBand: RiskBand;
}

export interface Facility extends BaseRecord {
  kind: 'facility';
  name: string;
  type: FacilityType;
  acceptedCategories: WasteCategory[];
  verified: boolean;
  active: boolean;
  capacity?: number | null;
  capacityUnit?: string | null;
  infoSource?: string | null;
}

export interface Task extends BaseRecord {
  kind: 'task';
  title: string;
  status: TaskStatus;
  incidentId?: string | null;
  facilityId?: string | null;
  assigneeLabel?: string | null;
  dueAt?: string | null;
}

export interface RiskZone extends BaseRecord {
  kind: 'riskZone';
  name: string;
  radiusMetres: number;
  band: RiskBand;
  /** 0..1 relative intensity used only for overlay opacity. */
  intensity: number;
  /** Human-readable basis for the band, e.g. "PM10 sub-index, simulated feed". */
  basis?: string;
}

/** Equipment is always a visual simulation unless a real integration exists (AGENTS.md §7). */
export interface Equipment extends BaseRecord {
  kind: 'equipment';
  type: EquipmentType;
  label: string;
  state: EquipmentState;
}

export type SceneRecord = Incident | Sensor | Facility | Task | RiskZone | Equipment;

export interface SceneData {
  areaName: string;
  /** ISO timestamp of when the host assembled this snapshot. */
  generatedAt?: string;
  /** True when the server reported isDemoData. */
  serverDemo?: boolean;
  incidents: Incident[];
  sensors: Sensor[];
  facilities: Facility[];
  tasks: Task[];
  riskZones: RiskZone[];
  equipment: Equipment[];
}

export const EMPTY_SCENE: SceneData = {
  areaName: 'Study area',
  incidents: [],
  sensors: [],
  facilities: [],
  tasks: [],
  riskZones: [],
  equipment: [],
};

export function allRecords(scene: SceneData): SceneRecord[] {
  return [
    ...scene.incidents,
    ...scene.sensors,
    ...scene.facilities,
    ...scene.tasks,
    ...scene.riskZones,
    ...scene.equipment,
  ];
}

export const LAYER_KEYS = ['incidents', 'sensors', 'facilities', 'tasks', 'riskZones', 'equipment'] as const;
export type LayerKey = (typeof LAYER_KEYS)[number];
export type LayerVisibility = Record<LayerKey, boolean>;

export const KIND_TO_LAYER: Record<RecordKind, LayerKey> = {
  incident: 'incidents',
  sensor: 'sensors',
  facility: 'facilities',
  task: 'tasks',
  riskZone: 'riskZones',
  equipment: 'equipment',
};
