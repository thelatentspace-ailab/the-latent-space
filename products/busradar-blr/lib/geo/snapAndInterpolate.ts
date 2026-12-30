import { decode } from './polyline';
import type { BBox, PatternRow } from '../gtfs/types';

/** Metres per degree at Bengaluru's latitude. Flat-earth maths is good to about 0.1% across the city and far faster. */
export const M_LAT = 110574;
export const M_LNG = 111320 * Math.cos((12.97 * Math.PI) / 180);
export const metresBetween = (aLng: number, aLat: number, bLng: number, bLat: number) => Math.hypot((bLng - aLng) * M_LNG, (bLat - aLat) * M_LAT);

/** A polyline with the running distance at each vertex, so distance <-> position is a binary search. */
export interface Line { pts: [number, number][]; cum: Float64Array; length: number; box: BBox }

export function makeLine(encoded: string): Line {
  const pts = decode(encoded), cum = new Float64Array(pts.length), box: BBox = [180, 90, -180, -90];
  pts.forEach(([x, y], i) => {
    if (i) cum[i] = cum[i - 1] + metresBetween(pts[i - 1][0], pts[i - 1][1], x, y);
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
  });
  return { pts, cum, length: cum[cum.length - 1] ?? 0, box };
}

/** Index of the last entry <= v. */
export function floorIndex(a: ArrayLike<number>, v: number): number {
  let lo = 0, hi = a.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; }
  return lo;
}

export function pointAt(line: Line, distM: number): [number, number] {
  const d = Math.max(0, Math.min(line.length, distM)), i = Math.min(floorIndex(line.cum, d), line.pts.length - 2);
  const span = line.cum[i + 1] - line.cum[i], f = span ? (d - line.cum[i]) / span : 0, a = line.pts[i], b = line.pts[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Direction of travel, taken over a short window so a tiny kink in the shape can't spin the icon. */
export function bearingAt(line: Line, distM: number, windowM = 14): number {
  const d = Math.max(0, Math.min(line.length, distM));
  const a = pointAt(line, Math.max(0, d - windowM)), b = pointAt(line, Math.min(line.length, d + windowM));
  return (Math.atan2((b[0] - a[0]) * M_LNG, (b[1] - a[1]) * M_LAT) * 180 / Math.PI + 360) % 360;
}

export const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * Nearest point on the line. Routes often run out and back along the same road, so when a heading is known,
 * segments pointing the wrong way are penalised; `nearM` prefers progress close to where the bus is expected.
 */
export function snap(line: Line, lng: number, lat: number, opts: { heading?: number; nearM?: number } = {}): { distM: number; offM: number } {
  let best = Infinity, distM = 0, offM = Infinity;
  for (let i = 0; i < line.pts.length - 1; i++) {
    const a = line.pts[i], b = line.pts[i + 1];
    const dx = (b[0] - a[0]) * M_LNG, dy = (b[1] - a[1]) * M_LAT, px = (lng - a[0]) * M_LNG, py = (lat - a[1]) * M_LAT, len2 = dx * dx + dy * dy;
    const f = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0, off = Math.hypot(px - f * dx, py - f * dy);
    const at = line.cum[i] + f * (line.cum[i + 1] - line.cum[i]);
    let score = off;
    if (opts.heading !== undefined && len2 && angleGap(opts.heading, (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360) > 100) score += 60;
    if (opts.nearM !== undefined) score += Math.min(60, Math.abs(at - opts.nearM) / 100);
    if (score < best) { best = score; distM = at; offM = off; }
  }
  return { distM, offM };
}

/** One route + direction + stop sequence, with everything needed to place any of its trips. */
export interface Pattern { id: number; route: number; line: Line; stops: number[]; dist: number[]; curve: number[]; trips: number[] }

export const makePattern = (id: number, row: PatternRow): Pattern => ({ id, route: row.r, line: makeLine(row.p), stops: row.s, dist: row.d, curve: row.c, trips: row.t });

/** Distance covered after a share (0..1) of the trip's time, following the timetable's own pace between stops. */
export function distAtShare(p: Pattern, share: number): number {
  const c = Math.max(0, Math.min(1, share)) * 1e5, i = Math.min(floorIndex(p.curve, c), p.curve.length - 2), span = p.curve[i + 1] - p.curve[i];
  return p.dist[i] + (p.dist[i + 1] - p.dist[i]) * (span ? Math.min(1, (c - p.curve[i]) / span) : 1);
}
/** The inverse: what share of the trip's time should have passed by this distance. */
export function shareAtDist(p: Pattern, distM: number): number {
  const d = Math.max(p.dist[0], Math.min(p.dist[p.dist.length - 1], distM)), i = Math.min(floorIndex(p.dist, d), p.dist.length - 2), span = p.dist[i + 1] - p.dist[i];
  return (p.curve[i] + (p.curve[i + 1] - p.curve[i]) * (span ? (d - p.dist[i]) / span : 0)) / 1e5;
}
/** Timetabled speed (m/s) on the stretch the bus is on. */
export function speedAtShare(p: Pattern, share: number, durationS: number): number {
  if (share < 0 || share >= 1) return 0;
  const i = Math.min(floorIndex(p.curve, share * 1e5), p.curve.length - 2), secs = (p.curve[i + 1] - p.curve[i]) / 1e5 * durationS;
  return secs > 0 ? Math.min(25, (p.dist[i + 1] - p.dist[i]) / secs) : 0;
}
/** Index of the next stop still ahead. */
export function nextStopIndex(p: Pattern, distM: number): number {
  const i = floorIndex(p.dist, distM + 5);
  return Math.min(p.dist.length - 1, p.dist[0] > distM + 5 ? 0 : i + 1);
}
export const boxesMeet = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
export const inBox = (b: BBox, lng: number, lat: number) => lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3];
