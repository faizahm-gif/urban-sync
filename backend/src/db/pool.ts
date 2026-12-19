import pg from "pg";

/** One shared connection pool for the whole API. The URL comes from DATABASE_URL (see backend/.env.example). */
export function createPool(connectionString: string): pg.Pool {
  return new pg.Pool({ connectionString, max: 10 });
}
