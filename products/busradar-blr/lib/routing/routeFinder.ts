/**
 * Journey search in the browser: direct buses first, then one change. It works over patterns (route + direction),
 * so one pass over the lines through each end is enough; no general graph search is needed.
 */
import { M_LAT, M_LNG, metresBetween } from '../geo/snapAndInterpolate';
import { SERVICE_TYPES, type GraphFile, type RouteRow, type ShapesIndex, type StopsFile } from '../gtfs/types';

export interface Leg { pattern: number; routeNo: string; serviceType: string; board: number; alight: number; boardPos: number; alightPos: number; rideMins: number; headwayMins: number; stops: number; fare: number | null; alternatives: number[] }
export interface Journey { legs: Leg[]; walkToMins: number; walkFromMins: number; changeWalkMins: number; waitMins: number; totalMins: number; fare: number | null }
export interface Place { name: string; lat: number; lng: number; stops: number[] }
export type NamedPlace = Place & { key: string; tight: string; busy: number };
export interface Graph { file: GraphFile; routes: RouteRow[]; stops: StopsFile; info: ShapesIndex; at: { pattern: Int32Array; pos: Int16Array; first: Int32Array }; near: (lng: number, lat: number, m: number) => { stop: number; m: number }[] }

/** Streets aren't straight lines: 1.3x the crow-flies distance at 4.5 km/h. */
export const walkMins = (m: number) => (m * 1.3) / 75;
const SERVICE_MINS = 16 * 60, MAX_WAIT = 45, WALK_M = 700, CHANGE_M = 250, CHANGE_BUFFER = 3;

export function buildGraph(file: GraphFile, routes: RouteRow[], stops: StopsFile, info: ShapesIndex): Graph {
  // Which patterns call at each stop, as flat arrays grouped by stop.
  const n = stops.stops.length, first = new Int32Array(n + 1);
  for (const [, s] of file.patterns) for (const x of s) first[x + 1]++;
  for (let i = 0; i < n; i++) first[i + 1] += first[i];
  const pattern = new Int32Array(first[n]), pos = new Int16Array(first[n]), fill = first.slice();
  file.patterns.forEach(([, s], p) => s.forEach((x, i) => { const k = fill[x]++; pattern[k] = p; pos[k] = i; }));
  return { file, routes, stops, info, at: { pattern, pos, first }, near: stopGrid(stops) };
}
export function stopGrid(stops: StopsFile) {
  const cells = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor(x / 500) * 100003 + Math.floor(y / 500);
  stops.stops.forEach(([, la, lo], i) => { const k = key(lo / 1e5 * M_LNG, la / 1e5 * M_LAT), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); });
  return (lng: number, lat: number, m: number) => {
    const out: { stop: number; m: number }[] = [], x = lng * M_LNG, y = lat * M_LAT;
    for (let a = Math.floor((x - m) / 500); a <= Math.floor((x + m) / 500); a++) for (let b = Math.floor((y - m) / 500); b <= Math.floor((y + m) / 500); b++)
      for (const s of cells.get(a * 100003 + b) ?? []) { const [, la, lo] = stops.stops[s], d = metresBetween(lng, lat, lo / 1e5, la / 1e5); if (d <= m) out.push({ stop: s, m: d }); }
    return out.sort((p, q) => p.m - q.m);
  };
}

interface Reach { cost: number; walk: number; pattern: number; from: number; to: number }
const headway = (g: Graph, p: number) => SERVICE_MINS / Math.max(1, g.file.patterns[p][3]);
const wait = (h: number) => Math.min(MAX_WAIT, h / 2);

