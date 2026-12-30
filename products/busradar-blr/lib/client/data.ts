import { boxesMeet, inBox, makePattern, type Pattern } from '../geo/snapAndInterpolate';
import type { BBox, BusesResponse, GraphFile, PatternRow, RadarBus, RouteRow, ShapesIndex, StopsFile } from '../gtfs/types';
import { buildGraph, buildPlaces, type Graph, type NamedPlace } from '../routing/routeFinder';
import { busFromClock, runningTrips } from '../schedule';
import { BASE } from './base';

/** Static files are fetched once and shared. A failed fetch is forgotten, so the next call tries again. */
const files = new Map<string, Promise<unknown>>();
function file<T>(name: string): Promise<T> {
  let p = files.get(name) as Promise<T> | undefined;
  if (!p) { p = fetch(`${BASE}/data/${name}`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json() as Promise<T>; }); files.set(name, p); p.catch(() => files.delete(name)); }
  return p;
}
export const loadStops = () => file<StopsFile>('stops.json');
export const loadRoutes = () => file<RouteRow[]>('routes.json');
export const loadInfo = () => file<ShapesIndex>('shapes-index.json');

const patterns = new Map<number, Pattern>();
async function loadChunk(c: number, size: number) {
  const rows = await file<PatternRow[]>(`chunks/${c}.json`);
  rows.forEach((row, i) => { const id = c * size + i; if (!patterns.has(id)) patterns.set(id, makePattern(id, row)); });
}
export const knownPattern = (id: number) => patterns.get(id);
export async function loadPattern(id: number): Promise<Pattern | undefined> {
  if (!patterns.has(id)) { const { chunkSize } = await loadInfo(); await loadChunk(Math.floor(id / chunkSize), chunkSize); }
  return patterns.get(id);
}

let graph: Promise<{ graph: Graph; places: NamedPlace[] }> | null = null;
/** Only needed once someone searches, so it isn't part of the first load. */
export function loadSearch() {
  graph ??= Promise.all([file<GraphFile>('graph-adjacency.json'), loadRoutes(), loadStops(), loadInfo()]).then(([g, r, s, i]) => ({ graph: buildGraph(g, r, s, i), places: buildPlaces(s, g) }));
  graph.catch(() => { graph = null; });
  return graph;
}

/** Last line of defence: if our own API can't be reached, run Tier 3 right here from the CDN's timetable files. */
export async function localRadar(bbox: BBox | null, routes: string[], busId?: string): Promise<BusesResponse> {
  const [info, routeRows, stops] = await Promise.all([loadInfo(), loadRoutes(), loadStops()]), now = Date.now(), want = new Set(routes.map(r => r.toUpperCase()));
  const ids = new Set(routeRows.flatMap(r => (want.has(r[0].toUpperCase()) ? r[4] : []))), m = busId?.match(/^t(\d+)-/); if (m) ids.add(+m[1]);
  const chunks = new Set([...ids].map(i => Math.floor(i / info.chunkSize)));
  if (bbox) {
    const cx = (bbox[0] + bbox[2]) / 2, cy = (bbox[1] + bbox[3]) / 2;
    info.chunks.map((b, i) => ({ b, i, d: Math.hypot((b[0] + b[2]) / 2 - cx, (b[1] + b[3]) / 2 - cy) })).filter(c => boxesMeet(c.b, bbox)).sort((a, b) => a.d - b.d).slice(0, 36).forEach(c => chunks.add(c.i));
  }
  await Promise.allSettled([...chunks].map(c => loadChunk(c, info.chunkSize)));
  const buses: RadarBus[] = [];
  for (const c of chunks) for (let id = c * info.chunkSize; id < (c + 1) * info.chunkSize; id++) {
    const p = patterns.get(id); if (!p || !(ids.has(id) || (bbox && boxesMeet(p.line.box, bbox)))) continue;
    for (const run of runningTrips(p, now, info.services)) { const b = busFromClock(p, { routes: routeRows, stops }, run, now, 'scheduled'); if (ids.has(id) || (bbox && inBox(bbox, b.lng, b.lat))) buses.push(b); }
  }
  if (!buses.length && !patterns.size) throw new Error('Timetable unavailable');
  return { now, buses: buses.slice(0, 1500), total: buses.length, health: { live: 0, forecast: 0, scheduled: buses.length }, telemetry: { live: 'down', livePolled: 0, forecast: 'down', feedVersion: info.feedVersion } };
}
