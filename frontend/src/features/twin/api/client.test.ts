import { describe, expect, it, vi } from 'vitest';
import { createClient, NetworkError, ServerError } from './client';
import { decodeValue, encodeValue, parseEwktPoint } from './wire';

// Response bodies captured from the local Serverpod 4.2 server (P01 demo fixtures).
const INCIDENTS = `[{"__className__":"Incident","incidentId":4,"reporterId":1,"description":"Caller reported debris on a lane, location not yet pinned.","reportSource":"voice","status":"submitted","createdAt":"2026-12-03T01:00:00.000Z","updatedAt":"2026-12-03T01:00:00.000Z"},{"__className__":"Incident","incidentId":3,"reporterId":3,"description":"Mixed demolition debris raising dust near a site gate.","location":"SRID=4326;POINT(78.449 17.5175)","accuracyMetres":5.0,"locationSource":"manualPin","reportSource":"app","status":"actionInProgress","category":"mixedCd","createdAt":"2026-12-01T12:00:00.000Z","updatedAt":"2026-12-02T15:00:00.000Z"}]`;
const SUMMARY = `{"__className__":"AnalyticsSummary","incidentCount":4,"incidentsByStatus":[{"k":"submitted","v":2},{"k":"underReview","v":1}],"medianTriageMinutes":60.0,"taskCount":2,"tasksByStatus":[{"k":"inProgress","v":1}],"verifiedMatchCount":1,"materialByState":[{"k":"listed","v":4.5}],"materialUnit":"t","isDemoData":true,"generatedAt":"2026-12-19T14:31:24.068436Z"}`;
const NOT_FOUND = `{"className":"NotFoundException","data":{"__className__":"NotFoundException","message":"Incident 999 was not found."}}`;

function fakeFetch(status: number, body: string) {
  return vi.fn(async () => new Response(body, { status })) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
}

describe('wire codec', () => {
  it('parses EWKT points', () => {
    expect(parseEwktPoint('SRID=4326;POINT(78.449 17.5175)')).toEqual({ latitude: 17.5175, longitude: 78.449 });
    expect(parseEwktPoint('POINT(1 2)')).toEqual({ latitude: 2, longitude: 1 });
    expect(parseEwktPoint('LINESTRING(1 2, 3 4)')).toBeNull();
  });

  it('decodes models: strips class tags, keeps optional fields absent', () => {
    const list = decodeValue('List<Incident>', JSON.parse(INCIDENTS)) as Record<string, unknown>[];
    expect(list[0]).not.toHaveProperty('__className__');
    expect(list[0]).not.toHaveProperty('location');
    expect(list[1]!.location).toEqual({ latitude: 17.5175, longitude: 78.449 });
    expect(list[1]!.category).toBe('mixedCd');
  });

  it('decodes enum-keyed maps sent as {k, v} lists', () => {
    const s = decodeValue('AnalyticsSummary', JSON.parse(SUMMARY)) as { incidentsByStatus: Record<string, number> };
    expect(s.incidentsByStatus).toEqual({ submitted: 2, underReview: 1 });
  });

  it('rejects data that does not match the schema', () => {
    expect(() => decodeValue('Incident', { incidentId: 'x' })).toThrow(/Incident|incidentId/);
    expect(() => decodeValue('List<Incident>', {})).toThrow(/list/);
  });

  it('encodes models with class tags and points as EWKT', () => {
    expect(
      encodeValue('NewIncident', {
        description: 'Debris',
        location: { latitude: 17.5, longitude: 78.4 },
        reportSource: 'app',
      }),
    ).toEqual({ __className__: 'NewIncident', description: 'Debris', location: 'SRID=4326;POINT(78.4 17.5)', reportSource: 'app' });
  });
});

describe('createClient', () => {
  it('POSTs named arguments to {endpoint}/{method} and decodes the result', async () => {
    const f = fakeFetch(200, INCIDENTS);
    const api = createClient({ baseUrl: 'http://server.test', fetchImpl: f });
    const list = await api.incident.list({ status: 'submitted', limit: 10 });
    expect(list).toHaveLength(2);
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://server.test/incident/list');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ status: 'submitted', limit: 10 });
  });

  it('sends the auth key when one is available', async () => {
    const f = fakeFetch(200, SUMMARY);
    const api = createClient({ baseUrl: 'http://server.test/', fetchImpl: f, authKey: () => 'key-1' });
    await api.analytics.summary();
    const init = f.mock.calls[0]![1] as RequestInit;
    expect((init.headers as Record<string, string>).authorization).toBe('key-1');
  });

  it('turns serialized server exceptions into ServerError', async () => {
    const api = createClient({ baseUrl: 'http://server.test/', fetchImpl: fakeFetch(400, NOT_FOUND) });
    const err = await api.incident.get({ incidentId: 999 }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ServerError);
    expect(err).toMatchObject({ kind: 'NotFoundException', message: 'Incident 999 was not found.', status: 400 });
  });

  it('reports unreachable servers as NetworkError', async () => {
    const f = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;
    const api = createClient({ baseUrl: 'http://server.test/', fetchImpl: f });
    await expect(api.facility.list()).rejects.toBeInstanceOf(NetworkError);
  });
});
