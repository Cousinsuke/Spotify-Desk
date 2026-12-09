# On-demand F1 and Football apps

## Decision — 2026-12-08

User expressed interest in dedicated Formula 1 and football apps and explicitly requires that they use resources only while in use to preserve Echo Show 5 Gen 1 responsiveness. This document is a proposed implementation plan; no sports runtime code is deployed or tested by this checkpoint. Existing Spotify, Home, Glucose, Weather, Calendar and System behavior must be preserved.

## Initial scope

- F1: next Grand Prix, countdown, circuit/location, weekend session times in Europe/London, season calendar, driver and constructor championship standings, recent race results. Handle off-season and next-year schedules without inventing dates. No live telemetry in MVP.
- Football: Premier League first, fixtures/results/table and favourite-team filtering; add supported Championship/Champions League and other competitions after validating entitlements. Clearly label delayed scores, unavailable data and last updated time. Favourite team IDs and selected league may persist as small non-sensitive preferences.
- Both: existing Graphite/Black themes, touch-friendly compact scrollable lists, existing app drawer and optional rail pins (respect existing three-pin maximum), explicit refresh, no sports Home widgets, notifications or startup preloading. Scope and appearance are proposed defaults, not yet accepted physical designs.

## Sources investigated

- [Jolpica F1 documentation](https://github.com/jolpica/jolpica-f1/blob/main/docs/README.md), [limits](https://github.com/jolpica/jolpica-f1/blob/main/docs/rate_limits.md) and [terms](https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md): unauthenticated non-commercial schedule/results/standings, documented 4/s burst and 500/hour sustained at research date. Data CC BY-NC-SA 4.0; credit provider and comply with attribution/share-alike for distributed data; commercial distribution needs separate permission. Existing Calendar already uses sportstimes F1 year JSON (public_calendar_service.py); evaluate reuse for session times rather than duplicating data. Preserve its existing independent behavior.
- [football-data.org pricing](https://www.football-data.org/pricing) and [API documentation](https://www.football-data.org/documentation/api): free registered token, 12 competitions, fixtures, tables and delayed scores/schedules, 10 requests/minute. Live scores listed on paid tier. Keep token Pi-only in private configuration; never send it to Echo/browser or commit it. No paid subscription assumed.
- [OpenF1](https://openf1.org/docs/): free historical data since 2023; real-time access requires paid subscription. Defer telemetry/live map. Provider availability, response schemas, entitlement and licensing/attribution must be verified before runtime integration; documentation review is not a successful API probe.

## Resource lifecycle (acceptance requirement)

1. At startup: only app names/icons/preferences and a tiny navigation hook, no sports data requests, large sports bundle, workers, timers, logos, subscriptions or pre-rendered views.
2. On open: lazy-load only the requested app's code/view, fetch only its selected tab through existing authenticated local device gateway and Pi backend. Use small normalized JSON, bounded lists/pagination and text-first rendering. Keep upstream work away from the existing single-threaded live_server.py request worker (bounded worker with quick pending response), so slow sports APIs do not stall Spotify commands. Restrict endpoints to fixed allowlisted provider hosts and validated parameters, request deadlines, response size caps, deduplication, bounded concurrency, 429 backoff and no secret exposure.
3. Visible-only updates: use one timeout, not permanent polling intervals. Schedule next refresh only after current request settles and page/visibility/generation remain valid. F1 schedule/standings/results refresh on open or manual refresh with conservative TTL (e.g. 15 min for results, hours for schedule); local countdown may tick once per second only on visible overview. Football match view only: proposed 60–120s checks while matches are in progress if the plan supports useful freshness, otherwise manual refresh or conservative TTL; no refresh merely because a match is ongoing elsewhere. Respect actual provider data delay; don't label delayed scores live.
4. On leave, tab change, document hide or unmount: cancel scheduled refresh/countdown, abort browser requests, invalidate generation to ignore late results, detach listeners/observers, release rendered DOM and large data references. No new upstream jobs after client leaves; any already-running upstream request must finish within bounded deadline or be cancelled where possible. No server-side permanent sports worker, cron, websocket or preload. Small bounded disk cache on Pi may be used to avoid wasteful reopening; expired entries can be pruned on next use, not periodic background work. Retain only small settings/client code that browser may cache; JS/Android allocators need not instantly release RAM to OS. Do not promise zero bytes.
5. On reopen: start clean, use fresh valid cache where applicable, show loading/stale/unavailable states, never sample data masquerading as real. Reuse existing dashboard CSS and controls. Existing Spotify polling/native volume/Calendar behavior is outside this new sports lifecycle and must not be disabled.

## Staged build and tests

- Stage A: implement reusable mount/unmount/visibility/abort/generation lifecycle and tests. Demonstrate zero sports requests at startup and after exit.
- Stage B: F1 first with schedule/countdown and standings/results; validate season rollover, timezone DST, missing/empty/delayed data, rate limits, circuit names and touch layout.
- Stage C: football first with PL fixtures/results/standings; configure free token locally, handle missing/invalid token with clear setup instructions; expand competitions/favourites once verified.
- Stage D: hardware performance gate. Compare existing Pi/Echo idle baseline with new build before either app opens, record sports API request counters while closed, open/close each repeatedly (including rapid switching and hidden screen), verify no accumulating timers/observers/DOM/data or active sports workers; allow GC to settle before interpreting memory. Check Spotify playback/transport, Home, Glucose and Calendar responsiveness while sports provider is slow/down. Use existing Pi and Echo system diagnostics plus browser/network logs and adb meminfo if needed. Do not mark passed without actual results.

No new service, paid subscription, firmware or APK is required by the proposed architecture. Implementation and actual hardware resource measurements remain pending.
