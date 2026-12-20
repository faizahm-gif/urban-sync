import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Actor } from "../account/roles.js";
import { withActor } from "../db/with-actor.js";
import { HttpError } from "../lib/http-error.js";
import { allowedTransitions } from "./incident-transitions.js";
import type { CreateIncidentInput, IncidentStatus, IncidentView, StatusChangeView } from "./incident-schema.js";

/** A report as stored, before photo links are signed: the detail route adds those. */
export type IncidentRecord = {
  view: IncidentView;
  history: StatusChangeView[];
  photoPaths: Map<string, string>;
};

export type NewMedia = { mediaId: string; storagePath: string; fileName: string; contentType: string; sizeBytes: number };

/**
 * Waste reports in PostgreSQL. Every method runs as `actor` through `withActor`, so row level security limits
 * what each user reads and writes (supabase.md section 10) as well as the checks here.
 */
export type IncidentRepository = {
  insert(actor: Actor, input: CreateIncidentInput): Promise<IncidentView>;
  /** Residents get their own reports; roles with `incident.readAll` get all. Newest first. */
  list(actor: Actor, limit: number): Promise<IncidentView[]>;
  find(actor: Actor, incidentId: string): Promise<IncidentRecord | null>;
  /** The only code that writes `incidents.status`: checks the move, updates, and writes the history row together. */
  changeStatus(actor: Actor, incidentId: string, toStatus: IncidentStatus, reason: string): Promise<void>;
  /** How many photos the actor's own report has, or null when it isn't theirs (or doesn't exist). */
  ownPhotoCount(actor: Actor, incidentId: string): Promise<number | null>;
  addMedia(actor: Actor, incidentId: string, media: NewMedia): Promise<void>;
  /** The Storage path of a photo the actor may see, or null. */
  mediaPath(actor: Actor, mediaId: string): Promise<string | null>;
  countByStatus(actor: Actor): Promise<Partial<Record<IncidentStatus, number>>>;
};

/** The columns every read returns, with the PostGIS point split into longitude and latitude. */
const selectColumns = `
  i.incident_id, i.report_code, i.reporter_id, i.category, i.description, i.address, i.status, i.created_at, i.updated_at,
  ST_X(i.location::geometry) AS longitude, ST_Y(i.location::geometry) AS latitude, i.location_source, i.accuracy_metres,
  coalesce((SELECT json_agg(json_build_object('mediaId', m.media_id, 'fileName', m.file_name, 'path', m.storage_path) ORDER BY m.created_at)
            FROM media m WHERE m.incident_id = i.incident_id), '[]'::json) AS photos,
  (SELECT c.reason FROM incident_status_changes c WHERE c.incident_id = i.incident_id ORDER BY c.created_at DESC LIMIT 1) AS latest_remark`;

type IncidentRow = {
  incident_id: string;
  report_code: string;
  reporter_id: string | null;
  category: IncidentView["category"];
  description: string;
  address: string | null;
  status: IncidentStatus;
  created_at: Date;
  updated_at: Date;
  longitude: number | null;
  latitude: number | null;
  location_source: "deviceGps" | "manualPin" | null;
  accuracy_metres: number | null;
  photos: { mediaId: string; fileName: string; path: string }[];
  latest_remark: string | null;
};