export function findJourneys(g: Graph, from: Place, to: Place, limit = 6): Journey[] {
  const pats = g.file.patterns, ends = (p: Place) => {
    const m = new Map<number, number>(); for (const s of p.stops) { const [, la, lo] = g.stops.stops[s]; m.set(s, walkMins(metresBetween(p.lng, p.lat, lo / 1e5, la / 1e5))); }
    for (const { stop, m: d } of g.near(p.lng, p.lat, WALK_M)) if (!m.has(stop)) m.set(stop, walkMins(d));
    return m;
  };
  const A = ends(from), B = ends(to);
  /** Best place to board (or alight) each pattern that serves an end. */
  const touching = (e: Map<number, number>, sign: 1 | -1) => {
    const best = new Map<number, { pos: number; walk: number; score: number }>();
    for (const [s, walk] of e) for (let k = g.at.first[s]; k < g.at.first[s + 1]; k++) {
      const p = g.at.pattern[k], pos = g.at.pos[k], score = walk - sign * pats[p][2][pos] / 10, old = best.get(p);
      if (!old || score < old.score) best.set(p, { pos, walk, score });
    }
    return best;
  };
  const on = touching(A, 1), off = touching(B, -1);

  const leg = (p: number, i: number, j: number): Leg => {
    const [r, s, t] = pats[p], route = g.routes[r], type = SERVICE_TYPES[route[3]], ride = (t[j] - t[i]) / 10;
    let m = 0; for (let k = i; k < j; k++) { const a = g.stops.stops[s[k]], b = g.stops.stops[s[k + 1]]; m += metresBetween(a[2] / 1e5, a[1] / 1e5, b[2] / 1e5, b[1] / 1e5); }
    const table = g.info.fares[type], km = Math.floor(m * 1.15 / 1000), fare = table.length ? table[Math.min(km, table.length - 1)] : null;
    return { pattern: p, routeNo: route[0], serviceType: type, board: s[i], alight: s[j], boardPos: i, alightPos: j, rideMins: ride, headwayMins: headway(g, p), stops: j - i, fare, alternatives: [p] };
  };
  const found: Journey[] = [];
  const add = (legs: Leg[], walkTo: number, walkFrom: number, change: number) => {
    const waits = legs.reduce((n, l) => n + wait(l.headwayMins), 0) + (legs.length > 1 ? CHANGE_BUFFER : 0);
    found.push({ legs, walkToMins: walkTo, walkFromMins: walkFrom, changeWalkMins: change, waitMins: waits, totalMins: walkTo + walkFrom + change + waits + legs.reduce((n, l) => n + l.rideMins, 0), fare: legs.some(l => l.fare === null) ? null : legs.reduce((n, l) => n + l.fare!, 0) });
  };

  // ---- Direct. Try every boarding stop, since the shortest walk isn't always the best one.
  for (const [p, b] of off) {
    if (!on.has(p) || !pats[p][3]) continue;
    let best: { i: number; j: number; c: number } | null = null; const s = pats[p][1], t = pats[p][2];
    let iBest = -1, iCost = Infinity;
    for (let j = 0; j < s.length; j++) {
      const w = B.get(s[j]); if (w !== undefined && iBest >= 0) { const c = iCost + t[j] / 10 + w; if (!best || c < best.c) best = { i: iBest, j, c }; }
      const a = A.get(s[j]); if (a !== undefined && a - t[j] / 10 < iCost) { iCost = a - t[j] / 10; iBest = j; }
    }
    if (best && b) add([leg(p, best.i, best.j)], A.get(s[best.i])!, B.get(s[best.j])!, 0);
  }

  // ---- One change. Cheapest way to reach every stop from A, and to reach B from every stop, joined where they meet.
  const n = g.stops.stops.length, fwd: (Reach | undefined)[] = new Array(n), back: (Reach | undefined)[] = new Array(n);
  for (const [p, b] of on) { const [, s, t, trips] = pats[p]; if (!trips) continue; const w = wait(headway(g, p)); for (let j = b.pos + 1; j < s.length; j++) { const c = b.walk + w + (t[j] - t[b.pos]) / 10; if (!fwd[s[j]] || c < fwd[s[j]]!.cost) fwd[s[j]] = { cost: c, walk: b.walk, pattern: p, from: b.pos, to: j }; } }
  for (const [p, b] of off) { const [, s, t, trips] = pats[p]; if (!trips) continue; const w = wait(headway(g, p)); for (let j = 0; j < b.pos; j++) { const c = b.walk + w + (t[b.pos] - t[j]) / 10; if (!back[s[j]] || c < back[s[j]]!.cost) back[s[j]] = { cost: c, walk: b.walk, pattern: p, from: j, to: b.pos }; } }
  const joins: { c: number; a: Reach; b: Reach; walk: number }[] = [];
  for (let x = 0; x < n; x++) {
    const a = fwd[x]; if (!a) continue; const [, la, lo] = g.stops.stops[x];
    for (const { stop, m } of back[x] ? [{ stop: x, m: 0 }, ...g.near(lo / 1e5, la / 1e5, CHANGE_M)] : g.near(lo / 1e5, la / 1e5, CHANGE_M)) {
      const b = back[stop]; if (!b || pats[a.pattern][0] === pats[b.pattern][0]) continue;
      joins.push({ c: a.cost + b.cost + walkMins(m) + CHANGE_BUFFER, a, b, walk: walkMins(m) });
    }
  }
  joins.sort((p, q) => p.c - q.c);
  const pairs = new Set<string>();
  for (const { a, b, walk } of joins) {
    const key = `${g.routes[pats[a.pattern][0]][0]}>${g.routes[pats[b.pattern][0]][0]}`; if (pairs.has(key)) continue; pairs.add(key);
    add([leg(a.pattern, a.from, a.to), leg(b.pattern, b.from, b.to)], a.walk, b.walk, walk);
    if (pairs.size >= 12) break;
  }

  // Merge variants of one route number (they share a stop), pooling their frequency.
  const merged = new Map<string, Journey>();
  for (const j of found.sort((a, b) => a.totalMins - b.totalMins)) {
    const key = j.legs.map(l => l.routeNo).join('>'), old = merged.get(key);
    if (!old) { merged.set(key, j); continue; }
    j.legs.forEach((l, i) => { const o = old.legs[i]; if (o.board === l.board && o.alight === l.alight && !o.alternatives.includes(l.pattern)) { o.alternatives.push(l.pattern); o.headwayMins = 1 / (1 / o.headwayMins + 1 / l.headwayMins); } });
  }
  for (const j of merged.values()) { const w = j.legs.reduce((s, l) => s + wait(l.headwayMins), 0) + (j.legs.length > 1 ? CHANGE_BUFFER : 0); j.totalMins += w - j.waitMins; j.waitMins = w; }
  const all = [...merged.values()].sort((a, b) => a.totalMins - b.totalMins), direct = all.filter(j => j.legs.length === 1), change = all.filter(j => j.legs.length === 2);
  // Direct first, as long as it isn't absurdly slower; a change is offered only where it saves time or there's no direct bus.
  const fastest = all[0]?.totalMins ?? 0, good = direct.filter(j => j.totalMins < fastest * 2 + 20), quicker = change.filter(j => !good.length || j.totalMins < good[0].totalMins - 5);
  return [...good.slice(0, quicker.length ? limit - 2 : limit), ...quicker].slice(0, limit);
}

