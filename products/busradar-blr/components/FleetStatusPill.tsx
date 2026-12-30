'use client';
import { useState } from 'react';
import type { RadarState } from '@/lib/client/useRadar';
import type { BusSource } from '@/lib/gtfs/types';
import { SourceBadge } from './ui';

const WORD: Record<BusSource, string> = { live: 'Live', forecast: 'Forecast', scheduled: 'Timetable' };
const MEANS: Record<BusSource, string> = { live: 'Green dot. Position from the bus\'s own GPS in the last 3 minutes.', forecast: 'Amber dot. Timetable adjusted by how late this route usually runs, or by the bus\'s last GPS fix.', scheduled: 'Shown pale. Where the timetable says the bus should be; it may be early, late or not running.' };

export default function FleetStatusPill({ radar }: { radar: RadarState }) {
  const [open, setOpen] = useState(false), h = radar.data?.health, sum = h ? h.live + h.forecast + h.scheduled : 0, kinds = ['live', 'forecast', 'scheduled'] as BusSource[];
  const share = (k: BusSource) => (h && sum ? Math.max(h[k] ? 1 : 0, Math.round((h[k] / sum) * 100)) : 0), shown = kinds.filter(k => share(k) > 0);
  const live = radar.data?.telemetry.live;
  return (
    <div className="relative z-20">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="How accurate are these positions?" className="card flex min-h-10 items-center gap-2.5 whitespace-nowrap !rounded-full px-3 max-[380px]:gap-2 max-[380px]:px-2.5 [&_span]:max-[380px]:text-[12.5px]">
        {!radar.data ? <span className="text-sm text-soft">Loading buses…</span> : !sum ? <span className="text-sm font-semibold">0 buses</span> : shown.map(k => <SourceBadge key={k} source={k}>{WORD[k]} {share(k)}%</SourceBadge>)}
      </button>
      {open && radar.data && (
        <div className="card rise absolute right-0 top-12 z-20 w-[min(88vw,330px)] p-4 text-[15px]">
          <p className="font-semibold">{radar.data.total.toLocaleString('en-IN')} buses in this view</p>
          {radar.data.total > radar.data.buses.length && <p className="mt-1 text-soft">Showing {radar.data.buses.length.toLocaleString('en-IN')} of them. Zoom in to see every bus.</p>}
          <dl className="mt-3 grid gap-2.5">{kinds.map(k => <div key={k}><dt><SourceBadge source={k}>{WORD[k]} {share(k)}%</SourceBadge></dt><dd className="text-sm leading-snug text-soft">{MEANS[k]}</dd></div>)}</dl>
          {(radar.offline || live === 'down' || live === 'off') && <p className="mt-3 border-t border-line pt-3 text-sm">{radar.offline ? 'Our server can\'t be reached, so your phone is working from the timetable.' : 'BMTC\'s live feed isn\'t answering, so positions are estimated.'}</p>}
          <p className="mt-3 border-t border-line pt-3 text-sm text-soft">Unofficial. Not run by or affiliated with BMTC.</p>
        </div>
      )}
    </div>
  );
}
