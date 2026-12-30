import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchRoute, liveAvailable, LIVE_TIMEOUT_MS, parseRoute, parseStamp, resetLiveAdapter, type LiveVehicle } from '../lib/adapters/bmtcLive';
import { ema, learn, memoryStore, profileKey } from '../lib/adapters/forecastStore';
import { bearingAt, distAtShare, makeLine, pointAt, shareAtDist, snap } from '../lib/geo/snapAndInterpolate';
import { encode } from '../lib/geo/polyline';
import { transitIndex } from '../lib/gtfs/serverIndex';
import { buildRadar, matchVehicles, MAX_BUSES, MAX_POLLS, newMemory, type LiveSource } from '../lib/radar';
import { istClock, runningTrips } from '../lib/schedule';

const index = transitIndex(), WED_9AM = Date.UTC(2026, 11, 30, 3, 30), CENTRE: [number, number, number, number] = [77.55, 12.95, 77.6, 13.0];
const down: LiveSource = { available: () => true, enabled: () => true, fetchRoute: async () => { throw new Error('down'); }, fetchVehicle: async () => { throw new Error('down'); } };
const pats = (no: string) => index.routesByNo.get(no)!.flatMap(r => index.routes[r][4]).map(i => index.patterns[i]);
const vehicle = (no: string, lateS: number, at: number, withStart = true) => {
  for (const p of pats(no)) for (const run of runningTrips(p, at, index.info.services)) {
    const share = (run.elapsed - lateS) / run.dur; if (share < .2 || share > .8) continue;
    const d = distAtShare(p, share), [lng, lat] = pointAt(p.line, d), h = Math.floor(run.start / 3600) % 24, m = Math.floor(run.start / 60) % 60;
    return { p, run, d, v: { vehicleId: '77', vehicleNo: 'KA57F0001', lat: lat + .0002, lng, heading: bearingAt(p.line, d), fixedAt: at, tripStart: withStart ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : undefined } satisfies LiveVehicle };
  }
  throw new Error('no suitable trip');
};

