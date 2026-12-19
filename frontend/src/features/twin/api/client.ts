/**
 * Typed Serverpod client for the web app.
 *
 * Request shape, from serverpod_client 4.2 (serverpod_client_shared.dart):
 *   POST {serverUrl}{endpoint}/{method}
 *   body: JSON object of the method's arguments, by parameter name
 *   header `authorization`: the auth key, when signed in (no sign-in yet; see P02)
 *   200 → JSON result. Anything else → a serialized exception or an error.
 *
 * The server is the source of truth for records, rules and permissions. The client only
 * moves data.
 */
import { ENDPOINT_SCHEMA, EXCEPTION_NAMES, type EndpointMethods } from './generated';
import { decodeValue, encodeValue, WireError } from './wire';

export const SERVER_URL: string = normalizeBase(import.meta.env.VITE_SERVER_URL ?? 'http://localhost:8080/');

function normalizeBase(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

/** An error the server raised deliberately (InvalidInputException, NotFoundException). */
export class ServerError extends Error {
  constructor(
    readonly kind: string,
    message: string,
    readonly field?: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

/** The server could not be reached or did not answer in time. */
export class NetworkError extends Error {}

export interface ClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  authKey?: () => string | null;
  fetchImpl?: typeof fetch;
}

type Schema = typeof ENDPOINT_SCHEMA;

export function createClient(options: ClientOptions = {}): EndpointMethods {
  const base = normalizeBase(options.baseUrl ?? SERVER_URL);
  const timeoutMs = options.timeoutMs ?? 15_000;
  const doFetch = options.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a));

  async function call(endpoint: string, method: string, args: Record<string, unknown> = {}) {
    const spec = (ENDPOINT_SCHEMA as Record<string, Record<string, { returns: string; params: Record<string, string> }>>)[endpoint]?.[method];
    if (!spec) throw new Error(`Unknown endpoint ${endpoint}.${method}`);
    const body: Record<string, unknown> = {};
    for (const [name, type] of Object.entries(spec.params)) {
      const v = args[name];
      if (v !== undefined && v !== null) body[name] = encodeValue(type, v);
    }
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    const key = options.authKey?.();
    if (key) headers.authorization = key;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await doFetch(`${base}${endpoint}/${method}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (e) {
      throw new NetworkError(controller.signal.aborted ? 'The server did not answer in time.' : `Cannot reach the server at ${base}. ${(e as Error).message}`);
    } finally {
      clearTimeout(timer);
    }

    const text = await response.text();
    if (response.status !== 200) throw toServerError(text, response.status);
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        throw new WireError(`${endpoint}.${method} returned invalid JSON.`);
      }
    }
    return decodeValue(spec.returns, json, `${endpoint}.${method}`);
  }

  const api = {} as Record<string, Record<string, (args?: Record<string, unknown>) => Promise<unknown>>>;
  for (const [endpoint, methods] of Object.entries(ENDPOINT_SCHEMA as Schema)) {
    api[endpoint] = {};
    for (const method of Object.keys(methods)) {
      api[endpoint][method] = (args) => call(endpoint, method, args);
    }
  }
  return api as unknown as EndpointMethods;
}

function toServerError(text: string, status: number): Error {
  try {
    const data = JSON.parse(text) as { __className__?: string; className?: string; data?: unknown; message?: string; field?: string };
    const tagged = data.__className__ ? data : (data.data as typeof data | undefined);
    const kind = (tagged?.__className__ ?? data.className ?? '').replace(/^urban_sync\./, '');
    if (tagged && EXCEPTION_NAMES.has(kind)) return new ServerError(kind, tagged.message ?? kind, tagged.field ?? undefined, status);
  } catch {
    // not JSON
  }
  if (status === 401 || status === 403) return new ServerError('NotAuthorized', 'You are not allowed to do that.', undefined, status);
  return new ServerError('ServerFailure', `The server returned ${status}.`, undefined, status);
}

/** The one client the app uses. */
export const api = createClient();
