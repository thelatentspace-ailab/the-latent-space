import type { BusSource, ServiceType } from '@/lib/gtfs/types';

export const SOURCE_LABEL: Record<BusSource, string> = { live: 'Live GPS', forecast: 'Historical forecast', scheduled: 'Static schedule' };
const TEXT: Record<BusSource, string> = { live: 'text-live', forecast: 'text-est', scheduled: 'text-sched' };
const DOT: Record<BusSource, string> = { live: 'bg-[#10b981]', forecast: 'bg-[#f59e0b]', scheduled: 'border-2 border-[#64748b]' };
export function SourceBadge({ source, children }: { source: BusSource; children?: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${TEXT[source]}`}><i className={`inline-block size-2.5 shrink-0 rounded-full ${DOT[source]}`} aria-hidden />{children ?? SOURCE_LABEL[source]}</span>;
}
export const SERVICE_LABEL: Record<ServiceType, string> = { ordinary: 'Ordinary', vajra: 'Vajra', airport: 'Vayu Vajra (airport)', feeder: 'Metro feeder' };
export const TYPE_SHORT: Record<ServiceType, string> = { ordinary: 'Ordinary', vajra: 'Vajra AC', airport: 'Airport AC', feeder: 'Feeder' };
/** Checked for colour-blind separation. The map also varies the drawing: AC buses carry a roof unit, feeders are shorter. */
export const TYPE_COLOUR: Record<ServiceType, string> = { ordinary: '#1f5fbf', vajra: '#d22f3d', airport: '#e8a400', feeder: '#00897b' };
export const mins = (m: number) => { const r = Math.round(m); return r < 1 ? '<1 min' : r < 60 ? `${r} min` : `${Math.floor(r / 60)} h${r % 60 ? ` ${r % 60} min` : ''}`; };
export const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const metres = (m: number) => (m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
/** Drops the feed's bracketed codes, e.g. "Kempegowda Bus Station(Majestic/KBS)" -> "Majestic (KBS)". */
export const short = (s: string) => (/^Kempegowda Bus Station/i.test(s) ? 'Majestic (Kempegowda Bus Station)' : s);
export function Close({ onClick, label }: { onClick(): void; label: string }) {
  return <button onClick={onClick} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-full text-soft hover:bg-well"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>;
}
