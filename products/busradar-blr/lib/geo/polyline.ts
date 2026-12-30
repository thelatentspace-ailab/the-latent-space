/** Google encoded polyline, precision 5, as [lng, lat] pairs. */
export function encode(points: [number, number][]): string {
  let out = '', pLat = 0, pLng = 0;
  const put = (v: number) => {
    v = v < 0 ? ~(v << 1) : v << 1;
    while (v >= 0x20) { out += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; }
    out += String.fromCharCode(v + 63);
  };
  for (const [lng, lat] of points) {
    const a = Math.round(lat * 1e5), o = Math.round(lng * 1e5);
    put(a - pLat); put(o - pLng); pLat = a; pLng = o;
  }
  return out;
}

export function decode(s: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0, lat = 0, lng = 0;
  const take = () => {
    let shift = 0, r = 0, b: number;
    do { b = s.charCodeAt(i++) - 63; r |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    return r & 1 ? ~(r >> 1) : r >> 1;
  };
  while (i < s.length) { lat += take(); lng += take(); out.push([lng / 1e5, lat / 1e5]); }
  return out;
}
