/** The /api/buses endpoint as a plain Vercel function, for hosting BusRadar inside a site that isn't Next.js. */
import { transitIndex, transitIndexFrom } from '../lib/gtfs/serverIndex';
import { handleBuses } from '../lib/handler';

/** What @vercel/functions' waitUntil does, without the package: ask the platform to stay awake until the promise settles. */
function waitUntil(p: Promise<unknown>) {
  const holder = (globalThis as any)[Symbol.for('@vercel/request-context')];
  holder?.get?.()?.waitUntil?.(p);
}
const DATA = 'products/busradar-blr/data';
export function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const index = () => { try { return transitIndex([`public/${DATA}`, `dist/${DATA}`]); } catch { return transitIndexFrom(`${url.origin}/${DATA}`); } };
  return handleBuses(url, index, waitUntil);
}
