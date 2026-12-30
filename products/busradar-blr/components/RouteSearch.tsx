'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { API, BASE } from '@/lib/client/base';
import { loadInfo, loadPattern, loadSearch } from '@/lib/client/data';
import { shareAtDist } from '@/lib/geo/snapAndInterpolate';
import type { BusesResponse, BusSource } from '@/lib/gtfs/types';
import { findJourneys, searchPlaces, type Journey, type NamedPlace, type Place } from '@/lib/routing/routeFinder';
import { nextAtStop } from '@/lib/schedule';
import { clock, Close, mins, short, SourceBadge } from './ui';

export interface Arrival { inMins: number; source: BusSource; busId: string; at: number }
export interface RankedJourney extends Journey { next: Arrival | null; total: number }
interface Props { nearest: Place | null; from: Place | null; to: Place | null; onEnds(from: Place | null, to: Place | null): void; chosen: RankedJourney | null; onChoose(j: RankedJourney | null): void; stopNames(i: number): string; onOpenBus(id: string, routeNo: string): void }

/** When the next bus you can still walk to reaches your stop, from whichever tier knows best. */
async function nextBus(j: Journey, radar: BusesResponse | null): Promise<Arrival | null> {
  const leg = j.legs[0], info = await loadInfo(), now = Date.now(), found: Arrival[] = [];
  for (const id of leg.alternatives) {
    const p = await loadPattern(id), pos = p?.stops.indexOf(leg.board) ?? -1; if (!p || pos < 0) continue; const tracked = new Set<string>();
    for (const b of radar?.buses ?? []) {
      if (b.pattern !== id) continue; tracked.add(b.id); if (b.distM > p.dist[pos] + 30) continue;
      const trip = b.id.match(/^t\d+-(\d+)$/), dur = trip ? p.trips[+trip[1] * 3 + 1] : p.trips[1];
      found.push({ inMins: (p.curve[pos] / 1e5 - shareAtDist(p, b.distM)) * dur / 60, source: b.source, busId: b.id, at: b.lastUpdated });
    }
    for (const n of nextAtStop(p, pos, now, info.services, 4)) { const bid = `t${id}-${n.trip}`; if (!tracked.has(bid)) found.push({ inMins: n.inS / 60, source: 'scheduled', busId: bid, at: now }); }
  }
  return found.filter(a => a.inMins >= j.walkToMins - 1).sort((a, b) => a.inMins - b.inMins)[0] ?? null;
}
async function rank(js: Journey[]): Promise<RankedJourney[]> {
  const nos = [...new Set(js.map(j => j.legs[0].routeNo))].slice(0, 6); let radar: BusesResponse | null = null;
  try { const r = await fetch(`${API}?routes=${encodeURIComponent(nos.join(','))}`, { signal: AbortSignal.timeout(5000) }); if (r.ok) radar = await r.json(); } catch { /* the timetable still answers below */ }
  const out = await Promise.all(js.map(async j => {
    const next = await nextBus(j, radar).catch(() => null), later = j.legs.slice(1).reduce((n, l) => n + Math.min(45, l.headwayMins / 2) + l.rideMins, 0) + (j.legs.length > 1 ? 3 + j.changeWalkMins : 0);
    return { ...j, next, total: next ? next.inMins + j.legs[0].rideMins + later + j.walkFromMins : j.totalMins };
  }));
  // A little weight on price, so a Rs 275 airport coach doesn't top the list for being a minute quicker than a Rs 40 bus.
  const cost = (j: RankedJourney) => j.total + (j.fare ?? 0) / 40;
  return out.sort((a, b) => a.legs.length - b.legs.length || cost(a) - cost(b));
}
export function ArrivalBadge({ a }: { a: Arrival | null }) {
  if (!a) return <span className="text-sm text-soft">No bus soon</span>;
  if (a.source === 'live') return <SourceBadge source="live">Live: {Math.round(a.inMins) < 1 ? 'arriving now' : `${mins(a.inMins)} away`}</SourceBadge>;
  if (a.source === 'forecast') return <SourceBadge source="forecast">Est: ~{mins(a.inMins)}</SourceBadge>;
  return <SourceBadge source="scheduled">Scheduled {clock(Date.now() + a.inMins * 6e4)}</SourceBadge>;
}

