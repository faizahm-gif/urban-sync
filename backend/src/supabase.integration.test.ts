import { randomUUID } from "node:crypto";
import type pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAccountService } from "./account/account-service.js";
import { createSupabaseAuth } from "./account/auth-provider.js";
import { createProfileStore } from "./account/profile-store.js";
import { can, roleAccountType, userRoles, type Action } from "./account/roles.js";
import { createApp } from "./app.js";
import { migrate } from "./db/migrate.js";
import { createPool } from "./db/pool.js";
import { createSupabaseClients, readSupabaseConfig } from "./db/supabase.js";
import { withActor } from "./db/with-actor.js";
import { createIncidentRepository } from "./incident/incident-repository.js";
import { createSupabasePhotoStore } from "./media/media-storage.js";

/*
 * Runs against a real Supabase stack: `npx supabase start`, then DATABASE_URL and SUPABASE_* in backend/.env
 * (supabase.md section 13). Skipped when they are unset, so CI without Supabase still passes.
 */
const supabase = readSupabaseConfig(process.env);
const databaseUrl = process.env.DATABASE_URL?.trim();
const enabled = Boolean(supabase.config && databaseUrl);

const run = randomUUID().slice(0, 8);
const emailFor = (name: string) => `${name}-${run}@it.urban-sync.test`;
const PASSWORD = "Dustfree2026";

const PNG = Buffer.from(
  "89504e470d0a1a0a0000000d4948445200000001000000010806000000" + "1f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082",
  "hex",
);

const report = {
  category: "construction",
  description: "Loose concrete rubble dumped beside the main road.",
  location: { coordinates: [78.4747, 17.3616], source: "manualPin", accuracyMetres: null },
  address: "Charminar, Hyderabad",
};

