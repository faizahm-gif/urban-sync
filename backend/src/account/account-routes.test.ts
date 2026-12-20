import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { fakeAccounts, PASSWORD, signedIn, signUp } from "../test/fake-accounts.js";
import { can, type UserRole } from "./roles.js";
import { ACCESS_COOKIE } from "./session.js";

function setup() {
  const accounts = fakeAccounts();
  return { accounts, server: createApp({ aqiService: null, classify: null, accounts: accounts.service }) };
}

const residentBody = {
  accountType: "civilian",
  role: "resident",
  fullName: "Asha Rao",
  email: "asha@example.com",
  phone: "9876543210",
  languageCode: "en-IN",
  password: PASSWORD,
};

describe("sign-up", () => {
  it("creates an active resident profile with a normalised phone, and stores no password in it", async () => {
    const { server, accounts } = setup();
    const created = await signUp(server, "Asha@Example.com", "resident");
    expect(created.status).toBe(201);
    expect(created.body).toEqual({ email: "asha@example.com", role: "resident", status: "active" });

    const [profile] = accounts.profiles.values();
    expect(profile).toMatchObject({ email: "asha@example.com", phone: "9876543210", employeeId: "", organisation: "", isAdmin: false });
    expect(JSON.stringify(profile)).not.toContain(PASSWORD);
  });

  it("holds sanitary inspector, contractor and recycler accounts for approval", async () => {
    const { server } = setup();
    for (const role of ["sanitaryInspector", "contractor", "recycler"] as const) {
      const email = `${role}@example.com`;
      expect((await signUp(server, email, role)).body.status).toBe("pendingApproval");
      const login = await request(server).post("/api/auth/login").send({ email, password: PASSWORD });
      expect(login.status).toBe(403);
      expect(login.body.message).toContain("waiting for GHMC approval");
    }
  });

  it("refuses a role from another account type at the code step, so nobody signs up as staff through the civilian form", async () => {
    const response = await request(setup().server)
      .post("/api/auth/signup/code")
      .send({ ...residentBody, role: "sanitaryInspector" });
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("role");
  });

  it("refuses to create the profile before the email is verified", async () => {
    const { server, accounts } = setup();
    await request(server).post("/api/auth/signup/code").send(residentBody);
    const response = await request(server).post("/api/auth/signup").send(residentBody);
    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Verify your email address first.");
    expect(accounts.profiles.size).toBe(0);
  });

  it("rejects a wrong code", async () => {
    const { server } = setup();
    const sent = await request(server).post("/api/auth/signup/code").send(residentBody);
    const wrong = sent.body.demoCode === "000000" ? "111111" : "000000";
    const response = await request(server).post("/api/auth/signup/verify").send({ email: residentBody.email, code: wrong });
    expect(response.status).toBe(400);
  });

  it("refuses a second account for the same email", async () => {
    const { server } = setup();
    await signUp(server, "dup@example.com", "resident");
    const again = await request(server)
      .post("/api/auth/signup/code")
      .send({ ...residentBody, email: "dup@example.com" });
    expect(again.status).toBe(409);
  });

  it("lets someone who stopped before the Review step start again with a new password", async () => {
    const { server, accounts } = setup();
    const first = await request(server).post("/api/auth/signup/code").send(residentBody);
    await request(server).post("/api/auth/signup/verify").send({ email: residentBody.email, code: first.body.demoCode });

    const login = await request(server).post("/api/auth/login").send({ email: residentBody.email, password: PASSWORD });
    expect(login.status).toBe(403);
    expect(login.body.message).toContain("Finish creating your account");

    const restarted = { ...residentBody, password: "Cleanair2027" };
    const second = await request(server).post("/api/auth/signup/code").send(restarted);
    expect(second.status).toBe(201);
    await request(server).post("/api/auth/signup/verify").send({ email: residentBody.email, code: second.body.demoCode });
    expect((await request(server).post("/api/auth/signup").send(restarted)).status).toBe(201);
    expect(accounts.profiles.size).toBe(1);
    expect((await request(server).post("/api/auth/login").send({ email: residentBody.email, password: PASSWORD })).status).toBe(401);
    expect((await request(server).post("/api/auth/login").send({ email: residentBody.email, password: "Cleanair2027" })).status).toBe(200);
  });
});