describe('geometry', () => {
  const line = makeLine(encode([[77.6, 12.9], [77.6, 12.95], [77.65, 12.95]]));
  it('reads bearings as compass headings', () => { expect(bearingAt(line, 1000)).toBeCloseTo(0, 0); expect(bearingAt(line, line.length - 500)).toBeCloseTo(90, 0); });
  it('snaps back to the distance it came from', () => { for (const d of [0, 1234, 6000, line.length]) { const [x, y] = pointAt(line, d); expect(snap(line, x, y).distM).toBeCloseTo(d, -1); } });
  it('uses heading to pick the right half of an out-and-back route', () => {
    const loop = makeLine(encode([[77.6, 12.9], [77.6, 12.95], [77.6, 12.9]]));
    expect(snap(loop, 77.6, 12.92, { heading: 0 }).distM).toBeLessThan(loop.length / 2); expect(snap(loop, 77.6, 12.92, { heading: 180 }).distM).toBeGreaterThan(loop.length / 2);
  });
  it('keeps every bus on its line and inverts time to distance', () => { for (const p of index.patterns.filter((_, i) => i % 97 === 0)) for (const s of [.1, .5, .9]) { const d = distAtShare(p, s); expect(d).toBeLessThanOrEqual(p.line.length + 30); expect(Math.abs(distAtShare(p, shareAtDist(p, d)) - d)).toBeLessThan(2); } });
});
describe('service day', () => {
  it('knows Bengaluru time', () => { expect(istClock(WED_9AM)).toMatchObject({ hour: 9, weekday: 2, dayType: 'weekday' }); expect(istClock(Date.UTC(2027, 0, 2, 20)).weekday).toBe(6); });
  it('still runs trips that started before midnight', () => { const at = Date.UTC(2026, 11, 30, 18, 40); expect(index.patterns.some(p => runningTrips(p, at, index.info.services).some(r => r.start > 80000))).toBe(true); });
});
describe('live adapter', () => {
  beforeEach(() => { resetLiveAdapter(); vi.unstubAllGlobals(); });
  const raw = { vehicleid: 5, vehiclenumber: 'KA01', centerlat: 12.97, centerlong: 77.59, heading: 90, lastrefreshon: '30-12-2026 08:59:30', sch_tripstarttime: '8:40' };
  it('reads IST timestamps', () => expect(parseStamp('30-12-2026 09:00:00')).toBe(WED_9AM));
  it('normalises, de-duplicates and drops nonsense', () => {
    const j = { up: { mapData: [raw, { ...raw, vehicleid: 6, centerlat: 0 }, null], data: [{ vehicleDetails: [{ ...raw, lastrefreshon: '30-12-2026 08:58:00' }] }] }, down: { mapData: null } };
    expect(parseRoute(j, WED_9AM)).toEqual([expect.objectContaining({ vehicleId: '5', tripStart: '08:40', heading: 90, fixedAt: WED_9AM - 30000 })]); expect(parseRoute(null, WED_9AM)).toEqual([]);
  });
  it('gives up at the deadline, never retries, then pauses', async () => {
    vi.useFakeTimers();
    const f = vi.fn((_u: string, o: RequestInit) => new Promise((_, no) => o.signal!.addEventListener('abort', () => no(new Error('aborted'))))); vi.stubGlobal('fetch', f);
    const all = Promise.allSettled([1, 2, 3, 4].map(n => fetchRoute(`R${n}`))); await vi.advanceTimersByTimeAsync(LIVE_TIMEOUT_MS); const r = await all;
    expect(r.every(x => x.status === 'rejected')).toBe(true); expect(f).toHaveBeenCalledTimes(4); expect(liveAvailable()).toBe(false);
    await expect(fetchRoute('R5')).rejects.toThrow('paused'); expect(f).toHaveBeenCalledTimes(4); vi.useRealTimers();
  });
});
describe('forecast memory', () => {
  it('moves a fifth of the way to each new reading', () => { const a = ema(undefined, 10, 20, 1); expect(ema(a, 20, 10, 2)).toMatchObject({ avg_delay_mins: 12, avg_speed_kmh: 18, samples: 2 }); });
});
describe('waterfall', () => {
  it('falls to the timetable when everything upstream is down', async () => {
    const store = { ...memoryStore(), getMany: async () => { throw new Error('redis down'); } };
    const { body } = await buildRadar({ bbox: CENTRE }, { index, store, live: down, memory: newMemory(), now: WED_9AM });
    expect(body.buses.length).toBeGreaterThan(300); expect(body.buses.every(b => b.source === 'scheduled')).toBe(true); expect(body.telemetry).toMatchObject({ live: 'down', forecast: 'down' });
    for (const b of body.buses) { expect(b.lng).toBeGreaterThanOrEqual(CENTRE[0]); expect(b.nextStopName).toBeTruthy(); expect(Number.isFinite(b.etaMins)).toBe(true); expect(b.bearingDeg).toBeGreaterThanOrEqual(0); }
    expect(new Set(body.buses.map(b => b.id)).size).toBe(body.buses.length);
  });
  it.each([true, false])('turns a GPS fix into a live bus with the right delay (start time known: %s)', async known => {
    const { p, run, d, v } = vehicle('500-D', 240, WED_9AM, known), calls: string[] = [], store = memoryStore(), memory = newMemory();
    const live: LiveSource = { ...down, fetchRoute: async no => { calls.push(no); return no === '500-D' ? [v] : []; } };
    const { body, learned } = await buildRadar({ routes: ['500-D'] }, { index, store, live, memory, now: WED_9AM }), bus = body.buses.find(b => b.source === 'live')!;
    expect(bus.pattern).toBe(p.id); expect(Math.abs(bus.distM - d)).toBeLessThan(40); expect(calls).toEqual(['500-D']);
    if (known) { expect(bus.id).toBe(`t${p.id}-${run.trip}`); expect(bus.delayMins).toBeCloseTo(4, -1); }
    await learn(store, learned, WED_9AM);
    // The feed dies: the same bus keeps its id and becomes a forecast, and its route-mates use the learned delay.
    const later = await buildRadar({ routes: ['500-D'] }, { index, store, live: down, memory, now: WED_9AM + 5 * 60e3 });
    expect(later.body.buses.length).toBeGreaterThan(3); expect(later.body.buses.every(b => b.source === 'forecast')).toBe(true);
    const same = later.body.buses.find(b => b.id === bus.id)!; expect(same.distM).toBeGreaterThan(bus.distM);
    if (known) expect((await store.getMany([profileKey('500-D', 9, 'weekday')])).size).toBe(1);
  });
  it('never polls more than a handful of routes, and rotates between them', async () => {
    const seen: string[] = [], memory = newMemory(), live: LiveSource = { ...down, fetchRoute: async no => { seen.push(no); return []; } }, go = (now: number) => buildRadar({ bbox: CENTRE }, { index, store: memoryStore(), live, memory, now });
    await go(WED_9AM); expect(seen.length).toBe(MAX_POLLS); await go(WED_9AM + 15000); expect(new Set(seen).size).toBe(MAX_POLLS * 2);
  });
  it("doesn't keep users waiting on a slow feed, and shows its answer next time", async () => {
    const { v } = vehicle('500-D', 240, WED_9AM), memory = newMemory(), store = memoryStore(), slow: LiveSource = { ...down, fetchRoute: () => new Promise(r => setTimeout(() => r([v]), 2200)) }, t = Date.now();
    const a = await buildRadar({ routes: ['500-D'] }, { index, store, live: slow, memory, now: WED_9AM }); expect(Date.now() - t).toBeLessThan(1800);
    expect(a.body.health.live).toBe(0); expect(a.body.telemetry.live).toBe('ok'); expect((await a.pending)!.length).toBe(1);
    const b = await buildRadar({ routes: ['500-D'] }, { index, store, live: slow, memory, now: WED_9AM + 5000 }); expect(b.body.health.live).toBe(1);
  });
  it('places real BMTC positions (captured 30 Dec 2026) on the right trip and in the right direction', () => {
    const f = JSON.parse(readFileSync('tests/fixtures/bmtc-2026-12-30.json', 'utf8'));
    for (const [no, dirs] of Object.entries(f.routes) as [string, string[][]][]) {
      const ps = pats(no).sort((a, b) => a.id - b.id); let started = 0, placed = 0, onTrip = 0;
      dirs.forEach((rows, d) => {
        const want = ps[d], ends: LiveVehicle['ends'] = [pointAt(want.line, 0), pointAt(want.line, want.line.length)];
        const vs = rows.map(r => { const [id, lat, lng, heading, at, start] = r.split('|'); return { vehicleId: id, vehicleNo: '', lat: +lat, lng: +lng, heading: +heading, tripStart: start, fixedAt: parseStamp(at)!, ends } satisfies LiveVehicle; });
        const begun = vs.filter(v => { const [h, m] = v.tripStart.split(':'); return +h * 60 + +m <= 12 * 60 + 45; }), got = matchVehicles(vs, ps, index.info.services, []);
        started += begun.length; placed += got.length; onTrip += got.filter(m => m.trip).length;
        expect(got.every(m => m.pattern === want.id)).toBe(true); expect(got.every(m => begun.some(v => v.vehicleId === m.vehicleId))).toBe(true);
      });
      console.log(`${no}: ${placed} of ${started} running buses placed, ${onTrip} tied to a timetabled trip`); expect(placed).toBe(started); expect(onTrip / started).toBeGreaterThan(.75);
    }
  });
  it('caps the city view but reports the true total, quickly', async () => {
    const t = performance.now(), { body } = await buildRadar({ bbox: [77.2, 12.6, 78, 13.4] }, { index, store: memoryStore(), live: down, memory: newMemory(), now: WED_9AM });
    expect(body.buses.length).toBe(MAX_BUSES); expect(body.total).toBeGreaterThan(4500); expect(performance.now() - t).toBeLessThan(1000);
  });
});
