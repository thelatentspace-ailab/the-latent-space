'use client';
import type * as GeoJSON from 'geojson';
import maplibregl, { type GeoJSONSource, type Map as MLMap, type StyleSpecification } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { knownPattern, loadPattern } from '@/lib/client/data';
import type { RadarState } from '@/lib/client/useRadar';
import { bearingAt, M_LAT, M_LNG, pointAt, type Pattern } from '@/lib/geo/snapAndInterpolate';
import type { BBox, BusSource, RadarBus } from '@/lib/gtfs/types';

export interface MapStop { lng: number; lat: number; name: string; kind: 'near' | 'ahead' | 'end' }
export interface MapPath { pattern: number; fromM: number; toM: number }
export interface MapFocus { paths: MapPath[]; stops: MapStop[]; /** Buses on these patterns stay bright; empty means all do. */ patterns: number[] }
export interface MapMove { lng: number; lat: number; zoom?: number; bounds?: BBox; key: number }
interface Props { radar: RadarState; selected: string | null; focus: MapFocus; user: { lng: number; lat: number } | null; move: MapMove | null; onView(b: BBox, zoom: number): void; onSelect(id: string | null): void }

export const MAJESTIC = { lng: 77.5727, lat: 12.9767 };
export const COLOURS: Record<BusSource, string> = { live: '#10b981', forecast: '#f59e0b', scheduled: '#64748b' };
const STYLES = { light: 'https://tiles.openfreemap.org/styles/positron', dark: 'https://tiles.openfreemap.org/styles/dark' };
/** Used if the free tile host is down: no streets, but buses, routes and stops still work. */
const bare = (dark: boolean): StyleSpecification => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': dark ? '#111820' : '#e9edf0' } }] });
async function getStyle(dark: boolean): Promise<StyleSpecification> {
  try { const r = await fetch(dark ? STYLES.dark : STYLES.light, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw 0; return await r.json(); } catch { return bare(dark); }
}

/* ---------- Icons, drawn once on a canvas ---------- */
const R = 3;
function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w * R; c.height = h * R; const x = c.getContext('2d')!; x.scale(R, R); return [c, x] as const; }
/** A bus from above, nose up: the windscreen shows which way it's going. */
function busIcon(source: BusSource, dark: boolean): ImageData {
  const [c, x] = canvas(26, 42), outline = source === 'scheduled', col = outline && dark ? '#94a3b8' : COLOURS[source];
  x.beginPath(); x.moveTo(13, 1.5); x.lineTo(18, 7); x.lineTo(8, 7); x.closePath(); x.fillStyle = col; x.fill();
  x.beginPath(); x.roundRect(5, 7.5, 16, 31, 5); x.fillStyle = outline ? (dark ? '#1b242d' : '#fff') : col; x.fill(); x.lineWidth = outline ? 2.4 : 1.8; x.strokeStyle = outline ? col : dark ? '#0d1319' : '#fff'; x.stroke();
  x.beginPath(); x.roundRect(8, 10.5, 10, 5.5, 2); x.fillStyle = outline ? col : 'rgba(8,16,22,.8)'; x.fill();
  x.fillStyle = outline ? col : 'rgba(8,16,22,.28)'; x.fillRect(9, 20, 8, 1.6); x.fillRect(9, 31, 8, 1.6);
  return x.getImageData(0, 0, c.width, c.height);
}
/** Route number pill. Drawn here rather than as map text, so it doesn't depend on the tile host's fonts. */
function tag(no: string, source: BusSource, dark: boolean): ImageData {
  const font = '700 11.5px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', short = no.length > 14 ? no.split(' ')[0] : no;
  const [, m] = canvas(1, 1); m.font = font; const w = Math.ceil(m.measureText(short).width) + 14, [c, x] = canvas(w, 20), outline = source === 'scheduled';
  x.beginPath(); x.roundRect(1, 1, w - 2, 18, 9); x.fillStyle = outline ? (dark ? '#1b242d' : '#fff') : COLOURS[source]; x.fill();
  if (outline) { x.lineWidth = 1.5; x.strokeStyle = dark ? '#94a3b8' : COLOURS.scheduled; x.stroke(); }
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = outline ? (dark ? '#e2e8f0' : '#334155') : '#06130e'; x.fillText(short, w / 2, 10.5);
  return x.getImageData(0, 0, c.width, c.height);
}

