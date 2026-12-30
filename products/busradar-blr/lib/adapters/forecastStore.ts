/**
 * Tier 2 memory: how late and how fast each route usually runs, per hour and day type.
 * Uses Upstash Redis / Vercel KV over REST when its env vars exist, otherwise the server's own memory.
 */
export interface Profile { avg_delay_mins: number; avg_speed_kmh: number; samples: number; updatedAt: number }
export interface Observation { key: string; delayMins: number; speedKmh: number }
export interface ForecastStore { kind: 'redis' | 'memory'; getMany(keys: string[]): Promise<Map<string, Profile>>; putMany(p: Map<string, Profile>): Promise<void> }

export const ALPHA = 0.2;
export const profileKey = (routeId: string, hour: number, dayType: 'weekday' | 'weekend') => `${routeId}|${hour}|${dayType}`;

export function ema(old: Profile | undefined, delayMins: number, speedKmh: number, now: number): Profile {
  if (!old) return { avg_delay_mins: delayMins, avg_speed_kmh: speedKmh, samples: 1, updatedAt: now };
  const mix = (a: number, b: number) => Math.round((a + ALPHA * (b - a)) * 100) / 100;
  return { avg_delay_mins: mix(old.avg_delay_mins, delayMins), avg_speed_kmh: mix(old.avg_speed_kmh, speedKmh), samples: old.samples + 1, updatedAt: now };
}

export function memoryStore(seed: Iterable<[string, Profile]> = []): ForecastStore {
  const m = new Map(seed);
  return { kind: 'memory', async getMany(keys) { return new Map(keys.flatMap(k => { const v = m.get(k); return v ? [[k, v] as [string, Profile]] : []; })); }, async putMany(p) { p.forEach((v, k) => m.set(k, v)); } };
}
const isProfile = (v: any): v is Profile => v && Number.isFinite(v.avg_delay_mins) && Number.isFinite(v.avg_speed_kmh);

/** Talks to Redis over HTTPS, so there's no client library or connection to manage. Reads are cached for a minute. */
export function redisStore(url: string, token: string): ForecastStore {
  const PREFIX = 'busradar:v1:', TTL_S = 60 * 86400, cache = new Map<string, { at: number; v?: Profile }>();
  const call = async (cmd: unknown[]) => {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(400), cache: 'no-store' });
    if (!r.ok) throw new Error(`Redis answered ${r.status}`);
    return (await r.json()).result;
  };
  return {
    kind: 'redis',
    async getMany(keys) {
      const now = Date.now(), need = keys.filter(k => (cache.get(k)?.at ?? 0) < now - 60_000);
      if (cache.size > 20_000) cache.clear();
      if (need.length) {
        const got = await call(['MGET', ...need.map(k => PREFIX + k)]) as (string | null)[];
        need.forEach((k, i) => { let v: unknown; try { v = got[i] ? JSON.parse(got[i]!) : undefined; } catch { /* unreadable entry counts as missing */ } cache.set(k, { at: now, v: isProfile(v) ? v : undefined }); });
      }
      return new Map(keys.flatMap(k => { const v = cache.get(k)?.v; return v ? [[k, v] as [string, Profile]] : []; }));
    },
    async putMany(p) {
      const now = Date.now(); p.forEach((v, k) => cache.set(k, { at: now, v }));
      const r = await fetch(`${url.replace(/\/$/, '')}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify([...p].map(([k, v]) => ['SET', PREFIX + k, JSON.stringify(v), 'EX', TTL_S])), signal: AbortSignal.timeout(2000), cache: 'no-store' });
      if (!r.ok) throw new Error(`Redis answered ${r.status}`);
    },
  };
}
let shared: ForecastStore | null = null;
export function forecastStore(): ForecastStore {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return (shared ??= url && token ? redisStore(url, token) : memoryStore());
}
/** Folds a batch of live observations into the averages: one update per key, using the batch mean. */
export async function learn(store: ForecastStore, seen: Observation[], now: number) {
  if (!seen.length) return;
  const by = new Map<string, Observation[]>(); for (const o of seen) { const l = by.get(o.key); if (l) l.push(o); else by.set(o.key, [o]); }
  const old = await store.getMany([...by.keys()]), out = new Map<string, Profile>(), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  by.forEach((l, k) => out.set(k, ema(old.get(k), mean(l.map(o => o.delayMins)), mean(l.map(o => o.speedKmh)), now)));
  await store.putMany(out);
}
