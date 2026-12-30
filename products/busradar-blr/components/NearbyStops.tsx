import type { Place } from '@/lib/routing/routeFinder';
import { metres, mins, short } from './ui';

export interface NearStop extends Place { m: number; walk: number }
export default function NearbyStops({ stops, fallback, onPick }: { stops: NearStop[]; fallback: boolean; onPick(s: NearStop): void }) {
  if (!stops.length) return null;
  return (
    <section aria-label="Nearest bus stops" className="rise">
      <h2 className="mb-1.5 ml-1 inline-block rounded-full bg-panel px-3 py-1 text-sm font-semibold">{fallback ? 'Stops near Majestic' : 'Nearest stops'}</h2>
      <ul className="-mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-3 md:mx-0 md:flex-col md:overflow-visible md:px-0">
        {stops.map(s => <li key={s.stops[0]} className="w-[62vw] max-w-64 shrink-0 snap-start md:w-full md:max-w-none"><button onClick={() => onPick(s)} className="card w-full px-4 py-3 text-left"><span className="block truncate font-semibold">{short(s.name)}</span><span className="text-sm text-soft">{metres(s.m)}, {mins(s.walk)} walk</span></button></li>)}
      </ul>
    </section>
  );
}
