import type pg from "pg";
import type { SignUpBody } from "./account-schemas.js";
import type { AccountStatus, AccountType, UserRole } from "./roles.js";

/** One row of `profiles` (migration 002), in API names. Passwords are never here: Supabase Auth holds them. */
export type Profile = {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  languageCode: SignUpBody["languageCode"];
  area: string;
  employeeId: string;
  organisation: string;
  accountType: AccountType;
  role: UserRole;
  isAdmin: boolean;
  status: AccountStatus;
  createdAt: string;
};

export type NewProfile = Omit<SignUpBody, "password"> & { userId: string; status: AccountStatus };

/** Whether an email has an auth user, and whether that user finished sign-up (has a profile). */
export type AccountState = { kind: "none" } | { kind: "incomplete"; userId: string } | { kind: "complete" };

export type AuditEntry = { actorId: string; action: string; before: unknown; after: unknown; reason: string };

/**
 * The `profiles` and `audit_logs` tables. These queries run as the table owner, outside row level security,
 * because each is work no user may do directly; the account service checks who is asking first.
 */
export type ProfileStore = {
  accountState(email: string): Promise<AccountState>;
  /** Inserts the profile; resolves false when the user already has one. */
  insert(profile: NewProfile): Promise<boolean>;
  findById(userId: string): Promise<Profile | null>;
  /** The profile behind a Supabase session, or null when that session has ended (signed out, or reset). */
  findBySession(userId: string, sessionId: string): Promise<Profile | null>;
  list(filter: { status?: AccountStatus }): Promise<Profile[]>;
  /** Applies the change and writes the audit row in one transaction. Resolves null when no such user. */
  update(userId: string, change: Partial<Pick<Profile, "status" | "role" | "accountType">>, audit: AuditEntry): Promise<Profile | null>;
};

const columns = `id, email, full_name, phone_number, language_code, area, employee_id, organisation,
  account_type, role, is_admin, status, created_at`;

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  phone_number: string;
  language_code: Profile["languageCode"];
  area: string;
  employee_id: string;
  organisation: string;
  account_type: AccountType;
  role: UserRole;
  is_admin: boolean;
  status: AccountStatus;
  created_at: Date;
};

function toProfile(row: ProfileRow): Profile {
  return {
    userId: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone_number,
    languageCode: row.language_code,
    area: row.area,
    employeeId: row.employee_id,
    organisation: row.organisation,
    accountType: row.account_type,
    role: row.role,
    isAdmin: row.is_admin,
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createProfileStore(pool: pg.Pool): ProfileStore {
  return {
    async accountState(email) {
      const { rows } = await pool.query<{ id: string; has_profile: boolean }>(
        `SELECT u.id, (p.id IS NOT NULL) AS has_profile
         FROM auth.users u LEFT JOIN profiles p ON p.id = u.id
         WHERE lower(u.email) = lower($1)`,
        [email],
      );
      if (!rows[0]) return { kind: "none" };
      return rows[0].has_profile ? { kind: "complete" } : { kind: "incomplete", userId: rows[0].id };
    },

    async insert(profile) {
      const { rowCount } = await pool.query(
        `INSERT INTO profiles (id, email, full_name, phone_number, language_code, area, employee_id, organisation, account_type, role, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT DO NOTHING`,
        [
          profile.userId,
          profile.email,
          profile.fullName,
          profile.phone,
          profile.languageCode,
          profile.area,
          profile.employeeId,
          profile.organisation,
          profile.accountType,
          profile.role,
          profile.status,
        ],
      );
      return rowCount === 1;
    },

    async findById(userId) {
      if (!UUID.test(userId)) return null;
      const { rows } = await pool.query<ProfileRow>(`SELECT ${columns} FROM profiles WHERE id = $1`, [userId]);
      return rows[0] ? toProfile(rows[0]) : null;
    },

    async findBySession(userId, sessionId) {
      if (!UUID.test(userId) || !UUID.test(sessionId)) return null;
      const { rows } = await pool.query<ProfileRow>(
        `SELECT ${columns} FROM profiles
         WHERE id = $1 AND EXISTS (SELECT 1 FROM auth.sessions s WHERE s.id = $2 AND s.user_id = $1)`,
        [userId, sessionId],
      );
      return rows[0] ? toProfile(rows[0]) : null;
    },

    async list({ status }) {
      const { rows } = await pool.query<ProfileRow>(
        `SELECT ${columns} FROM profiles WHERE $1::text IS NULL OR status = $1 ORDER BY created_at DESC`,
        [status ?? null],
      );
      return rows.map(toProfile);
    },

    async update(userId, change, audit) {
      if (!UUID.test(userId)) return null;
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query<ProfileRow>(
          `UPDATE profiles
           SET status = coalesce($2, status), role = coalesce($3, role), account_type = coalesce($4, account_type)
           WHERE id = $1 RETURNING ${columns}`,
          [userId, change.status ?? null, change.role ?? null, change.accountType ?? null],
        );
        if (!rows[0]) {
          await client.query("ROLLBACK");
          return null;
        }
        await client.query(
          "INSERT INTO audit_logs (actor_id, action, target_id, before, after, reason) VALUES ($1, $2, $3, $4, $5, $6)",
          [audit.actorId, audit.action, userId, JSON.stringify(audit.before), JSON.stringify(audit.after), audit.reason],
        );
        await client.query("COMMIT");
        return toProfile(rows[0]);
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
