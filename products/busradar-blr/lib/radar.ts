/**
 * The three-tier waterfall. Tier 3 is worked out first and always succeeds, because it needs only bundled files;
 * Tiers 1 and 2 then upgrade individual buses. An upstream outage can lower confidence but never empty the map.
 */
import { angleGap, bearingAt, boxesMeet, distAtShare, inBox, metresBetween, pointAt, shareAtDist, snap, speedAtShare, type Pattern } from './geo/snapAndInterpolate';
import type { BBox, BusesResponse, RadarBus, TierStatus } from './gtfs/types';
import type { TransitIndex } from './gtfs/serverIndex';
import type { LiveVehicle } from './adapters/bmtcLive';
import { profileKey, type ForecastStore, type Observation, type Profile } from './adapters/forecastStore';
import { busFromClock, istClock, makeBus, runningTrips, tripId, type Running } from './schedule';

export interface LiveSource { available(): boolean; enabled(): boolean; fetchRoute(no: string): Promise<LiveVehicle[]>; fetchVehicle(id: string): Promise<LiveVehicle | null> }
export interface RadarQuery { bbox?: BBox; routes?: string[]; busId?: string }
export interface RadarDeps { index: TransitIndex; store: ForecastStore; live: LiveSource; memory: RadarMemory; now: number }

export const MAX_POLLS = 6, MAX_BUSES = 1500;
/** Longest a user waits for BMTC. Slower answers still finish in the background and show on the next poll. */
export const LIVE_BUDGET_MS = 1500;
const REPOLL_MS = 15_000, FIX_LIVE_MS = 3 * 60_000, FIX_USEFUL_MS = 20 * 60_000, OFF_ROUTE_M = 250;

interface Matched { id: string; pattern: number; trip?: Running; distM: number; dur: number; delayS: number; speedMps: number; fixedAt: number; vehicleId: string; ac?: boolean }
/** What one server instance remembers between requests: when each route was asked for, and what came back. */
export interface RadarMemory { polledAt: Map<string, number>; matched: Map<string, Matched[]> }
export const newMemory = (): RadarMemory => ({ polledAt: new Map(), matched: new Map() });

/** Is this pattern going the way BMTC says the bus is going? null when it didn't say. */
function sameWay(p: Pattern, v: LiveVehicle): boolean | null {
  if (!v.ends) return null;
  const [[ax, ay], [bx, by]] = v.ends, s = pointAt(p.line, 0), e = pointAt(p.line, p.line.length);
  const with_ = metresBetween(...s, ax, ay) + metresBetween(...e, bx, by), against = metresBetween(...s, bx, by) + metresBetween(...e, ax, ay);
  return Math.abs(with_ - against) < 400 ? null : with_ < against;            // loops start and end together, so they can't tell
}
const clockSecs = (hhmm: string) => { const [h, m] = hhmm.split(':'); return +h * 3600 + +m * 60; };

/** Works out which pattern and trip a GPS fix belongs to, and how late that makes it. */
export function matchVehicles(vehicles: LiveVehicle[], patterns: Pattern[], services: number[], previous: Matched[]): Matched[] {
  const out: Matched[] = [], taken = new Set<string>();
  // BMTC sometimes lists two buses under one start time. Let the one nearest its timetable claim the trip first.
  const gap = (v: LiveVehicle) => {
    let low = Infinity;
    if (v.tripStart) for (const p of patterns) if (sameWay(p, v) !== false) for (const r of runningTrips(p, v.fixedAt, services, 90 * 60))
      if (Math.abs((r.start % 86400) - clockSecs(v.tripStart)) <= 120) low = Math.min(low, Math.abs(r.elapsed - r.dur * shareAtDist(p, snap(p.line, v.lng, v.lat, { nearM: distAtShare(p, r.elapsed / r.dur) }).distM)));
    return low;
  };
  for (const { v } of vehicles.map(v => ({ v, g: gap(v) })).sort((a, b) => (a.g === b.g ? 0 : a.g - b.g))) {
    // Assigned to a trip that hasn't started: it's parked or running empty, so it isn't carrying anyone yet.
    if (v.tripStart) { const until = (clockSecs(v.tripStart) - istClock(v.fixedAt).secs + 86400) % 86400; if (until > 120 && until < 6 * 3600) continue; }
    let best: { p: Pattern; distM: number; score: number; run?: Running } | null = null;
    for (const p of patterns) {
      const runs = runningTrips(p, v.fixedAt, services, 90 * 60).filter(r => !taken.has(tripId(p, r.trip)));
      const run = v.tripStart ? runs.find(r => Math.abs((r.start % 86400) - clockSecs(v.tripStart!)) <= 120) : undefined;
      const expected = run && distAtShare(p, run.elapsed / run.dur), way = sameWay(p, v), s = snap(p.line, v.lng, v.lat, { heading: way === null ? v.heading : undefined, nearM: expected });
      if (s.offM > OFF_ROUTE_M) continue;
      const wrongWay = way === false ? 1000 : way === null && v.heading !== undefined && angleGap(v.heading, bearingAt(p.line, s.distM)) > 100 ? 120 : 0, score = s.offM + wrongWay + (run ? 0 : 200);
      if (!best || score < best.score) best = { p, distM: s.distM, score, run };
    }
    if (!best) continue;
    const { p, distM } = best, share = shareAtDist(p, distM);
    // No stated start time: take the free trip whose timetable is nearest to where the bus really is.
    const run = best.run ?? runningTrips(p, v.fixedAt, services, 45 * 60).filter(r => !taken.has(tripId(p, r.trip)))
      .map(r => ({ r, off: Math.abs(r.elapsed - share * r.dur) })).filter(x => x.off < 45 * 60).sort((a, b) => a.off - b.off)[0]?.r;
    const dur = run?.dur ?? (p.trips[1] || 3600), id = run ? tripId(p, run.trip) : `v${v.vehicleId}`;
    const before = previous.find(m => m.vehicleId === v.vehicleId && m.pattern === p.id), gap = before ? (v.fixedAt - before.fixedAt) / 1000 : 0;
    const moved = before && gap >= 10 && gap < 300 && distM >= before.distM ? (distM - before.distM) / gap : null;
    taken.add(id);
    out.push({ id, pattern: p.id, trip: run, distM, dur, delayS: run ? run.elapsed - share * run.dur : 0, fixedAt: v.fixedAt, vehicleId: v.vehicleId, ac: v.ac, speedMps: Math.min(25, moved ?? speedAtShare(p, share, dur)) });
  }
  return out;
}

