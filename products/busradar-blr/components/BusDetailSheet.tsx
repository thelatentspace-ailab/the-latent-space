'use client';
import { useEffect, useState } from 'react';
import { BASE } from '@/lib/client/base';
import { loadPattern } from '@/lib/client/data';
import { nextStopIndex, shareAtDist, type Pattern } from '@/lib/geo/snapAndInterpolate';
import type { RadarBus } from '@/lib/gtfs/types';
import { clock, Close, mins, SERVICE_LABEL, short, SourceBadge, TYPE_COLOUR } from './ui';

interface Props { bus: RadarBus; /** performance.now() the position describes */ at: number; ended: boolean; stopNames(i: number): string; onClose(): void; onStop(i: number): void }

const ago = (ms: number) => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 60 ? `${s}s ago` : `${Math.floor(s / 60)} min ago`; };

export default function BusDetailSheet({ bus, at, ended, stopNames, onClose, onStop }: Props) {
  const [p, setP] = useState<Pattern | null>(null), [, tick] = useState(0), [shared, setShared] = useState('');
  useEffect(() => { let on = true; setP(null); if (bus.pattern >= 0) loadPattern(bus.pattern).then(x => { if (on) setP(x ?? null); }, () => {}); return () => { on = false; }; }, [bus.pattern]);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 1000); return () => clearInterval(t); }, []);

  // Roll the last known position forward so the countdown doesn't freeze between updates.
  const along = bus.distM + bus.speedMps * Math.min(75, Math.max(0, (performance.now() - at) / 1000)), trip = bus.id.match(/^t\d+-(\d+)$/), dur = p ? (trip ? p.trips[+trip[1] * 3 + 1] : p.trips[1]) : 0;
  const next = p ? nextStopIndex(p, along) : 0, share = p ? shareAtDist(p, along) : 0, etaTo = (i: number) => (p ? Math.max(0, (p.curve[i] / 1e5 - share) * dur / 60) : 0), eta = p ? etaTo(next) : bus.etaMins;
  const share_ = async () => {
    const url = `${location.origin}${BASE || '/'}?bus=${encodeURIComponent(bus.id)}&route=${encodeURIComponent(bus.routeNo)}`;
    try { await navigator.clipboard.writeText(url); setShared('Link copied'); } catch { if (navigator.share) { try { await navigator.share({ url }); } catch { /* closed */ } } else setShared(url); }
    setTimeout(() => setShared(''), 2500);
  };
  return (
    <section aria-label={`Bus ${bus.routeNo}`} className="card rise flex max-h-[50dvh] flex-col overflow-hidden !rounded-b-none pb-[env(safe-area-inset-bottom)] md:max-h-[62dvh] md:!rounded-b-[18px]">
      <header className="flex items-start gap-2 pl-4 pr-1.5 pt-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5"><b className="led text-xl">{bus.routeNo}</b><span className="inline-flex items-center gap-1.5 rounded-md bg-well px-2 py-0.5 text-sm font-semibold"><i aria-hidden className="h-3.5 w-2 rounded-[3px]" style={{ background: TYPE_COLOUR[bus.serviceType] }} />{SERVICE_LABEL[bus.serviceType]}, {bus.ac ? 'AC' : 'non-AC'}</span></div>
          <p className="mt-1.5 text-[15px] leading-snug">{short(bus.origin)} <span className="text-soft">→</span> <b className="font-semibold">{short(bus.destination)}</b></p>
        </div>
        {!ended && <button onClick={share_} aria-label="Share this bus" className="mt-0.5 min-h-10 shrink-0 rounded-full bg-ink px-4 text-sm font-semibold text-panel">Share</button>}
        <Close onClick={onClose} label="Close bus details" />
      </header>
      <p role="status" className={shared ? 'mx-4 mt-2 break-all rounded-lg bg-well px-3 py-2 text-sm font-semibold' : 'sr-only'}>{shared}</p>
      {ended ? <p className="px-4 py-4">This trip has finished, or the bus has dropped out of view.</p> : <>
        <div className="mx-4 mt-3 flex items-end justify-between gap-4 border-t border-line pt-3">
          <div className="min-w-0"><p className="text-sm text-soft">Next stop</p><p className="truncate text-lg font-semibold leading-tight">{short(p ? stopNames(p.stops[next]) : bus.nextStopName)}</p></div>
          <p className="shrink-0 text-2xl font-bold tabular-nums">{mins(eta)}</p>
        </div>
        <div className="mx-4 mt-2 flex flex-wrap items-center justify-between gap-x-4 pb-1"><SourceBadge source={bus.source} /><span className="text-sm text-soft">{bus.source === 'live' ? `Updated ${ago(bus.lastUpdated)}` : `Estimated ${ago(bus.lastUpdated)}`}{bus.source !== 'scheduled' && Math.abs(bus.delayMins) >= 2 ? `, ${Math.abs(bus.delayMins)} min ${bus.delayMins > 0 ? 'late' : 'early'}` : ''}</span></div>
        <ol className="mt-1 flex-1 overflow-y-auto overscroll-contain border-t border-line px-4 py-2" aria-label="Remaining stops" tabIndex={0}>
          {!p && <li className="py-3 text-soft">Loading stops…</li>}
          {p?.stops.slice(next).map((s, k) => { const i = next + k, last = i === p.stops.length - 1; return (
            <li key={i} className="relative flex gap-3 pl-1"><span aria-hidden className="relative flex w-4 justify-center">{!last && <i className="absolute bottom-[-12px] top-5 w-0.5 bg-[#1d5fd1] dark:bg-[#60a5fa]" />}<i className={`mt-3.5 size-3 rounded-full border-[2.5px] border-[#1d5fd1] dark:border-[#60a5fa] ${k === 0 || last ? 'bg-[#1d5fd1] dark:bg-[#60a5fa]' : 'bg-panel'}`} /></span>
              <button onClick={() => onStop(s)} className={`flex min-h-10 flex-1 items-center justify-between gap-3 text-left text-[15px] leading-tight ${k === 0 || last ? 'font-semibold' : ''}`}><span>{short(stopNames(s))}</span><span className="whitespace-nowrap text-sm tabular-nums text-soft">{clock(Date.now() + etaTo(i) * 6e4)}</span></button></li>); })}
        </ol>
      </>}
    </section>
  );
}
