/**
 * Adapter for the unofficial Namma BMTC endpoints. Nothing outside this file knows their shape.
 *
 * They are undocumented, carry no service guarantee and may change or disappear, so this module:
 *   - gives up after 6 s and never retries (real replies take 0.4 to 3 s; lib/radar.ts keeps users from waiting on them);
 *   - stops calling altogether for a minute after repeated failures (circuit breaker);
 *   - treats every field as untrusted and drops anything it can't make sense of.
 *
 * Set BMTC_LIVE=off to switch Tier 1 off, or BMTC_API_BASE to point at another host.
 */
export interface LiveVehicle {
  vehicleId: string; vehicleNo: string; lat: number; lng: number; heading?: number;
  /** Timetabled start of the trip it is running, "HH:MM" IST. */
  tripStart?: string;
  /** First and last stop of the direction BMTC lists it under, as [lng, lat]. More trustworthy than `heading`, which is wrong on some buses. */
  ends?: [[number, number], [number, number]];
  /** What the vehicle itself is, whatever the route usually gets. */
  ac?: boolean;
  /** Epoch ms of the GPS fix. */
  fixedAt: number;
}
export const LIVE_TIMEOUT_MS = 6000;
const BREAK_AFTER = 4, BREAK_MS = 60_000, UNKNOWN_ROUTE_MS = 6 * 3600e3;
const base = () => process.env.BMTC_API_BASE ?? 'https://bmtcmobileapi.karnataka.gov.in/WebAPI';
export const liveEnabled = () => process.env.BMTC_LIVE !== 'off';

let failures = 0, openUntil = 0;
const parentIds = new Map<string, { id: number | null; at: number }>();
export const liveAvailable = (now = Date.now()) => liveEnabled() && now >= openUntil;
export function resetLiveAdapter() { failures = 0; openUntil = 0; parentIds.clear(); }

async function post(path: string, body: unknown, signal: AbortSignal): Promise<any> {
  const res = await fetch(`${base()}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', lan: 'en', deviceType: 'WEB' }, body: JSON.stringify(body), signal, cache: 'no-store' });
  if (!res.ok) throw new Error(`BMTC ${path} answered ${res.status}`);
  return res.json();
}
/** Runs one upstream exchange under a single deadline and keeps score for the breaker. */
async function guarded<T>(fn: (s: AbortSignal) => Promise<T>): Promise<T> {
  if (!liveAvailable()) throw new Error('Live feed paused');
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), LIVE_TIMEOUT_MS);
  try { const v = await fn(ctl.signal); failures = 0; return v; }
  catch (e) { if (++failures >= BREAK_AFTER) { openUntil = Date.now() + BREAK_MS; failures = 0; } throw e; }
  finally { clearTimeout(timer); }
}

const inCity = (lat: number, lng: number) => lat > 12.3 && lat < 13.7 && lng > 76.9 && lng < 78.4;
/** "DD-MM-YYYY HH:MM:SS" in IST. */
export function parseStamp(s: unknown): number | null {
  const m = typeof s === 'string' && s.match(/^(\d{2})-(\d{2})-(\d{4}) (\d{2}):(\d{2}):(\d{2})/);
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]) - 5.5 * 3600e3 : null;
}
export function normaliseVehicle(v: any, now: number): LiveVehicle | null {
  const lat = Number(v?.centerlat ?? v?.latitude), lng = Number(v?.centerlong ?? v?.longitude), id = v?.vehicleid, fixedAt = parseStamp(v?.lastrefreshon);
  if (!id || !Number.isFinite(lat) || !Number.isFinite(lng) || !inCity(lat, lng) || !fixedAt || fixedAt > now + 120_000) return null;
  const kind = typeof v.servicetype === 'string' ? v.servicetype.trim() : '';
  const heading = v.heading === null || v.heading === '' ? NaN : Number(v.heading), start = typeof v.sch_tripstarttime === 'string' ? v.sch_tripstarttime.match(/\d{1,2}:\d{2}/)?.[0] : undefined;
  return { vehicleId: String(id), vehicleNo: String(v.vehiclenumber ?? ''), lat, lng, heading: Number.isFinite(heading) ? (heading + 360) % 360 : undefined, tripStart: start?.padStart(5, '0'), fixedAt, ...(kind && { ac: !/non/i.test(kind) && /\bac\b/i.test(kind) }) };
}
/** Collects vehicles from both directions, keeping the freshest fix of each. */
export function parseRoute(json: any, now: number): LiveVehicle[] {
  const best = new Map<string, LiveVehicle>();
  for (const dir of [json?.up, json?.down]) {
    const stops = Array.isArray(dir?.data) ? dir.data : [], end = (s: any): [number, number] | null => (inCity(Number(s?.centerlat), Number(s?.centerlong)) ? [Number(s.centerlong), Number(s.centerlat)] : null);
    const first = end(stops[0]), last = end(stops[stops.length - 1]), ends = first && last ? { ends: [first, last] as LiveVehicle['ends'] } : {};
    const lists = [dir?.mapData, ...(Array.isArray(dir?.data) ? dir.data.map((s: any) => s?.vehicleDetails) : [])];
    for (const list of lists) if (Array.isArray(list)) for (const raw of list) {
      const v = normaliseVehicle(raw, now), old = v && best.get(v.vehicleId);
      if (v && (!old || v.fixedAt > old.fixedAt)) best.set(v.vehicleId, { ...v, ...ends });
    }
  }
  return [...best.values()];
}

/** Every vehicle now reported on a route number, e.g. "500-D". */
export function fetchRoute(routeNo: string): Promise<LiveVehicle[]> {
  return guarded(async signal => {
    const key = routeNo.toUpperCase(); let known = parentIds.get(key);
    if (!known || (known.id === null && Date.now() - known.at > UNKNOWN_ROUTE_MS)) {
      const j = await post('SearchRoute_v2', { routetext: routeNo }, signal);
      const hit = (Array.isArray(j?.data) ? j.data : []).find((r: any) => String(r?.routeno ?? '').trim().toUpperCase() === key);
      parentIds.set(key, known = { id: Number(hit?.routeparentid) || null, at: Date.now() });
    }
    if (known.id === null) return [];
    return parseRoute(await post('SearchByRouteDetails_v4', { routeid: known.id, servicetypeid: 0 }, signal), Date.now());
  });
}
/** A single vehicle's latest fix, used while someone is following it. */
export function fetchVehicle(vehicleId: string): Promise<LiveVehicle | null> {
  return guarded(async signal => {
    const j = await post('VehicleTripDetails_v2', { vehicleId: Number(vehicleId) }, signal), loc = j?.LiveLocation?.[0];
    return loc ? normaliseVehicle({ ...loc, vehicleid: loc.vehicleid ?? vehicleId }, Date.now()) : null;
  });
}
