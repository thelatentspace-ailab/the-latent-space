export type BusSource = 'live' | 'forecast' | 'scheduled';
export type ServiceType = 'ordinary' | 'vajra' | 'airport' | 'feeder';

/** The normalised bus every tier returns. */
export interface BusEntity {
  id: string;
  routeNo: string;
  origin: string;
  destination: string;
  lat: number;
  lng: number;
  /** Tangent angle along the route shape, clockwise from north. */
  bearingDeg: number;
  nextStopName: string;
  etaMins: number;
  source: BusSource;
  /** Epoch ms: when the GPS fix was taken, or when the estimate was worked out. */
  lastUpdated: number;
  serviceType: ServiceType;
}

/** Kinds of service BMTC runs with air conditioning. A live bus reports its own. */
export const usuallyAC = (t: ServiceType) => t === 'vajra' || t === 'airport';

/** BusEntity plus what the map needs to glide a marker along the road between polls. */
export interface RadarBus extends BusEntity {
  /** Pattern (route + direction + stop sequence) this bus is running; -1 if it couldn't be matched to one. */
  pattern: number;
  /** Metres travelled along the pattern's polyline. */
  distM: number;
  speedMps: number;
  ac: boolean;
  delayMins: number;
}

export type TierStatus = 'ok' | 'partial' | 'down' | 'off';
export interface BusesResponse {
  now: number;
  buses: RadarBus[];
  /** Buses matching the request before the size cap. */
  total: number;
  health: Record<BusSource, number>;
  telemetry: { live: TierStatus; livePolled: number; forecast: TierStatus; feedVersion: string };
}

export type BBox = [west: number, south: number, east: number, north: number];

/* ---------- Files written by scripts/build-gtfs-index.ts ---------- */

export const SERVICE_TYPES: ServiceType[] = ['ordinary', 'vajra', 'airport', 'feeder'];

/** stops.json. Names are de-duplicated because most stops exist once per direction. */
export interface StopsFile {
  names: string[];
  /** [name index, lat * 1e5, lng * 1e5] */
  stops: [number, number, number][];
}
/** routes.json: [route number, end A, end B, service type index, pattern ids] */
export type RouteRow = [string, string, string, number, number[]];

/** graph-adjacency.json: enough to search journeys without touching geometry. */
export interface GraphFile {
  /** [route index, stop ids, minutes from start * 10, trips per weekday] */
  patterns: [number, number[], number[], number][];
}
/** shapes-index.json: which chunk holds a pattern is floor(id / chunkSize). */
export interface ShapesIndex {
  feedVersion: string;
  chunkSize: number;
  chunks: BBox[];
  /** Weekly service masks, Monday = bit 0. */
  services: number[];
  /** Typical fare in rupees by whole km, per service type. */
  fares: Record<ServiceType, number[]>;
  counts: { routes: number; patterns: number; trips: number; stops: number };
}
/** chunks/<n>.json holds an array of these. */
export interface PatternRow {
  /** route index */
  r: number;
  /** encoded polyline, precision 5 */
  p: string;
  /** stop indexes in order */
  s: number[];
  /** metres along the simplified polyline at each stop */
  d: number[];
  /** share of trip time elapsed at each stop, * 1e5. Identical for every trip of a pattern. */
  c: number[];
  /** trips, flattened: start second, duration seconds, service index, ... sorted by start */
  t: number[];
}
