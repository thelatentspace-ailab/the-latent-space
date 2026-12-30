import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makePattern, type Pattern } from '../geo/snapAndInterpolate';
import type { PatternRow, RouteRow, ShapesIndex, StopsFile } from './types';

export interface TransitIndex { info: ShapesIndex; routes: RouteRow[]; stops: StopsFile; patterns: Pattern[]; routesByNo: Map<string, number[]> }
let cached: TransitIndex | null = null;

function assemble(info: ShapesIndex, routes: RouteRow[], stops: StopsFile, chunks: PatternRow[][]): TransitIndex {
  const patterns = chunks.flatMap((rows, c) => rows.map((row, i) => makePattern(c * info.chunkSize + i, row))), routesByNo = new Map<string, number[]>();
  routes.forEach((r, i) => { const k = r[0].toUpperCase(), l = routesByNo.get(k); if (l) l.push(i); else routesByNo.set(k, [i]); });
  return { info, routes, stops, patterns, routesByNo };
}
/** Loads the static index once per server instance. The files are bundled with the function (see next.config.ts). */
export function transitIndex(dirs = ['public/data', 'products/busradar-blr/public/data']): TransitIndex {
  if (cached) return cached;
  // In a monorepo the function's working directory can be the repo root rather than this app.
  const dir = dirs.map(d => join(/* turbopackIgnore: true */ process.cwd(), d)).find(d => existsSync(join(d, 'shapes-index.json')));
  if (!dir) throw new Error('Timetable files are missing. Run npm run gtfs:build.');
  const read = <T,>(f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as T, info = read<ShapesIndex>('shapes-index.json');
  return (cached = assemble(info, read('routes.json'), read('stops.json'), info.chunks.map((_, c) => read<PatternRow[]>(`chunks/${c}.json`))));
}
/** The same index read over HTTP, for when a host didn't bundle the files with the function. */
export async function transitIndexFrom(base: string): Promise<TransitIndex> {
  if (cached) return cached;
  const read = async <T,>(f: string) => { const r = await fetch(`${base}/${f}`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json() as Promise<T>; };
  const info = await read<ShapesIndex>('shapes-index.json');
  const [routes, stops, ...chunks] = await Promise.all([read<RouteRow[]>('routes.json'), read<StopsFile>('stops.json'), ...info.chunks.map((_, c) => read<PatternRow[]>(`chunks/${c}.json`))]);
  return (cached = assemble(info, routes, stops, chunks as PatternRow[][]));
}
