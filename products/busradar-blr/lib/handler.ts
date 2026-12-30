import { fetchRoute, fetchVehicle, liveAvailable, liveEnabled } from './adapters/bmtcLive';
import { forecastStore, learn } from './adapters/forecastStore';
import type { TransitIndex } from './gtfs/serverIndex';
import type { BBox } from './gtfs/types';
import { buildRadar, newMemory } from './radar';

const memory = newMemory();
const live = { available: () => liveAvailable(), enabled: liveEnabled, fetchRoute, fetchVehicle };
const json = (body: unknown, status: number, cache: string) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });

/** GET ?bbox=w,s,e,n&routes=500-D,335-E&bus=<id> (at least one is required). `later` keeps work alive after the reply. */
export async function handleBuses(url: URL, index: () => TransitIndex | Promise<TransitIndex>, later: (p: Promise<unknown>) => void): Promise<Response> {
  const q = url.searchParams, nums = q.get('bbox')?.split(',').map(Number);
  const okBox = nums?.length === 4 && nums.every(Number.isFinite) && nums[0] < nums[2] && nums[1] < nums[3];
  const routes = (q.get('routes') ?? '').split(',').map(s => s.trim()).filter(s => s && s.length <= 40).slice(0, 6), busId = q.get('bus')?.slice(0, 32) || undefined;
  if (nums && !okBox) return json({ error: 'bbox must be west,south,east,north' }, 400, 'no-store');
  if (!nums && !routes.length && !busId) return json({ error: 'Give a bbox, routes or bus' }, 400, 'no-store');
  try {
    const store = forecastStore(), now = Date.now();
    const { body, learned, pending } = await buildRadar({ bbox: nums as BBox | undefined, routes, busId }, { index: await index(), store, live, memory, now });
    const save = (seen: Awaited<typeof pending>) => learn(store, seen ?? [], now).catch(e => console.warn('Could not save delay profile:', e.message));
    if (learned.length) later(save(learned));
    if (pending) later(pending.then(save));                                      // keeps the function awake until BMTC's slow answers land
    return json(body, 200, 'public, s-maxage=15, stale-while-revalidate=30');
  } catch (e) {
    console.error('Radar failed:', e);   // the browser falls back to the same timetable files from the CDN
    return json({ error: 'Radar unavailable' }, 503, 'no-store');
  }
}
