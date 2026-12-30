'use client';
import { useEffect, useRef, useState } from 'react';
import type { BBox, BusesResponse } from '../gtfs/types';
import { API } from './base';
import { localRadar } from './data';

export interface RadarState { data: BusesResponse | null; /** performance.now() at the moment the data describes */ at: number; offline: boolean }
const POLL_MS = 15_000;

/** Snapping the view to a coarse grid lets neighbours share one CDN cache entry. */
function snapBox(b: BBox): string {
  const g = b[2] - b[0] > .4 ? .1 : b[2] - b[0] > .12 ? .04 : .02, dn = (v: number) => (Math.floor(v / g) * g).toFixed(2), up = (v: number) => (Math.ceil(v / g) * g).toFixed(2);
  return [dn(b[0]), dn(b[1]), up(b[2]), up(b[3])].join(',');
}
/** Polls while the tab is visible. The previous buses stay on screen until something newer replaces them. */
export function useRadar(bbox: BBox | null, routes: string[], busId: string | null): RadarState {
  const [state, set] = useState<RadarState>({ data: null, at: 0, offline: false });
  const box = bbox ? snapBox(bbox) : '', key = `${box}|${routes.join(',')}|${busId ?? ''}`, run = useRef(0);
  useEffect(() => {
    if (!box && !routes.length && !busId) return;
    const id = ++run.current, ctl = new AbortController(); let timer: ReturnType<typeof setTimeout>, last = 0;
    const tick = async () => {
      last = Date.now();
      const q = new URLSearchParams(); if (box) q.set('bbox', box); if (routes.length) q.set('routes', routes.join(',')); if (busId) q.set('bus', busId);
      try {
        const res = await fetch(`${API}?${q}`, { signal: AbortSignal.any([ctl.signal, AbortSignal.timeout(6000)]) });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json() as BusesResponse;
        // Date + Age tell us the server's clock even through the CDN, so a phone with the wrong time still works.
        const server = Date.parse(res.headers.get('date') ?? '') + (Number(res.headers.get('age')) || 0) * 1000, old = Math.max(0, Math.min(60_000, (Number.isFinite(server) ? server : Date.now()) - data.now));
        if (id === run.current) set({ data, at: performance.now() - old, offline: false });
      } catch {
        if (ctl.signal.aborted) return;
        try { const data = await localRadar(box ? box.split(',').map(Number) as BBox : null, routes, busId ?? undefined); if (id === run.current) set({ data, at: performance.now(), offline: true }); }
        catch { if (id === run.current) set(s => ({ ...s, offline: true })); }
      }
      if (id === run.current && !document.hidden) timer = setTimeout(tick, POLL_MS);
    };
    const wake = () => { if (!document.hidden && Date.now() - last > POLL_MS - 1000) { clearTimeout(timer); tick(); } };
    timer = setTimeout(tick, state.data ? 250 : 0); document.addEventListener('visibilitychange', wake);
    return () => { clearTimeout(timer); ctl.abort(); document.removeEventListener('visibilitychange', wake); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}
