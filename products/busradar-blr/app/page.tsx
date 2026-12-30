'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BusDetailSheet from '@/components/BusDetailSheet';
import type { MapFocus, MapMove } from '@/components/BusMap';
import BusTypes from '@/components/BusTypes';
import FleetStatusPill from '@/components/FleetStatusPill';
import NearbyStops, { type NearStop } from '@/components/NearbyStops';
import RouteSearch, { type RankedJourney } from '@/components/RouteSearch';
import { loadPattern, loadStops } from '@/lib/client/data';
import { useRadar } from '@/lib/client/useRadar';
import { inBox, metresBetween, type Pattern } from '@/lib/geo/snapAndInterpolate';
import type { BBox, RadarBus, ServiceType, StopsFile } from '@/lib/gtfs/types';
import { buildPlaces, walkMins, type Place } from '@/lib/routing/routeFinder';

const BusMap = dynamic(() => import('@/components/BusMap'), { ssr: false });
const MAJESTIC = { lng: 77.5727, lat: 12.9767 }, CITY: BBox = [77.2, 12.6, 78.0, 13.4];
const NO_FOCUS: MapFocus = { paths: [], stops: [], patterns: [] };

export default function Home() {
  const [bbox, setBbox] = useState<BBox | null>(null), [user, setUser] = useState<{ lng: number; lat: number } | null>(null), [located, setLocated] = useState(false);
  const [stops, setStops] = useState<StopsFile | null>(null), [selected, setSelected] = useState<string | null>(null), [linkRoute, setLinkRoute] = useState<string | null>(null);
  const [from, setFrom] = useState<Place | null>(null), [to, setTo] = useState<Place | null>(null), [journey, setJourney] = useState<RankedJourney | null>(null);
  const [move, setMove] = useState<MapMove | null>(null), [focus, setFocus] = useState<MapFocus>(NO_FOCUS), [notice, setNotice] = useState(''), [only, setOnly] = useState<ServiceType | null>(null), moves = useRef(0), fresh = useRef(false);
  const go = useCallback((m: Omit<MapMove, 'key'>) => setMove({ ...m, key: ++moves.current }), []);

  // First load: stops, a shared link if there is one, then the user's position.
  useEffect(() => {
    loadStops().then(setStops, () => {});
    const q = new URLSearchParams(location.search), bus = q.get('bus'), route = q.get('route'); if (bus) { setSelected(bus); setLinkRoute(route); fresh.current = true; }
    if (!navigator.geolocation) { setLocated(true); return; }
    navigator.geolocation.getCurrentPosition(p => {
      const u = { lng: p.coords.longitude, lat: p.coords.latitude }; setLocated(true);
      if (!inBox(CITY, u.lng, u.lat)) { setNotice('You\'re outside Bengaluru, so the map starts at Majestic.'); return; }
      setUser(u); if (!bus) go({ ...u, zoom: 15 });
    }, () => setLocated(true), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 });
  }, [go]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), 6000); return () => clearTimeout(t); }, [notice]);

  const routes = useMemo(() => [...new Set([...(journey?.legs.map(l => l.routeNo) ?? []), ...(linkRoute ? [linkRoute] : [])])], [journey, linkRoute]);
  const radar = useRadar(bbox, routes, selected);
  const stopNames = useCallback((i: number) => (stops ? stops.names[stops.stops[i][0]] : ''), [stops]);

  const near = useMemo<NearStop[]>(() => {
    if (!stops) return []; const c = user ?? MAJESTIC;
    return buildPlaces(stops).map(p => { const m = Math.min(...p.stops.map(s => metresBetween(c.lng, c.lat, stops.stops[s][2] / 1e5, stops.stops[s][1] / 1e5))); return { ...p, m: m * 1.3, walk: walkMins(m) }; }).sort((a, b) => a.m - b.m).slice(0, 3);
  }, [stops, user]);

  // The selected bus, remembered so the sheet can say so when its trip ends.
  const [kept, setKept] = useState<RadarBus | null>(null), current = radar.data?.buses.find(b => b.id === selected) ?? null;
  useEffect(() => {
    if (!selected) { setKept(null); return; }
    if (current) { setKept(current); if (fresh.current) { fresh.current = false; go({ lng: current.lng, lat: current.lat, zoom: 15 }); } return; }
    if (fresh.current && radar.data) {                                 // opened from a link whose bus has gone
      fresh.current = false; const same = radar.data.buses.find(b => b.routeNo === linkRoute); setSelected(null);
      setNotice(same ? `That bus has finished its trip. Here's another ${linkRoute}.` : 'That bus has finished its trip.'); if (same) { setSelected(same.id); go({ lng: same.lng, lat: same.lat, zoom: 14.5 }); }
    }
  }, [selected, current, radar.data, linkRoute, go]);
  const shown = selected && kept?.id === selected ? kept : null;

  const select = useCallback((id: string | null) => {
    setSelected(id); if (!id) setLinkRoute(null);
    history.replaceState(null, '', location.pathname);
  }, []);
  useEffect(() => { if (selected && kept?.id === selected) history.replaceState(null, '', `${location.pathname}?bus=${encodeURIComponent(selected)}&route=${encodeURIComponent(kept.routeNo)}`); }, [selected, kept]);

  // What the map highlights: a followed bus first, then a chosen journey, then the nearest stops.
  const at = useCallback((i: number) => ({ lng: stops!.stops[i][2] / 1e5, lat: stops!.stops[i][1] / 1e5, name: stopNames(i) }), [stops, stopNames]);
  const progress = shown ? Math.floor(shown.distM / 120) : 0;
  useEffect(() => {
    if (!stops) return; let on = true;
    const nearby = near.map(p => ({ lng: p.lng, lat: p.lat, name: p.name, kind: 'near' as const }));
    if (shown && shown.pattern >= 0) loadPattern(shown.pattern).then(p => { if (on && p) setFocus({ patterns: [p.id], paths: [{ pattern: p.id, fromM: shown.distM, toM: p.line.length }], stops: p.stops.filter((_, i) => p.dist[i] > shown.distM).map((s, i, l) => ({ ...at(s), kind: i === l.length - 1 ? 'end' as const : 'ahead' as const })) }); }, () => {});
    else if (journey) Promise.all(journey.legs.map(l => loadPattern(l.pattern))).then(ps => {
      if (!on || ps.some(p => !p)) return; const legs = journey.legs, pts = ps as Pattern[];
      setFocus({ patterns: legs.flatMap(l => l.alternatives), paths: legs.map((l, i) => ({ pattern: l.pattern, fromM: pts[i].dist[l.boardPos], toM: pts[i].dist[l.alightPos] })), stops: legs.flatMap(l => [{ ...at(l.board), kind: 'end' as const }, { ...at(l.alight), kind: 'end' as const }]) });
    }, () => {});
    else setFocus({ ...NO_FOCUS, stops: nearby });
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops, near, journey, shown?.id, progress, at]);

  const choose = (j: RankedJourney | null) => {
    setJourney(j); setSelected(null); if (!j || !stops) return;
    const pts = j.legs.flatMap(l => [stops.stops[l.board], stops.stops[l.alight]]), lat = pts.map(p => p[1] / 1e5), lng = pts.map(p => p[2] / 1e5);
    go({ lng: 0, lat: 0, bounds: [Math.min(...lng), Math.min(...lat), Math.max(...lng), Math.max(...lat)] });
  };
  const searching = !!to || !!journey, nothing = radar.data && radar.data.total === 0;

  return (
    <main className="fixed inset-0 overflow-hidden">
      <BusMap radar={radar} selected={selected} focus={focus} user={user} move={move} only={only} onView={setBbox} onSelect={id => { select(id); const b = radar.data?.buses.find(x => x.id === id); if (b) go({ lng: b.lng, lat: b.lat }); }} />
      <h1 className="sr-only">BusRadar BLR</h1>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-3 pt-[calc(12px+env(safe-area-inset-top))] *:pointer-events-auto md:right-auto md:w-[412px]">
        <RouteSearch nearest={near[0] ?? null} from={from} to={to} onEnds={(f, t) => { setFrom(f); setTo(t); setJourney(null); }} chosen={journey} onChoose={choose} stopNames={stopNames} onOpenBus={(id, no) => { setLinkRoute(no); setSelected(id); }} />
        {(!to || journey) && <div className="self-end md:fixed md:right-4 md:top-4"><FleetStatusPill radar={radar} /></div>}
        {!searching && !shown && <BusTypes only={only} onOnly={setOnly} />}
        {notice && <p role="status" className="card rise self-center px-4 py-2.5 text-center text-[15px]">{notice}</p>}
        {nothing && !searching && <div className="card flex items-center gap-4 self-center py-2 pl-4 pr-2 text-[15px]"><span>No buses here right now.</span><button onClick={() => go({ ...MAJESTIC, zoom: 11 })} className="min-h-10 rounded-xl bg-ink px-4 font-semibold text-panel">See the city</button></div>}
      </div>
      <button onClick={() => navigator.geolocation?.getCurrentPosition(p => { const u = { lng: p.coords.longitude, lat: p.coords.latitude }; if (inBox(CITY, u.lng, u.lat)) { setUser(u); go({ ...u, zoom: 15.5 }); } else setNotice('You\'re outside Bengaluru.'); }, () => setNotice('Location is off. Allow it in your browser settings.'))} aria-label="Go to my location"
        className={`card absolute right-3 z-10 grid size-12 place-items-center !rounded-full transition-[bottom] md:bottom-10 ${shown ? 'bottom-[calc(50dvh+12px)]' : searching ? 'bottom-6' : 'bottom-[140px]'} ${to && !journey ? 'hidden' : ''}`}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg></button>
      {!(to && !journey) && <p className={`absolute left-3 z-10 max-w-[70vw] text-[11px] leading-tight text-soft [text-shadow:0_0_3px_var(--panel),0_0_3px_var(--panel)] [&_a]:underline md:bottom-3 md:left-auto md:right-4 ${shown ? 'bottom-[calc(50dvh+10px)]' : searching ? 'bottom-3' : 'bottom-[138px]'}`}>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>, <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>. Timetable: <a href="https://github.com/Vonter/bmtc-gtfs" target="_blank" rel="noopener">bmtc-gtfs</a> (ODbL)</p>}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 *:pointer-events-auto md:right-auto md:w-[412px] md:p-3">
        {shown ? <BusDetailSheet bus={shown} at={radar.at} ended={!current && !!radar.data} stopNames={stopNames} onClose={() => select(null)} onStop={i => go({ ...at(i), zoom: 16 })} />
          : !searching && located && <div className="px-3 pb-[env(safe-area-inset-bottom)] md:p-0"><NearbyStops stops={near} fallback={!user} onPick={s => { setFrom(s); go({ lng: s.lng, lat: s.lat, zoom: 16.5 }); }} /></div>}
      </div>
    </main>
  );
}