/* ---------- Place search ---------- */
const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const ALIASES: Record<string, string> = { majestic: 'kempegowda bus station', kbs: 'kempegowda bus station', airport: 'kempegowda international airport', ecity: 'electronic city', btm: 'btm layout', 'silk board': 'central silk board' };
/** Stops sharing a name within 800 m become one place, so both sides of the road are searched together. */
export function buildPlaces(stops: StopsFile, graph?: GraphFile): NamedPlace[] {
  const trips = new Float64Array(stops.stops.length); graph?.patterns.forEach(([, s, , n]) => s.forEach(x => { trips[x] += n; }));
  // Majestic's bays are listed under several names; travellers think of it as one place.
  const label = (n: number) => (/^Kempegowda Bus Station/i.test(stops.names[n]) ? 'Majestic (Kempegowda Bus Station)' : stops.names[n]), groups = new Map<string, Place[]>();
  stops.stops.forEach(([n, la, lo], s) => {
    const lat = la / 1e5, lng = lo / 1e5, name = label(n), l = groups.get(name) ?? groups.set(name, []).get(name)!, near = l.find(p => metresBetween(p.lng, p.lat, lng, lat) < 800);
    if (near) { const k = near.stops.length; near.lat = (near.lat * k + lat) / (k + 1); near.lng = (near.lng * k + lng) / (k + 1); near.stops.push(s); } else l.push({ name, lat, lng, stops: [s] });
  });
  return [...groups.values()].flat().map(p => ({ ...p, key: norm(p.name), tight: norm(p.name).replace(/ /g, ''), busy: p.stops.reduce((n, x) => n + trips[x], 0) }));
}
/** Edit distance, abandoned once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; let low = i; for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, cur[j]); } if (low > max) return max + 1; prev = cur; }
  return prev[b.length];
}
export function searchPlaces<T extends NamedPlace>(places: T[], text: string, limit = 7): T[] {
  const typed = norm(text); if (typed.length < 2) return [];
  const score = (p: T, q: string) => {
    const words = p.key.split(' '); let s = 0;
    if (p.key === q) s = 100; else if (p.key.startsWith(q)) s = 80; else if (p.key.includes(' ' + q)) s = 60; else if (p.key.includes(q)) s = 45;
    else if (q.length >= 4 && p.tight.startsWith(q.replace(/ /g, ''))) s = 70;            // "whitefield" finds "White Field", "krpuram" finds "K R Puram"
    else if (q.length >= 5 && p.tight.includes(q.replace(/ /g, ''))) s = 42;
    else {
      const parts = q.split(' '); let hit = 0;
      for (const w of parts) { let b = 0; for (const x of words) { if (x.startsWith(w)) b = Math.max(b, 1); else if (w.length >= 4) { const m = w.length >= 7 ? 2 : 1, d = Math.min(distance(w, x, m), distance(w, x.slice(0, w.length), m)); if (d <= m) b = Math.max(b, .8 - d * .15); } } if (!b) return 0; hit += b; }
      s = 40 * hit / parts.length;
    }
    return s + Math.log10(1 + p.busy) * 12 - p.key.length * .08;      // between similar names, the busier stop wins
  };
  const alias = Object.entries(ALIASES).find(([k]) => k.startsWith(typed) && typed.length >= 3)?.[1];
  return places.map(p => ({ p, s: Math.max(score(p, typed), alias ? score(p, alias) + 15 : 0) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.p);
}
