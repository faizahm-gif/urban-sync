import type { DataSource, GeoPoint, IncidentStatus } from '../contracts/types';

export function formatCoords(p: GeoPoint): string {
  return `${p.latitude.toFixed(5)}°N, ${p.longitude.toFixed(5)}°E`;
}

/** Relative time within 7 days, absolute date beyond (frontend.md §11). */
export function formatWhen(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return '—';
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '—';
  const diff = now - t;
  const abs = Math.abs(diff);
  const future = diff < 0;
  const fmt = (n: number, unit: string) => (future ? `in ${n} ${unit}` : `${n} ${unit} ago`);
  if (abs < 60_000) return 'just now';
  if (abs < 3_600_000) return fmt(Math.round(abs / 60_000), 'min');
  if (abs < 86_400_000) return fmt(Math.round(abs / 3_600_000), 'h');
  if (abs < 7 * 86_400_000) return fmt(Math.round(abs / 86_400_000), 'd');
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const SOURCE_LABEL: Record<DataSource, string> = {
  simulated: 'Simulated',
  testSensor: 'Test sensor',
  liveDevice: 'Live device',
  record: 'Server record',
};

export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  submitted: 'Submitted',
  triaged: 'Triaged',
  underReview: 'Under review',
  assigned: 'Assigned',
  actionInProgress: 'Action in progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
  duplicate: 'Duplicate',
  closed: 'Closed',
};

export function humanize(camel: string): string {
  return camel.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}
