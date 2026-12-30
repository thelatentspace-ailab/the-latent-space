import { bearingAt, distAtShare, nextStopIndex, pointAt, shareAtDist, speedAtShare, type Pattern } from './geo/snapAndInterpolate';
import { SERVICE_TYPES, usuallyAC, type BusSource, type RadarBus, type RouteRow, type StopsFile } from './gtfs/types';

const IST_MS = 5.5 * 3600e3, DAY_S = 86400;

/** Where a moment falls in the Bengaluru service day. India has no daylight saving, so a fixed offset is exact. */
export function istClock(ms: number) {
  const local = Math.floor((ms + IST_MS) / 1000), days = Math.floor(local / DAY_S), weekday = (days + 3) % 7;   // 0 = Monday
  const secs = local - days * DAY_S;
  return { secs, weekday, hour: Math.floor(secs / 3600), dayType: (weekday >= 5 ? 'weekend' : 'weekday') as 'weekday' | 'weekend' };
}
export interface Running { trip: number; start: number; dur: number; elapsed: number }

/** Trips on the road now. Also looks at yesterday's service, because late trips run past midnight. */
export function runningTrips(p: Pattern, ms: number, services: number[], delayS = 0): Running[] {
  const { secs, weekday } = istClock(ms), out: Running[] = [], t = p.trips;
  for (const [now, day] of [[secs, weekday], [secs + DAY_S, (weekday + 6) % 7]] as const) {
    for (let i = 0; i < t.length && t[i] <= now; i += 3) {
      const elapsed = now - t[i];
      if (elapsed - delayS <= t[i + 1] && services[t[i + 2]] & (1 << day)) out.push({ trip: i / 3, start: t[i], dur: t[i + 1], elapsed });
    }
  }
  return out;
}
/** Seconds until the next departures of this pattern reach a stop, soonest first. Looks up to 24 hours ahead. */
export function nextAtStop(p: Pattern, stopPos: number, ms: number, services: number[], limit = 3): { trip: number; inS: number }[] {
  const { secs, weekday } = istClock(ms), out: { trip: number; inS: number }[] = [], t = p.trips, share = p.curve[stopPos] / 1e5;
  for (const [shift, day] of [[-DAY_S, (weekday + 6) % 7], [0, weekday], [DAY_S, (weekday + 1) % 7]] as const)
    for (let i = 0; i < t.length; i += 3) {
      const inS = t[i] + share * t[i + 1] + shift - secs;
      if (inS >= 0 && inS < DAY_S && services[t[i + 2]] & (1 << day)) out.push({ trip: i / 3, inS });
    }
  return out.sort((a, b) => a.inS - b.inS).slice(0, limit);
}

export interface Names { routes: RouteRow[]; stops: StopsFile }
export const stopName = (n: StopsFile, stop: number) => n.names[n.stops[stop][0]];

export function makeBus(p: Pattern, n: Names, o: { id: string; distM: number; dur: number; delayS: number; source: BusSource; updated: number; speedMps?: number; ac?: boolean }): RadarBus {
  const r = n.routes[p.route], last = p.stops.length - 1, next = nextStopIndex(p, o.distM), share = shareAtDist(p, o.distM), [lng, lat] = pointAt(p.line, o.distM);
  return {
    id: o.id, routeNo: r[0], origin: stopName(n.stops, p.stops[0]), destination: stopName(n.stops, p.stops[last]),
    lat: +lat.toFixed(5), lng: +lng.toFixed(5), bearingDeg: Math.round(bearingAt(p.line, o.distM)),
    nextStopName: stopName(n.stops, p.stops[next]), etaMins: Math.max(0, Math.round((p.curve[next] / 1e5 - share) * o.dur / 6) / 10),
    source: o.source, lastUpdated: o.updated, serviceType: SERVICE_TYPES[r[3]],
    pattern: p.id, distM: Math.round(o.distM), speedMps: +(o.speedMps ?? speedAtShare(p, share, o.dur)).toFixed(1), delayMins: Math.round(o.delayS / 60), ac: o.ac ?? usuallyAC(SERVICE_TYPES[r[3]]),
  };
}
export const tripId = (p: Pattern, trip: number) => `t${p.id}-${trip}`;

/** Places a trip by the clock, optionally running late. This is Tier 3 (delay 0) and the core of Tier 2. */
export function busFromClock(p: Pattern, n: Names, run: Running, ms: number, source: BusSource, delayS = 0, ac?: boolean): RadarBus {
  const share = Math.max(0, run.elapsed - delayS) / run.dur;
  return makeBus(p, n, { id: tripId(p, run.trip), distM: distAtShare(p, share), dur: run.dur, delayS, source, updated: ms, ac, speedMps: run.elapsed < delayS ? 0 : speedAtShare(p, share, run.dur) });
}
