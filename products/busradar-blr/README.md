# BusRadar BLR

BMTC buses moving on a map of Bengaluru, with journey search. Next.js App Router, TypeScript, Tailwind CSS, MapLibre GL JS.

Unofficial. Not run by or affiliated with BMTC.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test
```

The timetable index is already in `public/data`, so this works straight away.

## Inside the TLS website

The live copy opens at `/products/busradar-blr` on the main site, on the same Vercel project. After changing anything here, run:

```bash
npm run embed      # rebuilds the page and the function into website/the-latent-space
```

That writes `public/products/busradar-blr/` and `api/busradar.js`. Commit both. Redis environment variables go on the website's Vercel project.

## Or deploy it on its own

1. **Add New > Project**, and import this repository.
2. Set **Root Directory** to `products/busradar-blr`. Vercel detects Next.js.
3. Deploy. No environment variables are needed.
4. Optional: to keep learned delays between restarts, open **Storage**, attach **Upstash Redis** to the project and redeploy. Without it, delays are learned in each server's memory and lost when it restarts.

## Where each position comes from

`/api/buses` works out the timetable answer first, because that can't fail, then upgrades buses one at a time.

| Shown as | Source | Used when |
|---|---|---|
| Green dot, `live` | BMTC's unofficial GPS feed | A fix from the last 3 minutes |
| Amber dot, `forecast` | Timetable shifted by the bus's last known delay (up to 20 minutes old), or the route's usual delay for that hour and day type | The feed fails or drops the bus |
| Pale bus, `scheduled` | GTFS timetable | Nothing better is known |

Icon colour is the type of service: blue for Ordinary, red for Vajra, gold for Vayu Vajra airport coaches, teal for metro feeders. A roof unit marks AC, taken from the bus itself when it's live and from the route otherwise. The data has no field for low-floor buses, and other operators such as KSRTC aren't in it.

If `/api/buses` itself is unreachable, the browser runs the timetable tier from the same static files.

**Limits on the live feed.** A page load waits at most 1.5 seconds for BMTC. Slower answers (they take up to 3 seconds) finish in the background and show on the next refresh. A request is never retried, and one load asks about at most 6 routes: searched routes first, then the visible routes that have waited longest. Four failures in a row pause all calls for a minute. Responses are cached at the edge for 15 seconds. So in a busy view only some buses are live at any moment, and the pill at the top right says how many.

**The live feed is undocumented.** It may change, block requests or stop, and nobody has granted permission to use it. Ask BMTC before promoting this app widely. `BMTC_LIVE=off` turns it off.

## Refresh the timetable

```bash
curl -L -o bmtc.zip https://raw.githubusercontent.com/Vonter/bmtc-gtfs/main/gtfs/bmtc.zip
unzip -o bmtc.zip -d gtfs-raw
npm run gtfs:build -- ./gtfs-raw
npm test
```

Commit `public/data`. The build takes about 10 seconds and turns 440 MB of CSV into about 13 MB of JSON. It stops with an error if a new feed no longer fits the compact format.

Pattern numbers change on each rebuild, so older shared bus links open another bus on the same route instead.

## Layout

```
scripts/build-gtfs-index.ts        GTFS -> stops, routes, graph-adjacency, shapes-index, chunks/
lib/adapters/bmtcLive.ts           live feed: timeout, circuit breaker, normalising
lib/adapters/forecastStore.ts      delay and speed averages (EMA, alpha 0.2), Redis or memory
lib/geo/snapAndInterpolate.ts      snapping, bearings, time <-> distance
lib/schedule.ts                    which trips are running, and where
lib/radar.ts                       the three-tier waterfall
lib/routing/routeFinder.ts         direct and one-change journeys, place search
app/api/buses/route.ts             HTTP endpoint and cache headers
components/                        map, search, bus sheet, status pill
```

## Known limits

- Fares are typical amounts by distance and type of service, not exact stage fares.
- Public holidays aren't in the feed, so they show the normal weekday timetable.
- The source feed warns that some BMTC timetables are wrong.
- At most 1,500 buses are drawn at once. Zoom in to see all of them.

## Data licence

Files in `public/data` are derived from [Vonter/bmtc-gtfs](https://github.com/Vonter/bmtc-gtfs) and are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Some contents are under copyright by BMTC. Map data © OpenStreetMap contributors, tiles by OpenFreeMap.