function PlaceField({ label, value, placeholder, places, onPick, autoFocus }: { label: string; value: Place | null; placeholder: string; places: NamedPlace[] | null; onPick(p: Place | null): void; autoFocus?: boolean }) {
  const [text, setText] = useState(value ? short(value.name) : ''), [open, setOpen] = useState(false), input = useRef<HTMLInputElement>(null);
  useEffect(() => { setText(value ? short(value.name) : ''); }, [value]);
  const hits = useMemo(() => (open && places ? searchPlaces(places, text) : []), [open, places, text]);
  const pick = (p: Place) => { setOpen(false); setText(short(p.name)); onPick(p); input.current?.blur(); };
  return (
    <div className="border-line [&+&]:border-t">
      <label className="flex items-center gap-3 px-4"><span className="w-10 shrink-0 text-sm text-soft">{label}</span>
        <input ref={input} autoFocus={autoFocus} value={text} placeholder={placeholder} autoComplete="off" enterKeyHint="search" role="combobox" aria-expanded={open && hits.length > 0} aria-label={label}
          onFocus={e => { setOpen(true); e.target.select(); }} onBlur={() => setTimeout(() => setOpen(false), 180)} onChange={e => { setText(e.target.value); setOpen(true); }}
          onKeyDown={e => { if (e.key === 'Enter' && hits[0]) pick(hits[0]); }} className="h-12 min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-soft" />
      </label>
      {open && text.trim().length > 1 && (
        <ul className="border-t border-line pb-1" role="listbox">
          {!places && <li className="px-4 py-3 text-sm text-soft">Loading stops…</li>}
          {places && !hits.length && <li className="px-4 py-3 text-sm text-soft">No stop matches. Try a landmark or area name.</li>}
          {hits.map(p => <li key={p.stops[0]}><button onMouseDown={e => e.preventDefault()} onClick={() => pick(p)} className="min-h-11 w-full px-4 py-2 text-left hover:bg-well">{short(p.name)}</button></li>)}
        </ul>
      )}
    </div>
  );
}

