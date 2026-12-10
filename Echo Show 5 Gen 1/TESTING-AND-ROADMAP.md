# Validation checklist and roadmap

## 2026-12-10 — Automatic return confirmed; seamless assistant appearance trial

User confirmed background Hey Jarvis/Gemini conversation works, but Kiosk Satellite's native return setting left MainActivity foreground even though Spotify Desk remained default HOME. HA event listener confirmed started/listening/thinking/speaking/ended for the user's Echo. User confirmed ESPHome launch_app with package_name com.spotifydesk.echo works and the device-scoped HA event automation (ended, 1-second delay, launch_app, restart mode) fixes return. Automation is user-local; it always launches Spotify Desk after voice events rather than remembering arbitrary prior apps. No APK or firmware changes. User now wants to avoid visible transitions through the HA dashboard.

Current [Kiosk Satellite custom pages](https://kiosksatellite.com/docs/custom-pages/) and [voice settings](https://kiosksatellite.com/docs/voice-satellite/) allow a custom default page and native themed voice overlay. Native background wake still brings Kiosk Satellite to foreground; no documented option established for drawing that same Gemini conversation inside an independent Spotify Desk Activity. Do not claim no task switches. First reversible visual trial: add voice-assistant/jarvis.html (standalone Graphite landing screen, static decorative icon, no scripts, external assets, HA/Gemini keys, real data, or fake state). Copy to $HOME/homeassistant/config/www/desk-jarvis.html using sudo install, restart HA only if www newly created, verify /local/desk-jarvis.html responds. HA /local is unauthenticated, so keep this page non-sensitive. Kiosk Satellite Settings > Home Assistant > Custom Pages > Add page, name Jarvis and path /local/desk-jarvis.html, Save & Validate; then Settings > Navigation > Default dashboard (Classic) select Jarvis. Leave Share Home Assistant connection off for this page; never bypass TLS. Under Voice Satellite > Appearance choose Dark and suitable background/skin from installed UI. Keep existing return automation and native Spotify Desk HOME unchanged. Test background wake, no visible HA dashboard, readability, spoken reply, return, Spotify playback and privacy mute. If unsupported or not smooth, restore previous Kiosk default dashboard and retain working automation. Actual on-device appearance not tested. This is not yet a Jarvis app inside Spotify Desk; a fully unified native overlay requires separate design (own voice engine or safe host migration, including native brightness/volume, official Spotify launch, gateway CA and pairing compatibility). Existing Android launcher has scoped CA trust and native functionality; do not migrate all dashboard pages into Kiosk blindly. No additional persistent services or polling. HA MCP/weather and authorized Spotify voice remain pending.

## 2026-12-10 — Kiosk onboarding prerequisite

User launched installed Kiosk Satellite successfully via ADB monkey (one event injected), but confirmed its Home Assistant onboarding has not been completed. No actual microphone test yet. Current [Kiosk Voice Satellite setup](https://kiosksatellite.com/docs/voice-satellite/) documents HA discovery and assistant/wake-word selects; standard setup requires a reachable HA instance and access token. Proposed [Home Assistant Container](https://www.home-assistant.io/installation/) alongside existing services on the Pi's 64-bit Debian, not HA OS or a reflash. First inspect Docker/Compose availability, existing containers, free RAM/storage, and TCP 8123 before making changes. Preserve native Spotify Desk HOME, paired gateway, and working Spotify. Do not enable Kiosk takeover/lockdown, always-on voice, or expose HA externally. Next: if prerequisites suitable, create separate persistent HA configuration and container, complete local onboarding, connect Kiosk, then test mic/wake word and assistant overlay alongside dashboard. Keep tokens private. No installation, configuration, or runtime changes yet; Spotify policy question remains unresolved.

## 2026-12-10 — Voice diagnostics and music-first research

User provided ADB diagnostics: Android 11 checkers 2026.11.3, Kiosk Satellite 2026.11.36 with granted RECORD_AUDIO, Spotify Desk 0.9.0. User prioritizes voice music playback then general assistant/weather. Recorded findings in [VOICE-ASSISTANT.md](VOICE-ASSISTANT.md), including official Spotify DJ/Talk beta, Siri Connect test, Soloist, Kiosk/Music Assistant technical precedent and policy/compatibility limitations. Next: test official music voice features and Kiosk mic/wake tester without replacing HOME or firmware. No voice deployment, no successful recording, no API credentials or paid commitment. No full Python count supplied. Existing F1/Football work preserved.

## 2026-12-10 — F1 layout accepted; voice-assistant research

User confirmed Calendar/Results text fitting after 085c54d. User requested investigation of voice AI and wake-word activation on Echo with Pi. See [VOICE-ASSISTANT.md](VOICE-ASSISTANT.md) for Kiosk Satellite native voice/Realtime options, local/cloud alternatives, microphone/firmware risks, resource/privacy gates and Spotify Developer Policy III.3 restriction. Research only; no application code, firmware or services changed. First step is read-only Android version/permission check then microphone test; do not implement Spotify voice control through developer API without permission. F1 circuit maps/leader cards and Football remain pending.

## 2026-12-10 — Calendar and results text-fit follow-up

User confirmed preceding F1 layout looks good except for Calendar and Results text fit. Scoped follow-up to both calendar years and Race/Qualifying/Starting grid result lists. Reserved 16px extra right clearance when the rail is hidden (default page padding is 28px, reveal button is 38px wide), used explicit shrinkable name and right-hand date/time/result grid columns, natural row height, compact fonts and comfortable line-height with full wrapping, fixed list heading and separately scrollable body with bottom padding. Overview and independently scrolling standings unchanged. No API, backend, APK, polling, or background resource change. JS syntax and 20 isolated markup/style assertions passed, including long names and time/detail values; actual Echo visual fit and full suites not verified. Pull and refresh only. Prior Python 163 test count still not explicitly reported.

## 2026-12-10 — F1 physical layout refinements

User photographs confirm the next-season fallback is working on the Echo: Bahrain 2027 countdown, weekend schedule and next-season calendar render with Sportstimes attribution. User reports some text does not fit its boxes and Drivers/Constructors currently scroll together. Changed F1 standings to separate, height-bounded scroll bodies with stationary card headings and no shared outer scrolling. Compact F1 typography/padding, flexible labels, wrapping for long names and session labels, and protected right-side values improve fitting at narrow widths, including expanded navigation. No backend, API, polling or lifecycle changes. JS syntax and 10 isolated markup/CSS assertions passed; actual touch scrolling, text fit and full suite remain unverified. Prior 163-test result has not been supplied. Pull and refresh only; no service restart/APK required. Test both standings panes independently, overview and both calendar years, results, qualifying/grid, and rail shown/hidden.

## 2026-12-10 — physical F1 evidence and next-season schedule fallback

User photos confirm Formula 1 opens on Echo and displays 2026 driver/constructor standings, season calendar and Abu Dhabi race results from Jolpica. Overview returned ready with no upcoming schedule. Qualifying/grid, scrolling, resource checks and post-fix full test output not yet supplied. Official 2027 calendar and race start times have been published (https://www.formula1.com/en/racing/2027); the existing Sportstimes calendar JSON for 2027 was inspected and contains the Bahrain GP and its weekend sessions. Added on-demand fallback to that fixed provider when Jolpica schedule empty/unavailable, accurate provider attribution, off-season fallback with last scheduled race and navigation, and current/next season calendar tabs. No new polling or background service. Updated gateway view allowlist and added two Python regression tests; JS syntax and three isolated render checks passed. Expected 163 Python tests, not yet run. Pi pull, test, restart both services, reload Echo; verify 2027 Bahrain overview/weekend, both calendar years, qualifying/grid and normal Spotify. Provider times may change; fallback circuit name is not fabricated.

## 2026-12-10 — F1 deployment regression test correction

User pulled 2d1d049 on the Pi and ran the full Python suite: 160 tests, 159 passed, one failure (`LiveGatewayTests.test_live_allowlist`). The exact expected route set and per-route valid query in the test had not been updated for `/api/sports/f1`. Updated the test to expect that route with `view=overview`, and added a dedicated F1 read-only boundary test covering all six accepted views, missing/unknown/duplicate/extra parameters, denied POST and revoked pairing. Runtime gateway allowlist and authentication are unchanged. Static comparison of the expected and actual route sets passed; revised full suite has not been run here. Expected 161 tests on the next run. Do not restart until the suite passes; live provider and Echo acceptance remain pending.

## F1 first increment — 2026-12-09

- [x] Implemented lazy F1 lifecycle, read-only allowlisted route and four base tabs.
- [ ] Full Python/Node tests, real provider and physical resource/layout checks.
- [ ] F1 circuit artwork, favourite controls, live timing feasibility and football implementation.


## 2026-12-08 — on-demand sports apps proposal

User selected F1 and Football as next feature candidates with a strict low-resource/visible-only lifecycle. Researched providers, inspected existing app drawer and single-threaded Pi backend, recorded design and acceptance gates in [SPORTS-APPS.md](SPORTS-APPS.md). Existing Calendar already includes F1 session data; evaluate reuse without changing its current behavior. No runtime changes, no API probe, and no device testing yet. First implementation stage is shared lifecycle then F1; Football requires a free Pi-local API token if football-data.org is selected.

- [ ] Shared on-demand lifecycle and tests
- [ ] F1 integration and tests
- [ ] Football token/provider integration and tests
- [ ] Echo/Pi idle and repeated open/close performance gate

## Marquee follow-up — 2026-12-01

- [ ] Echo visual test: long/short title and artist, new song, full Player/queue, lyrics, mini-player, existing Home labels, rail resizing, animation settings. Confirm one-way movement and instant reset. Isolated checks passed.


## Lyrics footer follow-up — 2026-12-01

- [ ] Confirm the source label is absent and manual/automatic synced and plain lyrics still display correctly on Echo. Isolated regression checks passed.


## Mini-player colour follow-up — 2026-12-01

- [x] User accepted the centred controls and top-edge progress feature.
- [ ] Confirm the new white fill on the Echo; isolated regression checks passed.


## Latest mini-player validation — 2026-12-01

- [ ] Physical centre alignment and long-title fit, progress through play/pause/seek/skip, auto-hide/reveal and keyboard; JS syntax and isolated assertions passed.


## Latest validation — 2026-12-01

- [x] User confirmed all 12 prior physical Spotify regression checks work.
- [ ] Confirm latest Python suite count (not supplied); full Node suite outstanding.
- [ ] Auto Lyrics physical checks: default Off, On persistence, matching lyrics only, missing/instrumental, manual override until next song, queue/browser/overlay protection, Off and manual mode. JS syntax and isolated source/helper assertions passed.


## Current validation checkpoint — 2026-12-01

The checklist below records the original design gates, not today's deployment status. Current evidence and next action are in [CHATGPT-HANDOFF.md](CHATGPT-HANDOFF.md) and [prototype/README.md](prototype/README.md). Do not restart from pre-arrival.

- [x] Pi preflight, existing OS reuse, dashboard and paired HTTPS gateway deployed; user services and health timer previously confirmed working.
- [x] Echo Show unlocked/Android 11 installed, paired HOME launcher operational; local speaker/Connect playback and prior physical controls tested.
- [x] Spotify capability checks all eight HTTP 200 following explicit consent.
- [x] User reported 154/154 Python tests passed on 2026-12-01 at 18:06, before latest three commits.
- [ ] Latest full Python suite (expected 156; not yet executed), verify both services active after restart.
- [ ] Echo physical queue selection/context preservation/cancellation, compact browser navigation, gestures, mini-player reveal, conditional pins, hidden browser mode button and custom keyboard; see handoff checklist.
- [ ] Node source suites (Node unavailable on previous host); actual browser/device regression.
- [ ] Stage 8 extended performance/soak, paused at user request until UI polish accepted.



Updated 2026-11-26. Order confirmed by user; device and Pi checks pending until actual evidence is recorded.

## Gate A — acquisition and read-only checks

- [x] Selected target model H23K37 / checkers, charcoal black.
- [x] Documented candidate listing and reported return period.
- [x] User confirmed ordering an Echo Show 5 (2026-11-26).
- [ ] Confirm delivered unit, adapter, condition and final total if relevant.
- [ ] Test physical condition without updating stock Fire OS.
- [x] Install usbutils on Omarchy (user observed lsusb now runs).
- [x] Verify ADB/Fastboot 37.0.0p1 and usbutils 019 on Omarchy (2026-11-26).
- [ ] Test a data-capable cable/adapter with the actual device.
- [ ] Record redacted Fastboot product and exact LK.
- [ ] Check current upstream supported build; decide whether to proceed.

## Gate B — custom OS

- [ ] Verify exact release, source, amonet version and hashes if published.
- [ ] Confirm user wishes to modify after understanding brick/return risk.
- [ ] Complete unlock with stable power/USB; verify required recovery.
- [ ] Install correct checkers ROM per current guide.
- [ ] Check boot, touch, screen, sound, Wi-Fi, restart and stability.
- [ ] Test kiosk without Home Assistant, or select a standalone alternative.

## Gate C — Pi deployment (can start before delivery)

See [PRE-ARRIVAL.md](PRE-ARRIVAL.md) for safe preparation.

- [ ] Power on unused Pi; inspect OS/architecture, resources, ports and any retained Nextcloud files. Decide whether to reuse existing OS or use separate clean storage; no wipe without approval.
- [ ] Implement isolated headless backend and authenticated HTTPS device endpoints; preserve existing localhost-only behavior by default.
- [ ] Add negative tests: unauthorized requests, revoked credentials, spoofed proxy headers, blocked admin/OAuth paths, unencrypted requests, origin/CSRF and no-store.
- [ ] Verify protected credentials and no sensitive logging or persistent CGM data.
- [ ] Test restart/autostart, fail/recover and Nextcloud remains available.
- [ ] Validate kiosk trusts certificate, no HTTP fallback.

## Gate D — functions

- [x] User selected Pi hosting and supplied rough clock-first, right-rail UI concept (2026-11-26).
- [x] User accepted arrow + swipe reveal, configurable timeout, content expansion, floating More drawer and per-page auto-hide.
- [x] User accepted Home default B, fixed layout first, selectable clock styles, conditional lightweight presets/backgrounds, and no inactivity page switching.
- [x] User accepted Spotify visual direction, controls, floating device selector and compact mode dropdown (replacing three permanent buttons); requested physical volume and Echo mode subject to feasibility.
- [ ] Test mode dropdown current-mode display, selection/dismissal, unavailable mode handling and distinction from playback-device selector.
- [x] User accepted Weather B, selected current metrics, configurable forecast duration/icon styles, static weather backgrounds, Bournemouth and tap-day details.
- [x] User accepted existing Glucose layouts and range/scale functionality; existing renderer and reader reviewed.
- [x] User accepted compact Glucose view dropdown, selectable green/default and optional dynamic backgrounds, 6h/AUTO reload and unchanged chart interaction.
- [x] User accepted final Glucose 40/60 equal-height BOTH cards, minimal headers, no graph title, compact view and graph duration/scale dropdowns.
- [x] User accepted drawer/Settings layout, dismissal, reorder/pinning, immediate apply/reset and initial Settings/Calendar/System Information apps; delegated preference storage.
- [x] User accepted final themes, animation/display behavior, 10s hide, swipe-down contextual quick settings and Home startup.
- [ ] Review exact contextual controls and default palette/schedule; define Calendar/System Information scope before implementing.
- [ ] Test Graphite/Black, rail style/opacity, animation settings/reduced motion, 10s default, gesture conflicts, always-on behavior and Home startup; verify actual backlight via supported Android integration, not CSS alone.
- [ ] Test drawer dismissal without page change, intentional navigation, pin/order persistence and protected access; immediate settings apply, reset scope, save failure/retry, Pi/local non-sensitive preference recovery, no private data in cache.
- [ ] Test dynamic background boundaries with synthetic data, neutral stale/offline state, static green default, preference selection and 6h/AUTO reset; no clinical alert semantics or change to readings.
- [ ] Regression test all three Glucose views at 960 x 480 in both rail states; 1/3/6/12/24h time filtering, gaps, AUTO/FULL bounds and readable ticks; no extra upstream calls on changing range, no private data persisted; verify equal-height 40/60 cards, dropdown placement/targets, no clipping, no redundant titles, and clear stale/offline/sample labeling.
- [ ] Test physical +/- key events and mode-aware volume popup, safe privacy/power behavior, non-permanent fallback if necessary, no permanent volume icon/slider, extended device selector and far-right save button, no double volume changes or navigation side effects.
- [ ] Verify Spotify seek/shuffle/repeat/save permissions and endpoint/device support; test floating device selector and last-track paused/disconnected states.
- [ ] Experiment with official Spotify Android app/Connect on Echo Show, speaker output and background playback alongside kiosk; measure RAM; keep Echo mode unavailable until verified.
- [ ] Test one active Home layout/preset at a time, wallpaper sizing, settings persistence, clock styles, and verify idle never changes page; measure resource use on device.
- [ ] Validate navigation reflow, swipe/arrow, timer, per-page setting and drawer interactions in browser and on device.
- [ ] Build browser prototype at 960 x 480 with synthetic test data and review before hardware deployment.

- [ ] Spotify authorization and active-device metadata.
- [ ] Pause/resume/skip Xbox playback with PC fully off; check unsupported volume gracefully.
- [ ] Optional PC companion: local media/volume/visualisation, offline indication.
- [ ] Bournemouth weather: selected current conditions, clear forecast probability interval, sunrise/sunset local time, configurable daily duration (three-day default proposed), icon styles, static condition imagery, tap-day details, stale/offline status, no clipping or gesture conflicts.
- [ ] Gluroo real source verification locally with no reading/credential disclosure; compare timestamps against official app, verify source trend/units, graph gaps and stale/offline.
- [ ] Home widgets, navigation, layout on actual 960 x 480.
- [ ] Extended soak test: memory, input responsiveness, reconnect, reboot, overnight, no Nextcloud regression.
- [ ] User acceptance before marking complete.

## Evidence template

Date | component | exact version | test/action | expected | actual (redacted) | status | source/commit | next action.

For troubleshooting, record the first error, command, OS, reproducibility and resolution. Do not log personal readings, serials, credentials or unredacted network information. For medical display testing use synthetic cases and report only pass/fail or status/freshness, not actual values. Existing desktop test evidence belongs in existing docs; do not claim Pi/Echo Show validation from it.
