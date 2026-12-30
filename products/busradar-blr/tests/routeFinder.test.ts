import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildGraph, buildPlaces, findJourneys, searchPlaces } from '../lib/routing/routeFinder';
const read = (f: string) => JSON.parse(readFileSync(`public/data/${f}.json`, 'utf8'));
const stops = read('stops'), g = buildGraph(read('graph-adjacency'), read('routes'), stops, read('shapes-index')), places = buildPlaces(stops, read('graph-adjacency'));
const first = (q: string) => searchPlaces(places, q)[0];

describe('place search', () => {
  it.each([['majestic', /Kempegowda Bus Station/], ['silk board', /Silk Board/i], ['hebbal', /Hebbal/], ['marathahali', /Marath/], ['banashankri', /Banashankari/], ['airport', /International Airport/], ['whitefield', /white ?field/i], ['krpuram', /K ?R ?Pura/i]])('%s', (q, want) => expect(first(q).name).toMatch(want));
  it('returns nothing for nonsense', () => expect(searchPlaces(places, 'zzqqxx')).toEqual([]));
});
describe('journeys', () => {
  it.each([['silk board', 'hebbal'], ['majestic', 'kadugodi'], ['majestic', 'airport'], ['banashankari', 'marathahalli'], ['jayanagar', 'yelahanka'], ['electronic city', 'whitefield']])('%s to %s', (a, b) => {
    const t = performance.now(), js = findJourneys(g, first(a), first(b)), ms = performance.now() - t;
    console.log(`${first(a).name} > ${first(b).name} (${ms.toFixed(0)} ms): ` + js.map(j => `${j.legs.map(l => l.routeNo).join(' > ')} ${Math.round(j.totalMins)}m Rs${j.fare}`).join(' | '));
    expect(js.length).toBeGreaterThan(0); expect(ms).toBeLessThan(500);
    const firstChange = js.findIndex(j => j.legs.length === 2); if (firstChange >= 0) expect(js.slice(firstChange).every(j => j.legs.length === 2)).toBe(true);
    for (const j of js) for (const l of j.legs) { const s = g.file.patterns[l.pattern][1]; expect(s[l.boardPos]).toBe(l.board); expect(s[l.alightPos]).toBe(l.alight); expect(l.alightPos).toBeGreaterThan(l.boardPos); expect(l.rideMins).toBeGreaterThan(0); }
  });
});