function toView(row: IncidentRow): IncidentView {
  const hasLocation = row.longitude !== null && row.latitude !== null && row.location_source !== null;
  return {
    incidentId: row.incident_id,
    reportId: row.report_code,
    reporterId: row.reporter_id,
    category: row.category,
    description: row.description,
    location: hasLocation
      ? { coordinates: [row.longitude!, row.latitude!], source: row.location_source!, accuracyMetres: row.accuracy_metres }
      : null,
    address: row.address,
    photos: row.photos.map(({ mediaId, fileName }) => ({ mediaId, fileName })),
    status: row.status,
    latestRemark: row.latest_remark,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

/** A short code for the reporter to quote, such as "WR-3F9K2A". */
export function createReportCode(): string {
  return `WR-${randomUUID().replaceAll("-", "").slice(0, 6).toUpperCase()}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createIncidentRepository(pool: pg.Pool): IncidentRepository {
  return {
    insert(actor, input) {
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<{ incident_id: string }>(
          `INSERT INTO incidents (report_code, reporter_id, category, description, location, location_source, accuracy_metres, address)
           VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $7, $8, $9)
           RETURNING incident_id`,
          [
            createReportCode(),
            actor.userId,
            input.category,
            input.description,
            input.location.coordinates[0],
            input.location.coordinates[1],
            input.location.source,
            input.location.accuracyMetres,
            input.address,
          ],
        );
        const saved = await client.query<IncidentRow>(`SELECT ${selectColumns} FROM incidents i WHERE i.incident_id = $1`, [rows[0].incident_id]);
        return toView(saved.rows[0]);
      });
    },

    list(actor, limit) {
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<IncidentRow>(`SELECT ${selectColumns} FROM incidents i ORDER BY i.created_at DESC LIMIT $1`, [limit]);
        return rows.map(toView);
      });
    },

    async find(actor, incidentId) {
      if (!UUID.test(incidentId)) return null;
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<IncidentRow>(`SELECT ${selectColumns} FROM incidents i WHERE i.incident_id = $1`, [incidentId]);
        if (!rows[0]) return null;
        const history = await client.query<{ from_status: IncidentStatus; to_status: IncidentStatus; reason: string; created_at: Date }>(
          "SELECT from_status, to_status, reason, created_at FROM incident_status_changes WHERE incident_id = $1 ORDER BY created_at",
          [incidentId],
        );
        return {
          view: toView(rows[0]),
          history: history.rows.map((row) => ({
            fromStatus: row.from_status,
            toStatus: row.to_status,
            reason: row.reason,
            changedAt: row.created_at.toISOString(),
          })),
          photoPaths: new Map(rows[0].photos.map((photo) => [photo.mediaId, photo.path])),
        };
      });
    },

    async changeStatus(actor, incidentId, toStatus, reason) {
      if (!UUID.test(incidentId)) throw new HttpError(404, "No such report.");
      await withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<{ status: IncidentStatus }>("SELECT status FROM incidents WHERE incident_id = $1 FOR UPDATE", [
          incidentId,
        ]);
        if (!rows[0]) throw new HttpError(404, "No such report.");
        const fromStatus = rows[0].status;
        if (!allowedTransitions(actor, fromStatus).includes(toStatus)) {
          throw new HttpError(409, `A report can't move from ${fromStatus} to ${toStatus}.`);
        }
        await client.query("UPDATE incidents SET status = $2 WHERE incident_id = $1", [incidentId, toStatus]);
        await client.query(
          "INSERT INTO incident_status_changes (incident_id, from_status, to_status, reason, changed_by_id) VALUES ($1, $2, $3, $4, $5)",
          [incidentId, fromStatus, toStatus, reason, actor.userId],
        );
      });
    },

    async ownPhotoCount(actor, incidentId) {
      if (!UUID.test(incidentId)) return null;
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<{ photo_count: number }>(
          `SELECT (SELECT count(*)::int FROM media m WHERE m.incident_id = i.incident_id) AS photo_count
           FROM incidents i WHERE i.incident_id = $1 AND i.reporter_id = $2`,
          [incidentId, actor.userId],
        );
        return rows[0]?.photo_count ?? null;
      });
    },

    async addMedia(actor, incidentId, media) {
      await withActor(pool, actor.userId, (client) =>
        client.query(
          `INSERT INTO media (media_id, incident_id, owner_id, storage_path, file_name, content_type, size_bytes)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [media.mediaId, incidentId, actor.userId, media.storagePath, media.fileName, media.contentType, media.sizeBytes],
        ),
      );
    },

    async mediaPath(actor, mediaId) {
      if (!UUID.test(mediaId)) return null;
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<{ storage_path: string }>("SELECT storage_path FROM media WHERE media_id = $1", [mediaId]);
        return rows[0]?.storage_path ?? null;
      });
    },

    countByStatus(actor) {
      return withActor(pool, actor.userId, async (client) => {
        const { rows } = await client.query<{ status: IncidentStatus; count: number }>(
          "SELECT status, count(*)::int AS count FROM incidents GROUP BY status",
        );
        return Object.fromEntries(rows.map((row) => [row.status, row.count]));
      });
    },
  };
}