/** What one marker is doing right now. */
interface Glide { bus: RadarBus; at: number; d: number; lng: number; lat: number; bearing: number; gone: boolean }
const EMPTY = { type: 'FeatureCollection' as const, features: [] };

export default function BusMap(props: Props) {
  const box = useRef<HTMLDivElement>(null), map = useRef<MLMap | null>(null), glides = useRef(new Map<string, Glide>()), latest = useRef(props), ready = useRef(false);
  latest.current = props;

  /* ---------- Map lifecycle ---------- */
  useEffect(() => {
    let dead = false, raf = 0; const mq = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const m = map.current = new maplibregl.Map({ container: box.current!, style: bare(mq.matches), center: MAJESTIC, zoom: 13.6, minZoom: 9.5, maxZoom: 18.5, maxBounds: [[76.6, 12.2], [78.6, 13.8]], attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 100 });
    m.touchZoomRotate.disableRotation();

    const setup = () => {
      if (dead) return; const dark = mq.matches;
      (['live', 'forecast', 'scheduled'] as BusSource[]).forEach(s => { if (m.hasImage(`bus-${s}`)) m.removeImage(`bus-${s}`); m.addImage(`bus-${s}`, busIcon(s, dark), { pixelRatio: R }); });
      for (const id of ['paths', 'stops', 'user', 'buses']) if (!m.getSource(id)) m.addSource(id, { type: 'geojson', data: EMPTY });
      const layers: maplibregl.LayerSpecification[] = [
        { id: 'path-case', type: 'line', source: 'paths', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': dark ? '#0b1116' : '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 5, 16, 13] } },
        { id: 'path', type: 'line', source: 'paths', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'n'], 1, dark ? '#c084fc' : '#8b2fc9', dark ? '#60a5fa' : '#1d5fd1'], 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.5, 16, 7] } },
        { id: 'stops', type: 'circle', source: 'stops', paint: { 'circle-radius': ['match', ['get', 'kind'], 'ahead', 4, 7], 'circle-color': dark ? '#182028' : '#fff', 'circle-stroke-width': ['match', ['get', 'kind'], 'ahead', 2, 3.5], 'circle-stroke-color': dark ? '#60a5fa' : '#1d5fd1' } },
        { id: 'user', type: 'circle', source: 'user', paint: { 'circle-radius': 7.5, 'circle-color': '#2f7de1', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
        { id: 'halo', type: 'circle', source: 'buses', filter: ['any', ['==', ['get', 's'], 'forecast'], ['==', ['get', 'sel'], 1]], paint: { 'circle-radius': 14, 'circle-color': ['case', ['==', ['get', 'sel'], 1], '#2f7de1', COLOURS.forecast], 'circle-opacity': ['*', .28, ['get', 'o']], 'circle-pitch-alignment': 'map' } },
        { id: 'buses', type: 'symbol', source: 'buses', layout: { 'icon-image': ['concat', 'bus-', ['get', 's']], 'icon-rotate': ['get', 'b'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 10, .3, 13, .62, 16, 1], 'symbol-sort-key': ['get', 'k'], 'symbol-z-order': 'source' }, paint: { 'icon-opacity': ['get', 'o'] } },
        { id: 'tags', type: 'symbol', source: 'buses', minzoom: 13.4, layout: { 'icon-image': ['concat', 'tag|', ['get', 's'], '|', ['get', 'r']], 'icon-offset': [0, -30], 'icon-padding': 1, 'symbol-sort-key': ['-', 0, ['get', 'k']] }, paint: { 'icon-opacity': ['get', 'o'] } },
      ];
      layers.forEach(l => { if (!m.getLayer(l.id)) m.addLayer(l); });
      if (m.getStyle().glyphs && !m.getLayer('stop-names')) m.addLayer({ id: 'stop-names', type: 'symbol', source: 'stops', minzoom: 12.5, layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true }, paint: { 'text-color': dark ? '#dbe6ef' : '#1b2a38', 'text-halo-color': dark ? '#0b1116' : '#fff', 'text-halo-width': 1.6 } }, 'halo');
      ready.current = true; paintFocus(); paintUser();
    };
    m.on('style.load', setup);
    m.on('styleimagemissing', e => { const [k, s, no] = e.id.split('|'); if (k === 'tag' && no && !m.hasImage(e.id)) m.addImage(e.id, tag(no, s as BusSource, mq.matches), { pixelRatio: R }); });
    m.on('error', e => console.warn('Map:', e.error?.message));                 // a missing tile must never take the page down
    const restyle = async () => { const s = await getStyle(mq.matches); if (!dead) { ready.current = false; m.setStyle(s, { diff: false }); } };
    restyle(); mq.addEventListener('change', restyle);

    const view = () => { const b = m.getBounds(); latest.current.onView([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], m.getZoom()); };
    m.on('moveend', view); m.once('load', view); view();
    m.on('click', e => {
      if (!m.getLayer('buses')) return;
      const { x, y } = e.point, hits = m.queryRenderedFeatures([[x - 14, y - 14], [x + 14, y + 14]], { layers: ['buses', 'tags'] });
      const near = hits.map(f => ({ id: String(f.properties.id), p: m.project((f.geometry as GeoJSON.Point).coordinates as [number, number]) })).sort((a, b) => Math.hypot(a.p.x - x, a.p.y - y) - Math.hypot(b.p.x - x, b.p.y - y))[0];
      latest.current.onSelect(near?.id ?? null);
    });
    m.on('mouseenter', 'buses', () => { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', 'buses', () => { m.getCanvas().style.cursor = ''; });

    /* ---------- Animation ----------
       The loop runs on requestAnimationFrame, but marker data is rebuilt only as often as movement can be seen: a bus
       covers a few pixels a second even zoomed in. That keeps the main thread free, so panning holds 60 fps. */
    let last = performance.now(), drawn = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop); if (document.hidden || !ready.current) { last = t; return; }
      const zoom = m.getZoom(), every = still ? 2000 : zoom >= 14.5 ? 50 : zoom >= 12.5 ? 110 : 500; if (t - drawn < every || (m.isMoving() && t - drawn < 250)) return;
      const dt = Math.min(1, (t - last) / 1000); last = drawn = t;
      const { selected, focus } = latest.current, bright = new Set(focus.patterns), dim = bright.size > 0 || !!selected, features: GeoJSON.Feature[] = [];
      for (const [id, g] of glides.current) {
        if (g.gone) { glides.current.delete(id); continue; }
        advance(g, t, dt); const sel = id === selected ? 1 : 0, s = g.bus.source;
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [g.lng, g.lat] }, properties: { id, s, r: g.bus.routeNo, b: g.bearing, sel, o: sel || !dim || bright.has(g.bus.pattern) ? 1 : .22, k: sel ? 9 : bright.has(g.bus.pattern) ? 6 : s === 'live' ? 3 : s === 'forecast' ? 2 : 1 } });
      }
      (m.getSource('buses') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features });
      if (!still && m.getLayer('halo')) m.setPaintProperty('halo', 'circle-radius', (zoom < 12.5 ? 7 : 15) + 4 * Math.sin(t / 380));
    };
    raf = requestAnimationFrame(loop);
    return () => { dead = true; ready.current = false; cancelAnimationFrame(raf); mq.removeEventListener('change', restyle); m.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- New positions ---------- */
  useEffect(() => {
    const { data, at } = props.radar; if (!data) return;
    const seen = new Set<string>(), zoom = map.current?.getZoom() ?? 0;
    for (const bus of data.buses) {
      seen.add(bus.id); const g = glides.current.get(bus.id);
      if (g && g.bus.pattern === bus.pattern) { g.bus = bus; g.at = at; g.gone = false; }
      else glides.current.set(bus.id, { bus, at, d: bus.distM, lng: bus.lng, lat: bus.lat, bearing: bus.bearingDeg, gone: false });
    }
    for (const [id, g] of glides.current) if (!seen.has(id)) g.gone = true;
    // Close in, fetch road shapes so markers follow every bend. Zoomed out the difference is under a pixel.
    if (zoom >= 13.2) for (const id of new Set(data.buses.map(b => b.pattern))) if (id >= 0 && !knownPattern(id)) loadPattern(id).catch(() => {});
  }, [props.radar]);

  /* ---------- Highlighted route, stops, user ---------- */
  const paintFocus = () => {
    const m = map.current, { focus } = latest.current; if (!m || !ready.current) return;
    (m.getSource('stops') as GeoJSONSource)?.setData({ type: 'FeatureCollection', features: focus.stops.map(s => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [s.lng, s.lat] }, properties: { name: s.name, kind: s.kind } })) });
    Promise.all(focus.paths.map(p => loadPattern(p.pattern).then(pt => pt && { type: 'Feature' as const, geometry: { type: 'LineString' as const, coordinates: slice(pt, p.fromM, p.toM) }, properties: { n: focus.paths.indexOf(p) } })))
      .then(f => { if (latest.current.focus === focus && ready.current) (map.current?.getSource('paths') as GeoJSONSource)?.setData({ type: 'FeatureCollection', features: f.filter(x => !!x) }); }, () => {});
  };
  const paintUser = () => { const u = latest.current.user; if (map.current && ready.current) (map.current.getSource('user') as GeoJSONSource)?.setData(u ? { type: 'Feature', geometry: { type: 'Point', coordinates: [u.lng, u.lat] }, properties: {} } : EMPTY); };
  useEffect(paintFocus, [props.focus]); useEffect(paintUser, [props.user]);
  useEffect(() => {
    const m = map.current, v = props.move; if (!m || !v) return;
    const wide = innerWidth >= 768, padding = wide ? { top: 40, bottom: 40, left: 440, right: 40 } : { top: 150, bottom: Math.round(innerHeight * .48), left: 30, right: 30 };
    if (v.bounds) m.fitBounds([[v.bounds[0], v.bounds[1]], [v.bounds[2], v.bounds[3]]], { padding, maxZoom: 15.5, duration: 900 });
    else m.easeTo({ center: [v.lng, v.lat], zoom: v.zoom ?? m.getZoom(), offset: wide ? [180, 0] : [0, -innerHeight * .14], duration: 900 });
  }, [props.move]);

  // MapLibre's stylesheet sets position: relative on its container, so the full-screen box has to be a parent.
  return <div className="absolute inset-0"><div ref={box} style={{ width: '100%', height: '100%' }} role="application" aria-label="Map of BMTC buses in Bengaluru" /></div>;
}

