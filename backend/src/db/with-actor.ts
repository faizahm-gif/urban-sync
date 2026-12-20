import type pg from "pg";

/**
 * Runs `work` in one transaction as Postgres role `authenticated`, with `auth.uid()` returning `userId`.
 * Row level security then applies to every query inside, on top of the service's own checks (supabase.md section 10).
 * Queries outside this helper run as the table owner and bypass RLS: keep those for work no user may do directly.
 */
export async function withActor<T>(pool: pg.Pool, userId: string, work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL ROLE authenticated");
    await client.query("SELECT set_config('request.jwt.claims', json_build_object('sub', $1::text, 'role', 'authenticated')::text, true)", [
      userId,
    ]);
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
