import type { StyleSpecification } from 'maplibre-gl';

/** Classic street-map colours for Bengaluru: yellow main roads, green parks, blue lakes, and a night version to match. */
const DAY = { bg: '#f3f3ef', block: '#eeeeea', park: '#bfe0a8', wood: '#a9d195', water: '#8cc7ea', campus: '#ece4f4', health: '#fbdfe0', work: '#f6eeda', building: '#e6e5df', roof: '#eeede8', minor: '#ffffff', minorCase: '#d5d5cf', mid: '#fff0b8', midCase: '#dfc07a', main: '#ffd766', mainCase: '#dda63a', motorway: '#ffb65c', motorwayCase: '#d98a2b', rail: '#a9a29a', path: '#cfccc2', text: '#3b3a36', soft: '#6d6558', halo: '#ffffff', waterText: '#2f7fb0' };
const NIGHT: typeof DAY = { bg: '#1b2636', block: '#202d3f', park: '#1f4438', wood: '#1c3d33', water: '#12395c', campus: '#2a3350', health: '#43303f', work: '#2c3340', building: '#2a384c', roof: '#314158', minor: '#33445b', minorCase: '#182231', mid: '#4d5a6b', midCase: '#1a2431', main: '#8a6d3b', mainCase: '#3a2f1f', motorway: '#b3803a', motorwayCase: '#4a3518', rail: '#5b6b80', path: '#3c4c61', text: '#d3deea', soft: '#9fb0c3', halo: '#131c28', waterText: '#7fb4dd' };

const URL_ = 'https://tiles.openfreemap.org/styles/bright';
/** Shop and landmark pins, road shields and arrows would fight with the buses for attention. */
const DROP = /^poi_r|shield|oneway|hatching|building-3d|pier|cablecar/;

function recolour(style: StyleSpecification, dark: boolean): StyleSpecification {
  const c = dark ? NIGHT : DAY;
  const fills: [RegExp, string][] = [[/residential|suburb|railway$|highway-area|road_area/, c.block], [/wood/, c.wood], [/park|grass|cemetery|pitch|golf/, c.park], [/^water/, c.water], [/school/, c.campus], [/hospital/, c.health], [/commercial|industrial/, c.work], [/building-top/, c.roof], [/building/, c.building]];
  const lines: [RegExp, string][] = [[/^waterway/, c.water], [/rail/, c.rail], [/path/, c.path], [/motorway.*casing/, c.motorwayCase], [/motorway/, c.motorway], [/(primary|trunk).*casing/, c.mainCase], [/primary|trunk/, c.main], [/(secondary|link).*casing/, c.midCase], [/secondary|link/, c.mid], [/(minor|service|street).*casing/, c.minorCase], [/minor|service|street/, c.minor]];
  const pick = (rules: [RegExp, string][], id: string) => rules.find(([r]) => r.test(id))?.[1];
  const layers = style.layers.filter(l => !DROP.test(l.id)).map(l => {
    const paint: Record<string, unknown> = { ...l.paint };
    if (l.type === 'background') paint['background-color'] = c.bg;
    if (l.type === 'fill') {
      const v = pick(fills, l.id) ?? (dark ? c.block : undefined);
      if (v) { paint['fill-color'] = v; delete paint['fill-pattern']; delete paint['fill-outline-color']; }
      if (/wood|park|grass/.test(l.id)) paint['fill-opacity'] = dark ? 0.9 : 0.8;
    }
    if (l.type === 'line') { const v = pick(lines, l.id) ?? (dark ? c.minor : undefined); if (v) paint['line-color'] = v; }
    if (l.type === 'symbol') Object.assign(paint, { 'text-color': /water/.test(l.id) ? c.waterText : /label_(city|town)/.test(l.id) ? c.text : c.soft, 'text-halo-color': c.halo, 'text-halo-width': 1.4, 'text-halo-blur': 0 });
    return { ...l, paint } as typeof l;
  });
  return { ...style, layers };
}
/** Used if the free tile host is down: no streets, but buses, routes and stops still work. */
export const bareStyle = (dark: boolean): StyleSpecification => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': dark ? NIGHT.bg : DAY.bg } }] });

let base: Promise<StyleSpecification> | null = null;
export async function cityStyle(dark: boolean): Promise<StyleSpecification> {
  base ??= fetch(URL_, { signal: AbortSignal.timeout(5000) }).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
  try { return recolour(await base, dark); } catch { base = null; return bareStyle(dark); }
}
