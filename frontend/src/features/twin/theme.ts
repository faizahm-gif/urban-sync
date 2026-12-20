/** Design tokens shared by the 3D scene and the interface (AGENTS.md §8). */
export const COLORS = {
  background: '#0F1419',
  surface: '#1A2129',
  teal: '#2DD4BF',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  text: '#E6EDF3',
  muted: '#8B98A5',
  // Scene-only shades
  asphalt: '#1a2027',
  kerb: '#2c353e',
  ground: '#0c1116',
  park: '#1f3528',
  dirt: '#2d2a24',
  site: '#332b1f',
  facility: '#1d2a2c',
  lamp: '#ffd9a0',
} as const;

import type { RiskBand, TaskStatus, IncidentStatus, SensorStatus } from './contracts/types';

export const RISK_COLOR: Record<RiskBand, string> = {
  low: COLORS.success,
  medium: COLORS.warning,
  high: COLORS.danger,
  insufficientData: COLORS.muted,
};

export const TASK_COLOR: Record<TaskStatus, string> = {
  proposed: COLORS.muted,
  approved: '#93C5FD',
  assigned: '#60A5FA',
  accepted: '#60A5FA',
  inProgress: COLORS.warning,
  blocked: COLORS.danger,
  completed: COLORS.teal,
  verified: COLORS.success,
  cancelled: '#4B5563',
};

export const SENSOR_STATUS_COLOR: Record<SensorStatus, string> = {
  online: COLORS.success,
  stale: COLORS.warning,
  offline: COLORS.danger,
};

export function incidentColor(status: IncidentStatus, high: boolean): string {
  if (status === 'resolved' || status === 'closed') return COLORS.success;
  if (status === 'rejected' || status === 'duplicate') return COLORS.muted;
  return high ? COLORS.danger : COLORS.warning;
}

/** Scene-only material shades for site equipment (markers/EquipmentModel, markers/CdDevices). */
export const EQUIPMENT_COLORS = {
  rubber: '#111418',
  track: '#1a1d21',
  chassis: '#2c3036',
  steel: '#8a949c',
  galvanised: '#b9c2c9',
  safetyYellow: '#d4a72c',
  safetyOrange: '#d9762b',
  belt: '#24282d',
  rubble: '#7a6a55',
  brick: '#9a5a43',
  concrete: '#9ea3a8',
  aggregate: '#a3a7ab',
  water: '#bdf5ec',
  wetGround: '#1c2a2e',
} as const;