describe.skipIf(!enabled)("on a real Supabase stack", () => {
  let pool: pg.Pool;
  let app: ReturnType<typeof createApp>;
  const cookies: Record<string, string[]> = {};
  const userIds: Record<string, string> = {};

  /** Signs up through the three sign-up routes with a demo code, activates the profile, and signs in. */
  async function signUpAndIn(name: string, role: (typeof userRoles)[number]) {
    const body = {
      accountType: roleAccountType[role],
      role,
      fullName: "Asha Rao",
      email: emailFor(name),
      phone: "9876543210",
      languageCode: "en-IN",
      employeeId: roleAccountType[role] === "ghmc" ? "GHMC-1042" : "",
      organisation: roleAccountType[role] === "partner" ? "Deccan Recyclers" : "",
      password: PASSWORD,
    };
    const sent = await request(app).post("/api/auth/signup/code").send(body);
    expect(sent.status, JSON.stringify(sent.body)).toBe(201);
    expect(sent.body.demoCode).toMatch(/^\d{6}$/);
    const verified = await request(app).post("/api/auth/signup/verify").send({ email: body.email, code: sent.body.demoCode });
    expect(verified.status, JSON.stringify(verified.body)).toBe(204);
    const created = await request(app).post("/api/auth/signup").send(body);
    expect(created.status, JSON.stringify(created.body)).toBe(201);

    await pool.query("UPDATE profiles SET status = 'active' WHERE email = $1", [body.email]);
    const login = await request(app).post("/api/auth/login").send({ email: body.email, password: PASSWORD });
    expect(login.status, JSON.stringify(login.body)).toBe(200);
    cookies[name] = login.headers["set-cookie"] as unknown as string[];
    userIds[name] = login.body.userId;
  }

  beforeAll(async () => {
    pool = createPool(databaseUrl!);
    await migrate(pool);
    const clients = createSupabaseClients(supabase.config!);
    const accounts = createAccountService({ auth: createSupabaseAuth(clients, { demoCodes: true }), profiles: createProfileStore(pool) });
    app = createApp({
      aqiService: null,
      classify: null,
      accounts,
      incidents: createIncidentRepository(pool),
      photos: createSupabasePhotoStore(clients.admin, process.env.SUPABASE_STORAGE_BUCKET?.trim() || "incident-photos"),
    });
    await signUpAndIn("asha", "resident");
    await signUpAndIn("ravi", "resident");
    await signUpAndIn("coord", "coordinator");
  }, 60_000);

  afterAll(async () => {
    if (!pool) return;
    const { rows } = await pool.query<{ storage_path: string }>(
      "SELECT m.storage_path FROM media m JOIN profiles p ON p.id = m.owner_id WHERE p.email LIKE $1",
      [`%-${run}@it.urban-sync.test`],
    );
    if (rows.length) await createSupabaseClients(supabase.config!).admin.storage.from("incident-photos").remove(rows.map((row) => row.storage_path));
    await pool.query("DELETE FROM incidents WHERE reporter_id IN (SELECT id FROM profiles WHERE email LIKE $1)", [`%-${run}@it.urban-sync.test`]);
    await pool.query("DELETE FROM auth.users WHERE email LIKE $1", [`%-${run}@it.urban-sync.test`]);
    await pool.end();
  });

  describe("Supabase Auth", () => {
    it("keeps the password out of the profiles table and lets the user read their session", async () => {
      const { rows } = await pool.query("SELECT * FROM profiles WHERE email = $1", [emailFor("asha")]);
      expect(rows).toHaveLength(1);
      expect(JSON.stringify(rows[0])).not.toContain(PASSWORD);
      expect(rows[0]).toMatchObject({ role: "resident", account_type: "civilian", is_admin: false, phone_number: "9876543210" });
      const me = await request(app).get("/api/auth/me").set("Cookie", cookies.asha);
      expect(me.body).toMatchObject({ email: emailFor("asha"), role: "resident" });
    });

    it("refuses a wrong password, and a second account for a finished email", async () => {
      expect((await request(app).post("/api/auth/login").send({ email: emailFor("asha"), password: "Wrong-password-1" })).status).toBe(401);
      const again = await request(app)
        .post("/api/auth/signup/code")
        .send({ accountType: "civilian", role: "resident", fullName: "Asha Rao", email: emailFor("asha"), phone: "9876543210", languageCode: "en-IN", password: PASSWORD });
      expect(again.status).toBe(409);
    });

    it("refreshes the session when the access token cookie is gone, and signing out ends it", async () => {
      const login = await request(app).post("/api/auth/login").send({ email: emailFor("ravi"), password: PASSWORD });
      const all = login.headers["set-cookie"] as unknown as string[];
      const refreshOnly = all.filter((cookie) => cookie.startsWith("urbanSyncRefresh="));
      const refreshed = await request(app).get("/api/auth/me").set("Cookie", refreshOnly);
      expect(refreshed.status).toBe(200);
      const renewed = refreshed.headers["set-cookie"] as unknown as string[];
      expect(renewed.some((cookie) => cookie.startsWith("urbanSyncAccess="))).toBe(true);

      expect((await request(app).post("/api/auth/logout").set("Cookie", renewed)).status).toBe(204);
      expect((await request(app).get("/api/auth/me").set("Cookie", renewed)).status).toBe(401);
    });

    it("resets a password with the recovery code and ends the old sessions", async () => {
      await signUpAndIn("reset", "resident");
      const sent = await request(app).post("/api/auth/password/forgot").send({ email: emailFor("reset") });
      expect(sent.status).toBe(202);
      expect(sent.body.demoCode).toMatch(/^\d{6}$/);
      const unknown = await request(app).post("/api/auth/password/forgot").send({ email: emailFor("nobody") });
      expect(unknown.status).toBe(202);

      const wrongCode = sent.body.demoCode === "000000" ? "111111" : "000000";
      expect((await request(app).post("/api/auth/password/reset").send({ email: emailFor("reset"), code: wrongCode, password: "Cleanair2027" })).status).toBe(400);
      const reset = await request(app).post("/api/auth/password/reset").send({ email: emailFor("reset"), code: sent.body.demoCode, password: "Cleanair2027" });
      expect(reset.status, JSON.stringify(reset.body)).toBe(204);

      expect((await request(app).post("/api/auth/login").send({ email: emailFor("reset"), password: PASSWORD })).status).toBe(401);
      expect((await request(app).post("/api/auth/login").send({ email: emailFor("reset"), password: "Cleanair2027" })).status).toBe(200);
      // The refresh token from before the reset was revoked, so the old session can't come back.
      const refreshOnly = cookies.reset.filter((cookie) => cookie.startsWith("urbanSyncRefresh="));
      expect((await request(app).get("/api/auth/me").set("Cookie", refreshOnly)).status).toBe(401);
    }, 30_000);
  });

  describe("reports, row level security and photos", () => {
    let incidentId: string;

    beforeAll(async () => {
      const created = await request(app).post("/api/incidents").set("Cookie", cookies.asha).send(report);
      expect(created.status, JSON.stringify(created.body)).toBe(201);
      incidentId = created.body.incidentId;
      expect(created.body).toMatchObject({ reporterId: userIds.asha, status: "submitted", location: { coordinates: [78.4747, 17.3616] } });
    });

    it("shows a resident only their own report, and staff every report", async () => {
      const ravisList = (await request(app).get("/api/incidents").set("Cookie", cookies.ravi)).body as { incidentId: string }[];
      expect(ravisList.some((item) => item.incidentId === incidentId)).toBe(false);
      expect((await request(app).get(`/api/incidents/${incidentId}`).set("Cookie", cookies.ravi)).status).toBe(404);
      const coordList = (await request(app).get("/api/incidents").set("Cookie", cookies.coord)).body as { incidentId: string }[];
      expect(coordList.some((item) => item.incidentId === incidentId)).toBe(true);
    });

    it("lets the coordinator move the report with a remark the reporter sees, and writes the history", async () => {
      const moved = await request(app)
        .post(`/api/incidents/${incidentId}/status`)
        .set("Cookie", cookies.coord)
        .send({ toStatus: "triaged", reason: "Verified on site." });
      expect(moved.status, JSON.stringify(moved.body)).toBe(200);
      const seen = await request(app).get(`/api/incidents/${incidentId}`).set("Cookie", cookies.asha);
      expect(seen.body).toMatchObject({ status: "triaged", latestRemark: "Verified on site.", allowedTransitions: [] });
      expect(seen.body.history).toEqual([expect.objectContaining({ fromStatus: "submitted", toStatus: "triaged", reason: "Verified on site." })]);
      const skip = await request(app).post(`/api/incidents/${incidentId}/status`).set("Cookie", cookies.coord).send({ toStatus: "closed", reason: "Skip" });
      expect(skip.status).toBe(409);
    });

    it("stores a photo in the private bucket and hands out a working signed link only to those who may see it", async () => {
      const upload = await request(app)
        .post(`/api/incidents/${incidentId}/media`)
        .set("Cookie", cookies.asha)
        .set("Content-Type", "image/png")
        .set("X-File-Name", "pile.png")
        .send(PNG);
      expect(upload.status, JSON.stringify(upload.body)).toBe(201);

      const detail = await request(app).get(`/api/incidents/${incidentId}`).set("Cookie", cookies.coord);
      const url = detail.body.photos[0].url as string;
      const image = await fetch(url);
      expect(image.status).toBe(200);
      expect(Buffer.from(await image.arrayBuffer()).equals(PNG)).toBe(true);

      expect((await request(app).get(`/api/media/${upload.body.mediaId}/url`).set("Cookie", cookies.ravi)).status).toBe(404);
      expect((await request(app).get(`/api/media/${upload.body.mediaId}/url`).set("Cookie", cookies.asha)).status).toBe(200);
      const intruder = await request(app)
        .post(`/api/incidents/${incidentId}/media`)
        .set("Cookie", cookies.ravi)
        .set("Content-Type", "image/png")
        .send(PNG);
      expect(intruder.status).toBe(404);
    });

    it("counts the dashboard numbers within what each user may see", async () => {
      const own = (await request(app).get("/api/analytics/summary").set("Cookie", cookies.asha)).body;
      expect(own).toMatchObject({ scope: "own", reports: { total: 1, byStage: { verified: 1 } } });
      const ravi = (await request(app).get("/api/analytics/summary").set("Cookie", cookies.ravi)).body;
      expect(ravi.reports.total).toBe(0);
      const all = (await request(app).get("/api/analytics/summary").set("Cookie", cookies.coord)).body;
      expect(all.scope).toBe("all");
      expect(all.reports.total).toBeGreaterThanOrEqual(1);
    });

    it("refuses in the database what a resident may not do, even if a route forgot to check", async () => {
      const asActor = <T>(name: string, work: (client: pg.PoolClient) => Promise<T>) => withActor(pool, userIds[name], work);

      // Another resident's report is invisible.
      const { rowCount } = await asActor("ravi", (client) => client.query("SELECT 1 FROM incidents WHERE incident_id = $1", [incidentId]));
      expect(rowCount).toBe(0);
      // The reporter can't change status, even on their own report.
      await expect(asActor("asha", (client) => client.query("UPDATE incidents SET status = 'resolved' WHERE incident_id = $1", [incidentId]))).resolves.toMatchObject({ rowCount: 0 });
      // Nor make themselves an admin or change their role.
      await expect(asActor("asha", (client) => client.query("UPDATE profiles SET is_admin = true WHERE id = $1", [userIds.asha]))).rejects.toThrow(/permission denied/);
      await expect(asActor("asha", (client) => client.query("UPDATE profiles SET role = 'coordinator' WHERE id = $1", [userIds.asha]))).rejects.toThrow(/permission denied/);
      // Nor file a report under someone else's name, nor write history.
      await expect(
        asActor("asha", (client) =>
          client.query("INSERT INTO incidents (report_code, reporter_id, category, description) VALUES ('WR-FAKE01', $1, 'other', 'Pretending to be Ravi here.')", [userIds.ravi]),
        ),
      ).rejects.toThrow(/row-level security/);
      await expect(
        asActor("asha", (client) =>
          client.query("INSERT INTO incident_status_changes (incident_id, from_status, to_status, reason, changed_by_id) VALUES ($1, 'triaged', 'resolved', 'x', $2)", [incidentId, userIds.asha]),
        ),
      ).rejects.toThrow(/row-level security/);
      // But may update their own phone number.
      await expect(asActor("asha", (client) => client.query("UPDATE profiles SET phone_number = '9123456780' WHERE id = $1", [userIds.asha]))).resolves.toMatchObject({ rowCount: 1 });
      // And can't read the audit log at all.
      await expect(asActor("coord", (client) => client.query("SELECT 1 FROM audit_logs"))).rejects.toThrow(/permission denied/);
    });
  });

  describe("permission parity", () => {
    it("app_private.can in SQL agrees with `can` in roles.ts for every role and action the policies use", async () => {
      const actions: Action[] = ["incident.create", "incident.readAll", "incident.changeStatus", "user.manage"];
      const probe = userIds.coord;
      const { rows } = await pool.query<{ role: string; account_type: string }>("SELECT role, account_type FROM profiles WHERE id = $1", [probe]);
      try {
        for (const role of userRoles) {
          for (const isAdmin of roleAccountType[role] === "ghmc" ? [false, true] : [false]) {
            await pool.query("UPDATE profiles SET role = $2, account_type = $3, is_admin = $4 WHERE id = $1", [probe, role, roleAccountType[role], isAdmin]);
            for (const action of actions) {
              const sql = await withActor(pool, probe, (client) => client.query<{ allowed: boolean }>("SELECT app_private.can($1) AS allowed", [action]));
              expect(sql.rows[0].allowed, `${role}${isAdmin ? " (admin)" : ""} ${action}`).toBe(can({ userId: probe, role, isAdmin }, action));
            }
          }
        }
      } finally {
        await pool.query("UPDATE profiles SET role = $2, account_type = $3, is_admin = false WHERE id = $1", [probe, rows[0].role, rows[0].account_type]);
      }
    });

    it("the profiles table accepts exactly the role and account type pairs in roleAccountType", async () => {
      for (const role of userRoles) {
        for (const accountType of ["civilian", "ghmc", "partner"]) {
          const attempt = pool.query("UPDATE profiles SET role = $2, account_type = $3 WHERE id = $1", [userIds.ravi, role, accountType]);
          if (roleAccountType[role] === accountType) await expect(attempt).resolves.toBeDefined();
          else await expect(attempt, `${accountType}/${role}`).rejects.toThrow(/check constraint/);
        }
      }
      await pool.query("UPDATE profiles SET role = 'resident', account_type = 'civilian' WHERE id = $1", [userIds.ravi]);
    });
  });
});
