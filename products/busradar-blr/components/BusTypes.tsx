import type { ServiceType } from '@/lib/gtfs/types';
import { TYPE_COLOUR, TYPE_SHORT } from './ui';

/** Doubles as the colour key and a filter: tap a type to see only those buses, tap again for all. */
export default function BusTypes({ only, onOnly }: { only: ServiceType | null; onOnly(t: ServiceType | null): void }) {
  return (
    <div role="group" aria-label="Show only one type of bus" className="flex max-w-full gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
      {(Object.keys(TYPE_SHORT) as ServiceType[]).map(t => (
        <button key={t} aria-pressed={only === t} onClick={() => onOnly(only === t ? null : t)} className={`flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold shadow-md ${only === t ? 'bg-ink text-panel' : 'bg-panel'} ${only && only !== t ? 'opacity-70' : ''}`}>
          <i aria-hidden className="h-3.5 w-2 rounded-[3px] ring-1 ring-white" style={{ background: TYPE_COLOUR[t] }} />{TYPE_SHORT[t]}
        </button>
      ))}
    </div>
  );
}
