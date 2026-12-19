import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { CreateIncidentInput, IncidentView, reportStatuses } from "./incident-schema.js";

export type IncidentRepository = {
  insert(input: CreateIncidentInput): Promise<IncidentView>;
  list(limit: number): Promise<IncidentView[]>;
};

/** The columns every read returns, with the PostGIS point split into longitude and latitude. */
const selectColumns = `
  incident_id, report_code, category, description, address, photo_names, status, created_at,
  ST_X(location::geometry) AS longitude, ST_Y(location::geometry) AS latitude,
  location_source, accuracy_metres`;

type IncidentRow = {
  incident_id: string;
  report_code: string;
  category: IncidentView["category"];
  description: string;
  address: string | null;
  photo_names: string[];
  status: (typeof reportStatuses)[number];
  created_at: Date;
  longitude: number | null;
  latitude: number | null;
  location_source: "deviceGps" | "manualPin" | null;
  accuracy_metres: number | null;
};

function toView(row: IncidentRow): IncidentView {
  const hasLocation = row.longitude !== null && row.latitude !== null && row.location_source !== null;
  return {
    incidentId: row.incident_id,
    reportId: row.report_code,
    category: row.category,
    description: row.description,
    location: hasLocation
      ? { coordinates: [row.longitude!, row.latitude!], source: row.location_source!, accuracyMetres: row.accuracy_metres }
      : null,
    address: row.address,
    photos: row.photo_names.map((name) => ({ name })),
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

/** A short code for the reporter to quote, such as "WR-3F9K2A". */
export function createReportCode(): string {
  return `WR-${randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

export function createIncidentRepository(pool: pg.Pool): IncidentRepository {
  return {
    async insert(input) {
      const { rows } = await pool.query<IncidentRow>(
        `INSERT INTO incidents (report_code, category, description, location, location_source, accuracy_metres, address, photo_names)
         VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($4, $5), 4326)::geography, $6, $7, $8, $9)
         RETURNING ${selectColumns}`,
        [
          createReportCode(),
          input.category,
          input.description,
          input.location.coordinates[0],
          input.location.coordinates[1],
          input.location.source,
          input.location.accuracyMetres,
          input.address,
          input.photos.map((photo) => photo.name),
        ],
      );
      return toView(rows[0]);
    },

    async list(limit) {
      const { rows } = await pool.query<IncidentRow>(`SELECT ${selectColumns} FROM incidents ORDER BY created_at DESC LIMIT $1`, [limit]);
      return rows.map(toView);
    },
  };
}
