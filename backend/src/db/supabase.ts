import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type SupabaseConfig = { url: string; anonKey: string; serviceRoleKey: string };

/** The server keeps no Supabase session of its own: each user's tokens live in their cookies. */
const serverAuthOptions = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } as const;

/**
 * `anon()` makes a fresh anon-key client for one user action (sign-up, sign-in, verify, refresh), so no session
 * held by one request can leak into another. `admin` uses the service role key: Auth admin calls and Storage.
 * Backend only: neither key ever reaches the browser.
 */
export function createSupabaseClients({ url, anonKey, serviceRoleKey }: SupabaseConfig): {
  anon: () => SupabaseClient;
  admin: SupabaseClient;
} {
  return {
    anon: () => createClient(url, anonKey, { auth: serverAuthOptions }),
    admin: createClient(url, serviceRoleKey, { auth: serverAuthOptions }),
  };
}

/** Reads the Supabase settings from the environment, or null (with the missing names) when any is unset. */
export function readSupabaseConfig(env: NodeJS.ProcessEnv): { config: SupabaseConfig | null; missing: string[] } {
  const url = env.SUPABASE_URL?.trim() ?? "";
  const anonKey = env.SUPABASE_ANON_KEY?.trim() ?? "";
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const missing = Object.entries({ SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  return { config: missing.length ? null : { url, anonKey, serviceRoleKey }, missing };
}
