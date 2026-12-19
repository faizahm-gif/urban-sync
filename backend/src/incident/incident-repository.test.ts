import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPool } from "../db/pool.js";
import { migrate } from "../db/migrate.js";
import { createIncidentRepository } from "./incident-repository.js";
import type { CreateIncidentInput } from "./incident-schema.js";

// Runs against a real PostgreSQL + PostGIS database. Skipped unless DATABASE_URL is set (see backend/.env.example).
const databaseUrl = process.env.DATABASE_URL?.trim();

const report: CreateIncidentInput = {
  category: "construction",
  description: "Loose concrete rubble dumped beside the main road.",
  location: { coordinates: [78.4747, 17.3616], source: "manualPin", accuracyMetres: null },
  address: null,
  photos: [],
};

describe.skipIf(!databaseUrl)("incident repository on PostgreSQL + PostGIS", () => {
  let pool: pg.Pool;

  beforeAll(async () => {
    pool = createPool(databaseUrl!);
    await migrate(pool);
  });

  beforeEach(async () => {
    await pool.query("TRUNCATE incidents");
  });

  afterAll(async () => {
    await pool.end();
  });

  it("stores the point longitude first and reads it back unchanged", async () => {
    const repository = createIncidentRepository(pool);
    const saved = await repository.insert(report);

    expect(saved.location).toEqual({ coordinates: [78.4747, 17.3616], source: "manualPin", accuracyMetres: null });
    expect(saved.status).toBe("submitted");
    expect(saved.reportId).toMatch(/^WR-[0-9A-F]{6}$/);
    expect(await repository.list(10)).toEqual([saved]);
  });

  it("finds reports within a radius using PostGIS distance", async () => {
    const repository = createIncidentRepository(pool);
    await repository.insert(report);
    await repository.insert({ ...report, location: { ...report.location, coordinates: [78.9, 17.9] } });

    const { rows } = await pool.query<{ count: string }>(
      "SELECT count(*) FROM incidents WHERE ST_DWithin(location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 1000)",
      [78.4747, 17.3616],
    );
    expect(Number(rows[0].count)).toBe(1);
  });

  it("rejects a category outside the list, even if the API check is bypassed", async () => {
    await expect(pool.query("INSERT INTO incidents (report_code, category, description, location, location_source) VALUES ('WR-BAD001', 'metal', 'bypass attempt here', ST_SetSRID(ST_MakePoint(78.4, 17.4), 4326)::geography, 'manualPin')")).rejects.toThrow(/check constraint/);
  });

  it("applies each migration only once", async () => {
    expect(await migrate(pool)).toEqual([]);
  });
});
