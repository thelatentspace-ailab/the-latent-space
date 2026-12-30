/**
 * Turns the raw BMTC GTFS feed (about 440 MB of CSV) into compact JSON the app can serve from a CDN.
 *
 *   npm run gtfs:build -- ./gtfs-raw
 *
 * Why it compresses so well: in this feed every trip of a pattern follows the same relative timing curve, so a trip
 * needs only a start time and a duration. The script measures the worst timing error that assumption causes and
 * stops if a future feed breaks it.
 */
import { createReadStream, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { encode } from '../lib/geo/polyline';
import type { BBox, GraphFile, PatternRow, RouteRow, ServiceType, ShapesIndex, StopsFile } from '../lib/gtfs/types';

const IN = resolve(process.argv[2] ?? 'gtfs-raw');
const OUT = resolve(process.argv[3] ?? 'public/data');
const CHUNK = 64;
const SIMPLIFY_M = 6;
const MAX_TIMING_ERROR_S = 60;

/* ---------- CSV ---------- */
function split(line: string): string[] {
  if (!line.includes('"')) return line.split(',');
  const out: string[] = []; let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur); return out;
}
/** Streams a GTFS file, handing over only the named columns. Files are too big to load whole. */
async function rows(file: string, cols: string[], fn: (...v: string[]) => void) {
  const rl = createInterface({ input: createReadStream(join(IN, file)), crlfDelay: Infinity });
  let idx: number[] | null = null;
  for await (const raw of rl) {
    if (!idx) {
      const head = split(raw.replace(/^\uFEFF/, ''));
      idx = cols.map(c => head.indexOf(c));
      const missing = cols.filter((_, i) => idx![i] < 0);
      if (missing.length) throw new Error(`${file} has no column ${missing.join(', ')}`);
    } else if (raw) { const v = split(raw); fn(...idx.map(i => v[i] ?? '')); }
  }
}
const seconds = (t: string) => { const [h, m, s] = t.split(':'); return +h * 3600 + +m * 60 + +s; };
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/* ---------- Geometry ---------- */
const M_LAT = 110574, M_LNG = 111320 * Math.cos(12.97 * Math.PI / 180);
const metres = (a: number[], b: number[]) => Math.hypot((b[0] - a[0]) * M_LNG, (b[1] - a[1]) * M_LAT);
/** Douglas-Peucker. Returns the indexes to keep. */
function simplify(p: [number, number][], tol: number): number[] {
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const ax = p[a][0] * M_LNG, ay = p[a][1] * M_LAT, dx = p[b][0] * M_LNG - ax, dy = p[b][1] * M_LAT - ay, len2 = dx * dx + dy * dy;
    let worst = tol, at = -1;
    for (let i = a + 1; i < b; i++) {
      const x = p[i][0] * M_LNG - ax, y = p[i][1] * M_LAT - ay, t = len2 ? Math.max(0, Math.min(1, (x * dx + y * dy) / len2)) : 0;
      const d = Math.hypot(x - t * dx, y - t * dy);
      if (d > worst) { worst = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return [...keep.keys()].filter(i => keep[i]);
}
/** Interleaves the bits of x and y so patterns that are near each other land in the same chunk. */
const morton = (x: number, y: number) => { let z = 0; for (let i = 0; i < 15; i++) z += ((x >> i) & 1) * 2 ** (2 * i) + ((y >> i) & 1) * 2 ** (2 * i + 1); return z; };

function serviceType(no: string, desc: string): ServiceType {
  if (/^KIA/i.test(no)) return 'airport';
  if (/^MF/i.test(no)) return 'feeder';
  if (/(^|; )Vajra/.test(desc)) return 'vajra';
  if (/Vayu Vajra/.test(desc)) return 'airport';
  return 'ordinary';
}
const TYPES: ServiceType[] = ['ordinary', 'vajra', 'airport', 'feeder'];
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

async function main() {
  if (!existsSync(join(IN, 'stop_times.txt'))) throw new Error(`No GTFS files in ${IN}. See README.md, step 1.`);
  const t0 = Date.now();

  // Stops
  const names: string[] = [], nameAt = new Map<string, number>(), stopAt = new Map<string, number>();
  const stops: StopsFile['stops'] = [];
  await rows('stops.txt', ['stop_id', 'stop_name', 'stop_lat', 'stop_lon'], (id, name, lat, lng) => {
    const n = tidy(name); if (!nameAt.has(n)) { nameAt.set(n, names.length); names.push(n); }
    stopAt.set(id, stops.length); stops.push([nameAt.get(n)!, Math.round(+lat * 1e5), Math.round(+lng * 1e5)]);
  });

  // Weekly calendars. Date ranges aren't kept: the feed covers a year from its build date.
  const services: number[] = [], serviceAt = new Map<string, number>();
  await rows('calendar.txt', ['service_id', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], (id, ...d) => {
    serviceAt.set(id, services.length); services.push(d.reduce((m, v, i) => m | (v === '1' ? 1 << i : 0), 0));
  });

  const routeInfo = new Map<string, { no: string; a: string; b: string; type: ServiceType }>();
  await rows('routes.txt', ['route_id', 'route_short_name', 'route_long_name', 'route_desc'], (id, no, long, desc) => {
    const [a, b] = long.split('⇔').map(tidy);
    routeInfo.set(id, { no: tidy(no), a: a ?? '', b: b ?? a ?? '', type: serviceType(no, desc) });
  });

  // One shape = one stop sequence = one route in this feed; that unit is called a pattern from here on.
  interface Pattern { route: string; stops: number[]; dist: number[]; curve: number[] | null; trips: [number, number, number][]; shape: [number, number, number][] }
  const patterns = new Map<string, Pattern>(), tripInfo = new Map<string, { shape: string; service: number }>();
  await rows('trips.txt', ['trip_id', 'route_id', 'service_id', 'shape_id'], (id, route, service, shape) => {
    const s = serviceAt.get(service); if (s === undefined || !routeInfo.has(route) || !shape) return;
    tripInfo.set(id, { shape, service: s });
    if (!patterns.has(shape)) patterns.set(shape, { route, stops: [], dist: [], curve: null, trips: [], shape: [] });
  });

  let worst = 0, skipped = 0, cur = '', buf: [number, number, number][] = [];
  const flush = () => {
    const trip = tripInfo.get(cur); if (!trip || buf.length < 2) { if (cur) skipped++; return; }
    const p = patterns.get(trip.shape)!, start = buf[0][0], dur = buf[buf.length - 1][0] - start;
    if (dur <= 0) { skipped++; return; }
    const seq = buf.map(b => b[1]), curve = buf.map(b => (b[0] - start) / dur);
    if (!p.curve) { p.stops = seq; p.dist = buf.map(b => b[2]); p.curve = curve; }
    else if (p.stops.length !== seq.length || p.stops.some((s, i) => s !== seq[i])) throw new Error(`Shape ${trip.shape} has two stop sequences; the pattern model no longer fits this feed.`);
    else curve.forEach((c, i) => { worst = Math.max(worst, Math.abs(c - p.curve![i]) * dur); });
    p.trips.push([start, dur, trip.service]);
  };
  await rows('stop_times.txt', ['trip_id', 'arrival_time', 'stop_id', 'shape_dist_traveled'], (trip, time, stop, dist) => {
    if (trip !== cur) { flush(); cur = trip; buf = []; }
    const s = stopAt.get(stop); if (s !== undefined && time) buf.push([seconds(time), s, +dist]);
  });
  flush();
  if (worst > MAX_TIMING_ERROR_S) throw new Error(`Timing curves differ by up to ${Math.round(worst)} s within a pattern; store them per trip instead.`);

  await rows('shapes.txt', ['shape_id', 'shape_pt_lat', 'shape_pt_lon', 'shape_dist_traveled'], (id, lat, lng, dist) => {
    patterns.get(id)?.shape.push([+lng, +lat, +dist]);
  });

  // Simplify each shape, carrying stop distances across so stops stay exactly where they were.
  const built = [...patterns.values()].filter(p => p.trips.length && p.shape.length > 1).map(p => {
    const kept = simplify(p.shape.map(s => [s[0], s[1]]), SIMPLIFY_M).map(i => p.shape[i]);
    const along = [0]; for (let i = 1; i < kept.length; i++) along.push(along[i - 1] + metres(kept[i - 1], kept[i]));
    let k = 0;
    const d = p.dist.map(x => {
      while (k < kept.length - 2 && kept[k + 1][2] < x) k++;
      const span = kept[k + 1][2] - kept[k][2], f = span ? Math.max(0, Math.min(1, (x - kept[k][2]) / span)) : 0;
      return Math.round(along[k] + (along[k + 1] - along[k]) * f);
    });
    for (let i = 1; i < d.length; i++) d[i] = Math.max(d[i], d[i - 1]);
    const lngs = kept.map(s => s[0]), lats = kept.map(s => s[1]);
    const box: BBox = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
    return { ...p, kept, d, box, km: p.dist.map(x => x / 1000) };
  });
  const cell = (v: number, lo: number) => Math.max(0, Math.min(32767, Math.round((v - lo) * 20000)));
  built.sort((a, b) => morton(cell((a.box[0] + a.box[2]) / 2, 77), cell((a.box[1] + a.box[3]) / 2, 12.4)) - morton(cell((b.box[0] + b.box[2]) / 2, 77), cell((b.box[1] + b.box[3]) / 2, 12.4)));

  const routes: RouteRow[] = [], routeAt = new Map<string, number>();
  built.forEach((p, id) => {
    let r = routeAt.get(p.route);
    if (r === undefined) { const i = routeInfo.get(p.route)!; r = routes.length; routeAt.set(p.route, r); routes.push([i.no, i.a, i.b, TYPES.indexOf(i.type), []]); }
    routes[r][4].push(id);
  });

  // Fares: the feed prices 3.5 million stop pairs. Reduce them to a typical fare per km for each kind of service.
  const kmBetween = new Map<string, Map<string, number>>(), stopIds = [...stopAt.keys()];
  for (const p of built) { let m = kmBetween.get(p.route); if (!m) kmBetween.set(p.route, m = new Map()); p.stops.forEach((s, i) => { const id = stopIds[s]; if (!m!.has(id)) m!.set(id, p.km[i]); }); }
  const price = new Map<string, number>(); await rows('fare_attributes.txt', ['fare_id', 'price'], (id, p) => { price.set(id, +p); });
  const bins = Object.fromEntries(TYPES.map(t => [t, [] as number[][]])) as Record<ServiceType, number[][]>;
  await rows('fare_rules.txt', ['fare_id', 'route_id', 'origin_id', 'destination_id'], (fare, route, from, to) => {
    const m = kmBetween.get(route), a = m?.get(from), b = m?.get(to), info = routeInfo.get(route), rs = price.get(fare);
    if (a === undefined || b === undefined || !info || !rs) return;
    const km = Math.floor(Math.abs(b - a)), list = bins[info.type]; (list[km] ??= []).push(rs);
  });
  const fares = Object.fromEntries(TYPES.map(t => {
    const out: number[] = []; let prev = 0;
    for (let km = 0; km < Math.min(100, bins[t].length); km++) { const b = bins[t][km]; prev = Math.max(prev, b && b.length >= 5 ? Math.round(median(b)) : prev); out.push(prev); }
    return [t, out];
  })) as Record<ServiceType, number[]>;

  /* ---------- Write ---------- */
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(join(OUT, 'chunks'), { recursive: true });
  const save = (name: string, data: unknown) => writeFileSync(join(OUT, name), JSON.stringify(data));
  const chunks: BBox[] = [];
  for (let i = 0; i < built.length; i += CHUNK) {
    const part = built.slice(i, i + CHUNK);
    chunks.push([Math.min(...part.map(p => p.box[0])), Math.min(...part.map(p => p.box[1])), Math.max(...part.map(p => p.box[2])), Math.max(...part.map(p => p.box[3]))].map(v => Math.round(v * 1e4) / 1e4) as BBox);
    save(`chunks/${i / CHUNK}.json`, part.map((p): PatternRow => ({
      r: routeAt.get(p.route)!, p: encode(p.kept.map(k => [k[0], k[1]])), s: p.stops, d: p.d, c: p.curve!.map(c => Math.round(c * 1e5)), t: p.trips.sort((a, b) => a[0] - b[0]).flat(),
    })));
  }
  let feedVersion = ''; await rows('feed_info.txt', ['feed_version'], v => { feedVersion = v; });
  const trips = built.reduce((n, p) => n + p.trips.length, 0);
  const index: ShapesIndex = { feedVersion, chunkSize: CHUNK, chunks, services, fares, counts: { routes: routes.length, patterns: built.length, trips, stops: stops.length } };
  const graph: GraphFile = { patterns: built.map(p => {
    const dur = median(p.trips.map(t => t[1])) / 60;
    return [routeAt.get(p.route)!, p.stops, p.curve!.map(c => Math.round(c * dur * 10)), p.trips.filter(t => services[t[2]] & 0b100).length];
  }) };
  save('stops.json', { names, stops } satisfies StopsFile); save('routes.json', routes); save('shapes-index.json', index); save('graph-adjacency.json', graph);

  const size = (d: string): number => readdirSync(d, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0);
  console.log(`Feed ${feedVersion}: ${routes.length} routes, ${built.length} patterns, ${trips} trips, ${stops.length} stops`);
  console.log(`Worst timing error from compression: ${worst.toFixed(2)} s. Trips skipped: ${skipped}`);
  console.log(`Wrote ${(size(OUT) / 1e6).toFixed(1)} MB to ${OUT} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
main().catch(e => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