describe("sign-in and session", () => {
  it("signs in, reads the session, and signs out", async () => {
    const { server } = setup();
    await signUp(server, "asha@example.com", "resident");

    const login = await request(server).post("/api/auth/login").send({ email: "asha@example.com", password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body).toMatchObject({ email: "asha@example.com", role: "resident", accountType: "civilian", isAdmin: false });
    const cookie = login.headers["set-cookie"] as unknown as string[];
    expect(cookie.join(";")).toContain("HttpOnly");

    expect((await request(server).get("/api/auth/me").set("Cookie", cookie)).body.email).toBe("asha@example.com");
    expect((await request(server).post("/api/auth/logout").set("Cookie", cookie)).status).toBe(204);
    expect((await request(server).get("/api/auth/me").set("Cookie", cookie)).status).toBe(401);
  });

  it("refuses a wrong password with the same message as an unknown email", async () => {
    const { server } = setup();
    await signUp(server, "asha@example.com", "resident");
    const wrongPassword = await request(server).post("/api/auth/login").send({ email: "asha@example.com", password: "Wrong-password-1" });
    const unknown = await request(server).post("/api/auth/login").send({ email: "nobody@example.com", password: PASSWORD });
    expect(wrongPassword.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknown.body.message);
  });

  it("refreshes an expired access token from the refresh cookie and sets new cookies", async () => {
    const { server, accounts } = setup();
    const cookie = await signedIn(server, accounts, "asha@example.com", "resident");
    accounts.sessions.clear(); // every access token has expired

    const me = await request(server).get("/api/auth/me").set("Cookie", cookie);
    expect(me.status).toBe(200);
    expect((me.headers["set-cookie"] as unknown as string[]).join(";")).toContain(`${ACCESS_COOKIE}=access-`);
  });

  it("drops the session at once when an account is rejected", async () => {
    const { server, accounts } = setup();
    const cookie = await signedIn(server, accounts, "c@example.com", "coordinator");
    const [profile] = accounts.profiles.values();
    accounts.profiles.set(profile.userId, { ...profile, status: "rejected" });
    expect((await request(server).get("/api/auth/me").set("Cookie", cookie)).status).toBe(401);
  });
});

describe("password reset", () => {
  it("answers 202 whether or not the account exists", async () => {
    const { server } = setup();
    await signUp(server, "asha@example.com", "resident");
    const known = await request(server).post("/api/auth/password/forgot").send({ email: "asha@example.com" });
    const unknown = await request(server).post("/api/auth/password/forgot").send({ email: "nobody@example.com" });
    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    expect(Object.keys(unknown.body)).toEqual(["expiresAt"]);
  });

  it("changes the password with the code, ends old sessions, and refuses a wrong code", async () => {
    const { server, accounts } = setup();
    const oldCookie = await signedIn(server, accounts, "asha@example.com", "resident");
    const sent = await request(server).post("/api/auth/password/forgot").send({ email: "asha@example.com" });

    const wrong = await request(server).post("/api/auth/password/reset").send({ email: "asha@example.com", code: "000000", password: "Cleanair2027" });
    expect(wrong.status).toBe(400);
    const weak = await request(server).post("/api/auth/password/reset").send({ email: "asha@example.com", code: sent.body.demoCode, password: "short" });
    expect(weak.status).toBe(400);

    const reset = await request(server)
      .post("/api/auth/password/reset")
      .send({ email: "asha@example.com", code: sent.body.demoCode, password: "Cleanair2027" });
    expect(reset.status).toBe(204);
    expect((await request(server).post("/api/auth/login").send({ email: "asha@example.com", password: PASSWORD })).status).toBe(401);
    expect((await request(server).post("/api/auth/login").send({ email: "asha@example.com", password: "Cleanair2027" })).status).toBe(200);
    expect((await request(server).get("/api/auth/me").set("Cookie", oldCookie)).status).toBe(401);
  });
});

describe("user management", () => {
  it("is refused to anyone who is not an admin", async () => {
    const { server, accounts } = setup();
    expect((await request(server).get("/api/users")).status).toBe(401);
    for (const role of ["resident", "sanitaryInspector", "contractor", "recycler"] as const) {
      const cookie = await signedIn(server, accounts, `${role}@example.com`, role);
      expect((await request(server).get("/api/users").set("Cookie", cookie)).status).toBe(403);
    }
  });

  it("lets an admin approve a pending recycler, who can then sign in, and records it in the audit log", async () => {
    const { server, accounts } = setup();
    const adminCookie = await signedIn(server, accounts, "admin@example.com", "sanitaryInspector", { isAdmin: true });
    await signUp(server, "r@example.com", "recycler");

    const pending = await request(server).get("/api/users?status=pendingApproval").set("Cookie", adminCookie);
    expect(pending.body).toHaveLength(1);
    const userId = pending.body[0].userId;

    const decided = await request(server)
      .post(`/api/users/${userId}/approval`)
      .set("Cookie", adminCookie)
      .send({ decision: "approved", reason: "Licence checked" });
    expect(decided.status).toBe(200);
    expect(decided.body.status).toBe("active");
    expect((await request(server).post("/api/auth/login").send({ email: "r@example.com", password: PASSWORD })).status).toBe(200);
    expect(accounts.audit).toContainEqual(expect.objectContaining({ action: "user.approval", targetId: userId, after: { status: "active" }, reason: "Licence checked" }));
  });

  it("lets an admin change a role and keeps the account type in step", async () => {
    const { server, accounts } = setup();
    const adminCookie = await signedIn(server, accounts, "admin@example.com", "sanitaryInspector", { isAdmin: true });
    await signedIn(server, accounts, "c@example.com", "contractor");
    const contractor = [...accounts.profiles.values()].find((profile) => profile.email === "c@example.com")!;

    const changed = await request(server).patch(`/api/users/${contractor.userId}/role`).set("Cookie", adminCookie).send({ role: "recycler" });
    expect(changed.status).toBe(200);
    expect(changed.body).toMatchObject({ role: "recycler", accountType: "partner" });
  });
});

describe("permission table", () => {
  const actor = (role: UserRole, isAdmin = false) => ({ userId: "1", role, isAdmin });

  it("gives each of the four main roles its own work", () => {
    expect(can(actor("resident"), "incident.create")).toBe(true);
    expect(can(actor("resident"), "incident.readAll")).toBe(false);
    expect(can(actor("sanitaryInspector"), "inspection.create")).toBe(true);
    expect(can(actor("sanitaryInspector"), "incident.changeStatus")).toBe(true);
    expect(can(actor("contractor"), "batch.create")).toBe(true);
    expect(can(actor("contractor"), "batch.recordOutcome")).toBe(false);
    expect(can(actor("recycler"), "batch.recordOutcome")).toBe(true);
    expect(can(actor("recycler"), "inspection.create")).toBe(false);
  });

  it("keeps user management to admins", () => {
    expect(can(actor("sanitaryInspector"), "user.manage")).toBe(false);
    expect(can(actor("sanitaryInspector", true), "user.manage")).toBe(true);
  });
});
