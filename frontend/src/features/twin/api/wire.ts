/**
 * Serverpod wire format, matching serverpod_serialization 4.2 as read from the package
 * source:
 *   - Models are JSON objects tagged with "__className__". The tag is stripped on decode
 *     and added on encode.
 *   - Enums are sent by name (every model here uses `serialized: byName`).
 *   - DateTime values are ISO-8601 UTC strings. They are kept as strings.
 *   - GeographyPoint is decoded from EWKT ("SRID=4326;POINT(lon lat)") or from a
 *     {latitude, longitude} map, and encoded as EWKT.
 *   - A Map with String keys is a JSON object. Any other key type is a list of
 *     {k, v} pairs.
 *   - Errors: non-200 responses may carry a serialized exception
 *     ({__className__: 'InvalidInputException', message, field}).
 *
 * The schema comes from src/api/generated.ts, which is generated from the server.
 */
import { ENUM_NAMES, MODEL_SCHEMA, type GeoPoint } from './generated';

interface TypeNode {
  t: string;
  nullable: boolean;
  args: TypeNode[];
}

const cache = new Map<string, TypeNode>();

export function parseType(raw: string): TypeNode {
  const hit = cache.get(raw);
  if (hit) return hit;
  let s = raw.trim();
  let nullable = false;
  if (s.endsWith('?')) {
    nullable = true;
    s = s.slice(0, -1);
  }
  let node: TypeNode;
  const lt = s.indexOf('<');
  if (lt > 0 && s.endsWith('>')) {
    const inner = s.slice(lt + 1, -1);
    const parts: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of inner) {
      if (ch === '<') depth++;
      if (ch === '>') depth--;
      if (ch === ',' && depth === 0) {
        parts.push(cur);
        cur = '';
      } else cur += ch;
    }
    parts.push(cur);
    node = { t: s.slice(0, lt), nullable, args: parts.map(parseType) };
  } else node = { t: s, nullable, args: [] };
  cache.set(raw, node);
  return node;
}

export class WireError extends Error {}

function fail(path: string, expected: string, got: unknown): never {
  throw new WireError(`Unexpected server data at ${path}: expected ${expected}, got ${JSON.stringify(got)?.slice(0, 80)}`);
}

/** Parses "SRID=4326;POINT(lon lat)" or "POINT(lon lat)". */
export function parseEwktPoint(s: string): GeoPoint | null {
  const m = s.match(/POINT\s*\(\s*(-?[\d.eE+-]+)\s+(-?[\d.eE+-]+)\s*\)/i);
  if (!m) return null;
  const longitude = Number(m[1]);
  const latitude = Number(m[2]);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  return { latitude, longitude };
}

export function toEwkt(p: GeoPoint): string {
  return `SRID=4326;POINT(${p.longitude} ${p.latitude})`;
}

export function decodeValue(type: string | TypeNode, value: unknown, path = '$'): unknown {
  const node = typeof type === 'string' ? parseType(type) : type;
  if (value === null || value === undefined) {
    if (node.nullable || node.t === 'void') return null;
    return fail(path, node.t, value);
  }
  switch (node.t) {
    case 'void':
      return null;
    case 'int':
    case 'double':
    case 'num':
      if (typeof value !== 'number') fail(path, 'number', value);
      return value;
    case 'String':
    case 'Uri':
      if (typeof value !== 'string') fail(path, 'string', value);
      return value;
    case 'bool':
      if (typeof value !== 'boolean') fail(path, 'boolean', value);
      return value;
    case 'DateTime':
      if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) fail(path, 'ISO date', value);
      return value;
    case 'GeographyPoint': {
      if (typeof value === 'string') return parseEwktPoint(value) ?? fail(path, 'EWKT point', value);
      if (typeof value === 'object') {
        const v = value as Record<string, unknown>;
        if (typeof v.latitude === 'number' && typeof v.longitude === 'number') return { latitude: v.latitude, longitude: v.longitude };
      }
      return fail(path, 'GeographyPoint', value);
    }
    case 'List':
    case 'Set':
      if (!Array.isArray(value)) fail(path, 'list', value);
      return value.map((item, i) => decodeValue(node.args[0]!, item, `${path}[${i}]`));
    case 'Map': {
      const [k, v] = node.args as [TypeNode, TypeNode];
      const out: Record<string, unknown> = {};
      if (Array.isArray(value)) {
        for (const [i, entry] of value.entries()) {
          const e = entry as { k?: unknown; v?: unknown };
          const key = decodeValue(k, e?.k, `${path}[${i}].k`);
          out[String(key)] = decodeValue(v, e?.v, `${path}[${i}].v`);
        }
      } else if (typeof value === 'object') {
        for (const [key, val] of Object.entries(value)) {
          decodeValue(k, key, `${path}.<key>`);
          out[key] = decodeValue(v, val, `${path}.${key}`);
        }
      } else fail(path, 'map', value);
      return out;
    }
  }
  if (ENUM_NAMES.has(node.t)) {
    if (typeof value !== 'string') fail(path, `${node.t} name`, value);
    return value;
  }
  const schema = MODEL_SCHEMA[node.t];
  if (schema) {
    if (typeof value !== 'object' || Array.isArray(value)) fail(path, node.t, value);
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [field, ftype] of Object.entries(schema)) {
      const decoded = decodeValue(ftype, src[field], `${path}.${field}`);
      if (decoded !== null) out[field] = decoded;
    }
    return out;
  }
  throw new WireError(`No schema for type ${node.t}`);
}

export function encodeValue(type: string | TypeNode, value: unknown): unknown {
  const node = typeof type === 'string' ? parseType(type) : type;
  if (value === null || value === undefined) return null;
  switch (node.t) {
    case 'GeographyPoint':
      return toEwkt(value as GeoPoint);
    case 'List':
    case 'Set':
      return (value as unknown[]).map((v) => encodeValue(node.args[0]!, v));
    case 'Map': {
      const [k, v] = node.args as [TypeNode, TypeNode];
      const entries = Object.entries(value as Record<string, unknown>);
      if (k.t === 'String') return Object.fromEntries(entries.map(([key, val]) => [key, encodeValue(v, val)]));
      return entries.map(([key, val]) => ({ k: encodeValue(k, k.t === 'int' ? Number(key) : key), v: encodeValue(v, val) }));
    }
  }
  const schema = MODEL_SCHEMA[node.t];
  if (schema) {
    const src = value as Record<string, unknown>;
    const out: Record<string, unknown> = { __className__: node.t };
    for (const [field, ftype] of Object.entries(schema)) {
      if (src[field] !== undefined && src[field] !== null) out[field] = encodeValue(ftype, src[field]);
    }
    return out;
  }
  return value;
}
