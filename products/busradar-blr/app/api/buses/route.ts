import { after, NextResponse, type NextRequest } from 'next/server';
import { fetchRoute, fetchVehicle, liveAvailable, liveEnabled } from '@/lib/adapters/bmtcLive';
import { forecastStore, learn } from '@/lib/adapters/forecastStore';
import { transitIndex } from '@/lib/gtfs/serverIndex';
import type { BBox } from '@/lib/gtfs/types';
import { buildRadar, newMemory } from '@/lib/radar';

export const runtime = 'nodejs';
export const maxDuration = 10;

const memory = newMemory();
const live = { available: () => liveAvailable(), enabled: liveEnabled, fetchRoute, fetchVehicle };
const CACHE = { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30' };

/** GET /api/buses?bbox=w,s,e,n&routes=500-D,335-E&bus=<id> (at least one is required) */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, nums = q.get('bbox')?.split(',').map(Number);
  const okBox = nums?.length === 4 && nums.every(Number.isFinite) && nums[0] < nums[2] && nums[1] < nums[3];
  const routes = (q.get('routes') ?? '').split(',').map(s => s.trim()).filter(s => s && s.length <= 40).slice(0, 6), busId = q.get('bus')?.slice(0, 32) || undefined;
  if (nums && !okBox) return NextResponse.json({ error: 'bbox must be west,south,east,north' }, { status: 400 });
  if (!nums && !routes.length && !busId) return NextResponse.json({ error: 'Give a bbox, routes or bus' }, { status: 400 });
  try {
    const store = forecastStore(), now = Date.now();
    const { body, learned } = await buildRadar({ bbox: nums as BBox | undefined, routes, busId }, { index: transitIndex(), store, live, memory, now });
    if (learned.length) after(() => learn(store, learned, now).catch(e => console.warn('Could not save delay profile:', e.message)));
    return NextResponse.json(body, { headers: CACHE });
  } catch (e) {
    console.error('Radar failed:', e);   // the browser falls back to the same timetable files from the CDN
    return NextResponse.json({ error: 'Radar unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
