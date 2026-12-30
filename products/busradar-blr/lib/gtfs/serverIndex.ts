import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makePattern, type Pattern } from '../geo/snapAndInterpolate';
import type { PatternRow, RouteRow, ShapesIndex, StopsFile } from './types';

export interface TransitIndex { info: ShapesIndex; routes: RouteRow[]; stops: StopsFile; patterns: Pattern[]; routesByNo: Map<string, number[]> }
let cached: TransitIndex | null = null;

/** Loads the static index once per server instance. The files are bundled with the function (see next.config.ts). */
export function transitIndex(): TransitIndex {
  if (cached) return cached;
  // In a monorepo the function's working directory can be the repo root rather than this app.
  const dir = ['public/data', 'products/busradar-blr/public/data'].map(d => join(/* turbopackIgnore: true */ process.cwd(), d)).find(d => existsSync(join(d, 'shapes-index.json')));
  if (!dir) throw new Error('Timetable files are missing. Run npm run gtfs:build.');
  const read = <T,>(f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as T;
  const info = read<ShapesIndex>('shapes-index.json'), routes = read<RouteRow[]>('routes.json'), stops = read<StopsFile>('stops.json');
  const patterns = info.chunks.flatMap((_, c) => read<PatternRow[]>(`chunks/${c}.json`).map((row, i) => makePattern(c * info.chunkSize + i, row)));
  const routesByNo = new Map<string, number[]>();
  routes.forEach((r, i) => { const k = r[0].toUpperCase(); const l = routesByNo.get(k); if (l) l.push(i); else routesByNo.set(k, [i]); });
  return (cached = { info, routes, stops, patterns, routesByNo });
}
