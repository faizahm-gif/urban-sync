/**
 * Makes an existing GHMC account an active admin, so someone can approve the first staff and partner accounts.
 * Sign up through the app first, then run: npm run make-admin -- name@example.com
 */
import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
const databaseUrl = process.env.DATABASE_URL?.trim();
if (!email || !databaseUrl) {
  console.error("Usage: npm run make-admin -- name@example.com (with DATABASE_URL set in backend/.env)");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query<{ id: string; account_type: string; is_admin: boolean; status: string }>(
    "SELECT id, account_type, is_admin, status FROM profiles WHERE lower(email) = $1 FOR UPDATE",
    [email],
  );
  const user = rows[0];
  if (!user) throw new Error(`No account for ${email}. Sign up in the app first, and finish the Review step.`);
  if (user.account_type !== "ghmc") throw new Error("Only a GHMC account can be an admin.");
  await client.query("UPDATE profiles SET is_admin = true, status = 'active' WHERE id = $1", [user.id]);
  await client.query(
    "INSERT INTO audit_logs (actor_id, action, target_id, before, after) VALUES ('script:make-admin', 'user.makeAdmin', $1, $2, $3)",
    [user.id, JSON.stringify({ isAdmin: user.is_admin, status: user.status }), JSON.stringify({ isAdmin: true, status: "active" })],
  );
  await client.query("COMMIT");
  console.log(`${email} is now an active admin.`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