export async function buildRadar(q: RadarQuery, d: RadarDeps): Promise<{ body: BusesResponse; learned: Observation[]; pending: Promise<Observation[]> | null }> {
  const { index, now, memory } = d, { patterns, routes, info, routesByNo } = index, names = { routes, stops: index.stops }, clock = istClock(now);
  const wantedNos = (q.routes ?? []).map(r => r.toUpperCase()), wanted = new Set(wantedNos.flatMap(n => routesByNo.get(n) ?? []));
  const idPattern = q.busId?.match(/^t(\d+)-\d+$/), followed = idPattern ? +idPattern[1] : -1;
  const relevant = patterns.filter(p => wanted.has(p.route) || p.id === followed || (q.bbox && boxesMeet(p.line.box, q.bbox)));
  const keep = (b: RadarBus) => wanted.has(patterns[b.pattern].route) || b.id === q.busId || (!!q.bbox && inBox(q.bbox, b.lng, b.lat));

  // ---- Tier 3: the timetable.
  const byRoute = new Map<string, number>(), baseline = new Map<string, RadarBus>();
  for (const p of relevant) for (const run of runningTrips(p, now, info.services)) {
    const b = busFromClock(p, names, run, now, 'scheduled');
    if (keep(b)) { baseline.set(b.id, b); byRoute.set(b.routeNo, (byRoute.get(b.routeNo) ?? 0) + 1); }
  }

  // ---- Tier 1: ask about a few routes only. Searched routes go first, then whichever visible route has waited longest.
  let livePolled = 0, liveFailed = 0, pending: Promise<Observation[]> | null = null, learned: Observation[] = [];
  let earlyLearned: Observation[] | null = null;
  const due = (no: string) => now - (memory.polledAt.get(no) ?? 0) >= REPOLL_MS;
  const queue = [...new Set([...wantedNos.filter(n => routesByNo.has(n)), ...(followed >= 0 && patterns[followed] ? [routes[patterns[followed].route][0]] : []),
    ...[...byRoute].sort((a, b) => (memory.polledAt.get(a[0]) ?? 0) - (memory.polledAt.get(b[0]) ?? 0) || b[1] - a[1]).map(([no]) => no)])].filter(due).slice(0, MAX_POLLS);
  const absorb = (no: string, vehicles: LiveVehicle[], replace: boolean) => {
    const fresh = vehicles.filter(v => now - v.fixedAt < FIX_USEFUL_MS), before = memory.matched.get(no) ?? [];
    const mine = (routesByNo.get(no.toUpperCase()) ?? []).flatMap(r => routes[r][4]).map(i => patterns[i]), found = matchVehicles(fresh, mine, info.services, before);
    for (const m of found) {
      const seen = before.find(x => x.vehicleId === m.vehicleId), late = m.delayS / 60;
      if (m.trip && (!seen || seen.fixedAt !== m.fixedAt) && now - m.fixedAt < FIX_LIVE_MS && late > -20 && late < 60)
        learned.push({ key: profileKey(no, clock.hour, clock.dayType), delayMins: late, speedKmh: m.speedMps * 3.6 });
    }
    memory.matched.set(no, replace ? found : [...before.filter(b => !found.some(f => f.vehicleId === b.vehicleId)), ...found]);
  };
  if (d.live.available()) {
    const following = q.busId ? [...memory.matched].flatMap(([no, l]) => l.filter(m => m.id === q.busId).map(m => ({ no, m })))[0] : undefined;
    queue.forEach(no => memory.polledAt.set(no, now));
    let settled = false; const timer = { id: undefined as ReturnType<typeof setTimeout> | undefined };
    const work = Promise.all([
      ...queue.map(async no => { livePolled++; try { absorb(no, await d.live.fetchRoute(no), true); } catch { liveFailed++; } }),
      ...(following && !queue.includes(following.no) ? [(async () => { try { const v = await d.live.fetchVehicle(following.m.vehicleId); if (v) absorb(following.no, [v], false); } catch { /* the last fix still stands */ } })()] : []),
    ]).then(() => { settled = true; });
    await Promise.race([work, new Promise<void>(r => { timer.id = setTimeout(r, LIVE_BUDGET_MS); })]); clearTimeout(timer.id);
    // Whatever arrives after this point is matched into memory for the next request, and learned from separately.
    if (!settled) { const late: Observation[] = [], early = learned; learned = late; pending = work.then(() => late); early.length && (earlyLearned = early); }
  }

  // ---- Tier 2: usual delay for this route, hour and kind of day.
  const visible = new Set([...byRoute.keys(), ...relevant.map(p => routes[p.route][0])]);
  let profiles = new Map<string, Profile>(), forecast: TierStatus = 'ok';
  try { profiles = await d.store.getMany([...visible].map(no => profileKey(no, clock.hour, clock.dayType))); } catch { forecast = 'down'; }

  const result = new Map(baseline), noted = new Map<string, Matched>();
  for (const no of visible) for (const m of memory.matched.get(no) ?? []) noted.set(m.id, m);
  for (const p of relevant) {
    const no = routes[p.route][0], usual = profiles.get(profileKey(no, clock.hour, clock.dayType)), usualS = usual ? usual.avg_delay_mins * 60 : 0;
    for (const run of runningTrips(p, now, info.services, 60 * 60)) {
      const id = tripId(p, run.trip), fix = noted.get(id);
      if (fix && now - fix.fixedAt < FIX_LIVE_MS) continue;                   // handled below
      const delayS = fix ? fix.delayS : usual ? usualS : null;                // a recent fix of this very bus beats the average
      if (delayS === null) continue;
      if (run.elapsed - delayS > run.dur) { result.delete(id); continue; }    // early runner that has already finished
      const b = busFromClock(p, names, run, now, 'forecast', delayS, fix?.ac);
      if (keep(b)) result.set(id, b); else result.delete(id);
    }
  }
  for (const m of noted.values()) {
    if (now - m.fixedAt >= FIX_LIVE_MS) continue;
    // Roll the fix forward to now (a minute at most) so markers don't lag; lastUpdated still reports the real fix time.
    const p = patterns[m.pattern], distM = Math.min(p.line.length, m.distM + m.speedMps * Math.min(60, Math.max(0, (now - m.fixedAt) / 1000)));
    const b = makeBus(p, names, { id: m.id, distM, dur: m.dur, delayS: m.delayS, source: 'live', updated: m.fixedAt, speedMps: m.speedMps, ac: m.ac });
    if (keep(b)) result.set(m.id, b); else result.delete(m.id);
  }

  // Too many to send? Keep live and requested buses, then thin the rest by a stable hash so nothing flickers between polls.
  let buses = [...result.values()]; const total = buses.length;
  if (total > MAX_BUSES) {
    const rank = (b: RadarBus) => (b.id === q.busId || wanted.has(patterns[b.pattern].route) ? 0 : b.source === 'live' ? 1 : 2) + ((Math.imul(b.pattern + 1, 2654435761) >>> 0) + +b.id.replace(/\D/g, '') % 997) / 2 ** 33;
    buses = buses.map(b => [rank(b), b] as const).sort((a, b) => a[0] - b[0]).slice(0, MAX_BUSES).map(x => x[1]);
  }
  const health = { live: 0, forecast: 0, scheduled: 0 }; for (const b of result.values()) health[b.source]++;
  const live: TierStatus = !d.live.enabled() ? 'off' : liveFailed && liveFailed === livePolled ? 'down' : liveFailed ? 'partial' : d.live.available() ? 'ok' : 'down';
  return { body: { now, buses, total, health, telemetry: { live, livePolled, forecast, feedVersion: info.feedVersion } }, learned: earlyLearned ?? (pending ? [] : learned), pending };
}