export default function RouteSearch({ nearest, from, to, onEnds, chosen, onChoose, stopNames, onOpenBus }: Props) {
  const [open, setOpen] = useState(false), [places, setPlaces] = useState<NamedPlace[] | null>(null), [list, setList] = useState<RankedJourney[] | null>(null), [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const start = from ?? nearest, expanded = open || !!to;
  useEffect(() => { if (expanded && !places) loadSearch().then(s => setPlaces(s.places), () => setState('failed')); }, [expanded, places]);
  useEffect(() => {
    if (!start || !to) { setList(null); return; }
    let on = true; setState('busy'); setList(null);
    const go = async () => { const { graph } = await loadSearch(), js = findJourneys(graph, start, to), ranked = await rank(js); if (on) { setList(ranked); setState('idle'); } };
    go().catch(() => { if (on) setState('failed'); });
    return () => { on = false; };
  }, [start, to]);
  // Keep the arrival badges honest while the list is open.
  useEffect(() => { if (!list?.length) return; const t = setInterval(() => { if (!document.hidden) rank(list).then(setList, () => {}); }, 30_000); return () => clearInterval(t); }, [list]);
  const clear = () => { setOpen(false); setList(null); setState('idle'); onChoose(null); onEnds(null, null); };

  if (!expanded) return (
    <div className="flex gap-2">
    {BASE && <a href="/products" aria-label="Back to The Latent Space products" className="card grid size-13 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg></a>}
    <button onClick={() => setOpen(true)} className="card flex min-h-13 min-w-0 flex-1 items-center gap-3 px-4 text-left text-[17px]">
      <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      <span className="text-soft">Where do you want to go?</span>
    </button>
    </div>
  );
  if (chosen) return (
    <div className="card flex items-center gap-2 py-2 pl-4 pr-1.5">
      <button onClick={() => onChoose(null)} className="min-w-0 flex-1 text-left" aria-label="Back to all options"><span className="flex flex-wrap items-center gap-1.5">{chosen.legs.map((l, i) => <span key={i} className="flex items-center gap-1.5">{i > 0 && <span className="text-soft" aria-label="then">→</span>}<b className="led text-sm">{l.routeNo}</b></span>)}</span><span className="mt-1 block truncate text-sm text-soft">to {short(to!.name)}, about {mins(chosen.total)}</span></button>
      <Close onClick={clear} label="Clear route" />
    </div>
  );
  return (
    <div className="card flex max-h-[calc(100dvh-24px)] flex-col overflow-hidden">
      <div className="flex items-start"><div className="min-w-0 flex-1"><PlaceField label="From" value={start} placeholder="Nearest stop" places={places} onPick={p => onEnds(p, to)} /><PlaceField label="To" value={to} placeholder="Stop or area" places={places} onPick={p => onEnds(from, p)} autoFocus={!to} /></div><div className="p-0.5"><Close onClick={clear} label="Close search" /></div></div>
      {!start && to && <p className="border-t border-line px-4 py-3 text-sm">Choose where you're starting from.</p>}
      {state === 'busy' && <p className="border-t border-line px-4 py-4 text-soft" role="status">Finding buses…</p>}
      {state === 'failed' && <p className="border-t border-line px-4 py-4" role="alert">Search couldn't load. Check your connection and try again.</p>}
      {list && !list.length && <p className="border-t border-line px-4 py-4">No bus, or pair of buses, links these two places. Try a bigger stop nearby.</p>}
      {list && list.length > 0 && (
        <ul className="overflow-y-auto overscroll-contain border-t border-line">
          {list.map((j, i) => (
            <li key={j.legs.map(l => l.pattern).join()} className="border-line [&+li]:border-t">
              {(i === 0 || list[i - 1].legs.length !== j.legs.length) && <h3 className="px-4 pt-3 text-sm font-semibold text-soft">{j.legs.length === 1 ? 'Direct' : 'One change'}</h3>}
              <button onClick={() => onChoose(j)} className="w-full px-4 pb-3 pt-2 text-left hover:bg-well">
                <span className="flex items-center justify-between gap-3"><span className="flex flex-wrap items-center gap-1.5">{j.legs.map((l, k) => <span key={k} className="flex items-center gap-1.5">{k > 0 && <span className="text-soft">→</span>}<b className="led">{l.routeNo}</b></span>)}</span><b className="whitespace-nowrap text-lg tabular-nums">{mins(j.total)}</b></span>
                <span className="mt-1.5 flex items-center justify-between gap-3"><ArrivalBadge a={j.next} />{j.fare !== null && <span className="whitespace-nowrap text-sm text-soft">about ₹{j.fare}</span>}</span>
                <span className="mt-1 block text-sm leading-snug text-soft">{j.walkToMins >= 1.5 ? `Walk ${mins(j.walkToMins)} to ` : 'From '}{short(stopNames(j.legs[0].board))}{j.legs.length > 1 && <>. Change at <span className="text-ink">{short(stopNames(j.legs[0].alight))}</span></>}{j.walkFromMins >= 2 && `. ${mins(j.walkFromMins)} walk at the end`}</span>
              </button>
              {j.next && j.next.source !== 'scheduled' && <button onClick={() => { onChoose(j); onOpenBus(j.next!.busId, j.legs[0].routeNo); }} className="mb-2 ml-4 min-h-11 pr-4 text-sm font-semibold underline underline-offset-4">Follow this bus</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