/** Moves a marker toward where its bus should be by now, always along the road and never backwards for small corrections. */
function advance(g: Glide, t: number, dt: number) {
  const b = g.bus, ahead = b.speedMps * Math.min(75, Math.max(0, (t - g.at) / 1000)), p = b.pattern >= 0 ? knownPattern(b.pattern) : undefined, k = 1 - Math.exp(-dt / 1.3);
  if (p) {
    const want = Math.min(p.line.length, b.distM + ahead), gap = want - g.d;
    if (gap > 0 || gap < -150) g.d += gap * k;
    [g.lng, g.lat] = pointAt(p.line, g.d); g.bearing = bearingAt(p.line, g.d);
  } else {
    const a = b.bearingDeg * Math.PI / 180, x = b.lng + Math.sin(a) * ahead / M_LNG, y = b.lat + Math.cos(a) * ahead / M_LAT;
    g.lng += (x - g.lng) * k; g.lat += (y - g.lat) * k; g.bearing = b.bearingDeg; g.d = b.distM + ahead;
  }
}
function slice(p: Pattern, from: number, to: number): [number, number][] {
  const inside = p.line.pts.filter((_, i) => p.line.cum[i] > from && p.line.cum[i] < to);
  return [pointAt(p.line, from), ...inside, pointAt(p.line, to)];
}
