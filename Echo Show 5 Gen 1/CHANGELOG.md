# Echo Show 5 Gen 1 changelog

## 2026-12-10 — Automatic return confirmed; seamless assistant appearance trial

User confirmed background Hey Jarvis/Gemini conversation works, but Kiosk Satellite's native return setting left MainActivity foreground even though Spotify Desk remained default HOME. HA event listener confirmed started/listening/thinking/speaking/ended for the user's Echo. User confirmed ESPHome launch_app with package_name com.spotifydesk.echo works and the device-scoped HA event automation (ended, 1-second delay, launch_app, restart mode) fixes return. Automation is user-local; it always launches Spotify Desk after voice events rather than remembering arbitrary prior apps. No APK or firmware changes. User now wants to avoid visible transitions through the HA dashboard.

Current [Kiosk Satellite custom pages](https://kiosksatellite.com/docs/custom-pages/) and [voice settings](https://kiosksatellite.com/docs/voice-satellite/) allow a custom default page and native themed voice overlay. Native background wake still brings Kiosk Satellite to foreground; no documented option established for drawing that same Gemini conversation inside an independent Spotify Desk Activity. Do not claim no task switches. First reversible visual trial: add voice-assistant/jarvis.html (standalone Graphite landing screen, static decorative icon, no scripts, external assets, HA/Gemini keys, real data, or fake state). Copy to $HOME/homeassistant/config/www/desk-jarvis.html using sudo install, restart HA only if www newly created, verify /local/desk-jarvis.html responds. HA /local is unauthenticated, so keep this page non-sensitive. Kiosk Satellite Settings > Home Assistant > Custom Pages > Add page, name Jarvis and path /local/desk-jarvis.html, Save & Validate; then Settings > Navigation > Default dashboard (Classic) select Jarvis. Leave Share Home Assistant connection off for this page; never bypass TLS. Under Voice Satellite > Appearance choose Dark and suitable background/skin from installed UI. Keep existing return automation and native Spotify Desk HOME unchanged. Test background wake, no visible HA dashboard, readability, spoken reply, return, Spotify playback and privacy mute. If unsupported or not smooth, restore previous Kiosk default dashboard and retain working automation. Actual on-device appearance not tested. This is not yet a Jarvis app inside Spotify Desk; a fully unified native overlay requires separate design (own voice engine or safe host migration, including native brightness/volume, official Spotify launch, gateway CA and pairing compatibility). Existing Android launcher has scoped CA trust and native functionality; do not migrate all dashboard pages into Kiosk blindly. No additional persistent services or polling. HA MCP/weather and authorized Spotify voice remain pending.

## 2026-12-10 — First Gemini conversation confirmed

User completed HA onboarding and Kiosk Satellite connection, added discovered ESPHome Echo device using encryption key copied via scrcpy, and showed Voice Satellite enabled, Listening, HA Added, mic unmuted. HA's standard speech pipeline setup wizard was exited without selecting a subscription or local speech models. Wake Word Tester graph rose above threshold for Hey Jarvis using vsWakeWord. User configured Gemini API key privately, selected Google Gemini Realtime as Assistant 1, Preferred as Assistant 2, and confirmed the spoken assistant test works inside Kiosk Satellite. Exact model/voice, latency, recording quality and free-tier quota not independently verified. Google Search recommended off, provider default endpoint, no API key recorded. Scrcpy installed on Windows and working. Next: opt-in test Keep listening in the background, return HOME to Spotify Desk, test wake/reply/overlay, then physical mute, simultaneous Spotify audio and resource measurements. Keep Start on boot off until verified; no HOME takeover. If background listening fails or degrades playback, disable it again. No Spotify voice integration or new application code implemented. Weather/local commands need separate verification.

## 2026-12-10 — Home Assistant Container launched

User created $HOME/homeassistant/config and successfully pulled and launched the official stable Home Assistant Container with host networking, TZ Europe/London, restart unless-stopped, 60-second stop timeout and persistent /config bind mount; no privileged flag or D-Bus mount. Docker showed homeassistant Up 23 seconds, s6 services started, no fatal error in supplied initial log; actual HTTP readiness/onboarding not yet confirmed. RAM used 589→794 MiB, available 1.2→1.0 GiB, swap used 22→36 MiB. Both Spotify Desk user services active. User obtained LAN HA address via SSH connection (port 8123); use local address, do not expose externally. Next: complete local owner onboarding, skip unrelated discovered integrations, recheck memory and HA logs/HTTP readiness, then connect existing Kiosk Satellite without replacing Spotify Desk HOME. No cloud account, token, voice engine, or API billing configured yet. Nextcloud retained stopped with restart=no. Spotify voice integration still unresolved.

## 2026-12-10 — Nextcloud stopped; Home Assistant trial ready

User approved stopping Nextcloud while preserving all data. User executed docker update --restart=no for nextcloud-app-1, nextcloud-cron-1, nextcloud-redis-1 and nextcloud-db-1, then stopped app/cron followed by Redis/DB. All four containers remain listed as Exited; app, Redis and MariaDB exited 0, cron exited 137 (forced termination; no data deletion performed, integrity not independently verified). RAM used 747→589 MiB, free 116→269 MiB, available 1.1→1.2 GiB; swap used 22 MiB. Both Spotify services active. To restore Nextcloud manually: sudo docker start nextcloud-db-1 nextcloud-redis-1; once ready, sudo docker start nextcloud-app-1 nextcloud-cron-1. Restart policy remains no. No HA installed yet. Next: separate persistent $HOME/homeassistant/config directory, official stable HA Container image with host networking for LAN discovery, TZ Europe/London, 60s stop timeout and unless-stopped restart; omit privileged and D-Bus access for initial network-only trial. Docker Engine 26.1.5 meets documented minimum 23.0 (https://www.home-assistant.io/installation/linux/). Verify logs, memory, port 8123 and existing services, complete local onboarding only if healthy; no router port forwarding, no voice engine/API installation yet. Stop HA if memory pressure or dashboard degradation occurs; preserve config. User should not share credentials/tokens.

## 2026-12-10 — Confirmed Pi hardware and HA memory budget

User supplied board revision b03115, Pi 4 Model B Rev 1.5, aarch64, MemTotal 1889872 kB, no explicit total_mem/gpu_mem or mem= settings found by supplied checks. [Official Raspberry Pi revision table](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html) confirms 2 GB physical RAM; supersedes earlier 8 GB assumption for this host. Docker stats reports 0B/0B for all four running Nextcloud containers, so per-container RAM cannot be inferred. [Official HA Pi guidance](https://www.home-assistant.io/installation/raspberrypi/) lists 2 GB minimum. Proposed HA Container trial with cloud STT/AI and local Echo wake detection, no heavy local models. Before install, obtain approval to stop Nextcloud containers gracefully (app and cron before Redis/MariaDB), without removing containers, volumes or altering restart policies; reassess free -h and Spotify service state. No stop, installation, or runtime changes yet. Spotify voice policy/official route remains unresolved.

## 2026-12-10 — Home Assistant preflight: memory discrepancy

User reported Docker 26.1.5, Compose 2.26.1, TCP 8123 unoccupied, 19 GB available root storage, 1.8 GiB total RAM and 1.1 GiB available RAM, 1.8 GiB swap with 22 MiB used. Four Nextcloud containers are running (app, cron, Redis, MariaDB). This contradicts earlier recorded 8 GB Pi memory; physical RAM, host model and boot limits require verification before HA installation. Official HA Pi guidance specifies at least 2 GB RAM (https://www.home-assistant.io/installation/raspberrypi/). Next: read model, board revision, architecture, /proc/meminfo, any explicit total_mem/mem= boot limit, and Docker memory statistics. Preserve Nextcloud data and running services; do not stop containers, alter boot configuration or install HA until resource assessment and user approval as appropriate. No deployment changes made.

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

## 2026-12-09 — F1 first increment

## Accepted design preferences — 2026-12-09

Football: Premier League, Championship and Champions League; collapsible competition sidebar; team badges, goal scorers, favourites, last-five form, starting line-ups and match statistics. F1: circuit maps, driver photos/team logos, favourite drivers/teams, qualifying, starting grid and live timing subject to API availability. No specific favourites selected. Both use global Graphite/Black themes with sports-specific accents, scores/results visible, no spoiler mode. User requested no other layout changes. Do not assume paid access or invent missing data.

## First implementation — 2026-12-09

F1 first increment: drawer/optional rail entry, dynamically imported frontend, overview with next published GP/countdown/UK weekend schedule, current season calendar, driver/constructor standings, latest published race/qualifying results and published grid for latest race result. Overview uses standings shortcut rather than leader cards. Circuit maps, images/logos, favourite controls, upcoming starting grid and live timing are deferred, not simulated. Football remains planned. Uses Jolpica's documented races, standings, results and qualifying endpoints, no token, visible source credit, fixed view-only local route. Bounded single worker, small on-demand TTL cache on Pi, no sports API requests at startup. Tab/exit/hidden document cancels browser fetches, retries and countdown, discards DOM/state and ignores late responses. An already-started upstream request may finish; module code and bounded cache can remain resident. JS syntax and 36 simulated lifecycle/shortcut assertions passed; no direct provider probe, Python/Node full suites, physical layout or RAM measurement yet. Added JS and Python regression tests. Both existing services must restart for routes/assets. No APK change.

## 2026-12-08 — on-demand sports apps proposal

User selected F1 and Football as next feature candidates with a strict low-resource/visible-only lifecycle. Researched providers, inspected existing app drawer and single-threaded Pi backend, recorded design and acceptance gates in [SPORTS-APPS.md](SPORTS-APPS.md). Existing Calendar already includes F1 session data; evaluate reuse without changing its current behavior. No runtime changes, no API probe, and no device testing yet. First implementation stage is shared lifecycle then F1; Football requires a free Pi-local API token if football-data.org is selected.

## 2026-12-01 — One-way metadata marquee

User reported long track titles truncating and artist lists wrapping on the full Player. All current-track metadata on Player, Lyrics footer and Spotify browser mini-player now uses the existing Home overflow measurement scheduler: one line, scroll left only if overflowing, hold at the end, reset immediately to start, repeat. Existing Home marquees (including weather) use the same one-way animation instead of alternating. Short labels stay static; global animation-off and reduced-motion settings remain respected; the Home-specific marquee preference still applies only to Home. Shared observer/animation-frame lifecycle follows page, browser and viewport changes; no new polling or backend changes. JS syntax and 146 isolated regression assertions passed across marquee, lyrics, Auto Lyrics, mini-progress and browser checks. Full Node/browser and Echo visual verification pending. Pull and refresh, no service restart or APK.

## 2026-12-01 — Clean lyrics footer

User requested removing the bottom-right “Lyrics · LRCLIB” label. Removed the source label element, all three associated UI text writes and unused footer-label CSS. Artwork, track title and artist remain; full footer width is available for metadata. LRCLIB remains the lyrics provider; synced/plain rendering, lookup, Auto Lyrics, caching and attribution in project documentation remain unchanged. JS syntax and 54 isolated lyrics/Auto Lyrics assertions passed, including new label-removal guards. Full Node suite and physical display confirmation remain pending. Static frontend change only: pull and refresh; no backend restart or APK.

## 2026-12-01 — White mini-player progress indicator

User accepted the centred mini-player controls and top-edge progress indicator, and requested white instead of green. Changed only the progress fill colour to pure white (#ffffff); existing 3px height, track background, placement, progress timing, visibility and controls are unchanged. 37 isolated mini-player assertions passed in JS runtime, including a new white-fill source guard; full Node/browser run and physical confirmation of the new colour pending. CSS-only application change: fast-forward and refresh, no service restart or APK update.

## 2026-12-01 — Centred Spotify mini-player and top progress line

User requested previous/play-pause/next centred rather than right-aligned and a song progress line along the top of the Spotify Home mini-player. Shared browser mini-player now uses symmetrical flexible columns with the transport group exactly centred and left metadata/artwork retained with ellipsis. A thin 3px Spotify-green read-only line spans the top edge, fills left-to-right from the existing playback clock, freezes when paused, reflects seek/track changes, clamps to 0–100% and clears for unavailable/unknown duration. No seek gesture, extra labels or extra API traffic. Shared Home/Search/Library mini-player inherits the layout. Reuses existing 200ms visible live progress scheduler (sample uses existing tick); stops when mini-player auto-hides, browser closes, document hides or search keyboard covers it, refreshes on reveal. Existing Spotify Connect/PC/sample playback, artwork, auto-hide and reveal unchanged. JS syntax and 65 isolated mini-player/browser assertions passed using JS runtime; full Node/browser and physical tests pending. Static assets only; pull and reload, no service restart or APK. Previous Auto Lyrics physical acceptance not explicitly reported.

## 2026-12-01 — Auto Lyrics (opt-in)

User confirmed all previous Echo physical regression checklist items worked (queue, browser, gestures, mini-player, pins, keyboard, controls). No new Python count or Node run supplied; last explicitly reported Python result remains 154/154 before queue changes. User requested automatically opening lyrics only when available, manual return to Player, and an on/off preference.

Settings > Spotify and Spotify quick settings now include Auto Lyrics (Off default, On). On the full Player in Wi-Fi/Echo mode, while a track is playing, the existing current-track lyrics endpoint is queried once per visible track visit, with its existing bounded pending retries and server cache. Only a matching track with usable synced or plain lines opens automatically. Missing/instrumental/error/empty/mismatched responses leave Player visible. Automatically opened lyrics close when track changes or becomes unavailable, then the new track is checked; manual Player return suppresses automatic reopening for that song until a different track. Manually opening Lyrics remains supported even when disabled. Automatic switching is blocked while browsing, on other pages, with queue/overlays/selects/playlist panel open, during pending playback commands, in PC/sample mode, or when hidden. Disabling Auto Lyrics closes only an automatically opened view. No new endpoint, Spotify scopes, persistent lyrics cache, APK change or service restart needed for this frontend-only increment. Opting in sends current track metadata to LRCLIB via the existing Pi service automatically; no credentials or user identifiers sent. JS syntax and 29 isolated assertions passed in JS runtime; full Node/browser/physical tests not run. Pull and reload; test Off/On persistence, available/missing/instrumental tracks, next track, manual override, paused playback, queue/browser protection and normal manual lyrics.

## 2026-12-01 — Current deployment checkpoint and Spotify browser polish

- Repository audit: all 11 Markdown files on `echo-show/prototype` inspected; top-level pre-arrival handoff/changelog/roadmap were behind the implementation, now explicitly historical. Active code baseline `c5a90d4`; original main/CAD and application code unchanged by this documentation update.
- Recorded already-operational Pi/Echo deployment, public Calendar, native controls, optional deferred PC mode and live dashboard. Earlier evidence retained in prototype/Android notes.
- Spotify capability expansion: all eight probes HTTP 200 after user consent. Browser Home/Search/Library/details, collection playback and playlist management present; recent commit range `c345573` through `791ac7f`. Last actual user test: 154/154 Python passed at 18:06; Node unavailable.
- Latest UI and queue commits `f494d6f`, `0ea7bad`, `c5a90d4`: compact browser, conditional pins, gesture/text navigation, custom search keyboard, context-preserving verified queue skips and overlay cancellation/empty-screen mini-player reveal. Tests authored; expected 156 Python, not yet confirmed. Stage 8 performance test paused by user.
- Next: pull existing Pi branch, full Python suite, restart dashboard and gateway only on pass, reload and physically verify latest queue/browser/keyboard behavior. No new implementation, firmware changes, credential changes or APK rebuild in this checkpoint.


## 2026-11-26 — Final display choices accepted; design baseline complete

- User selected Graphite/Black only, rail styles/transparency, 10s default hide, selectable animations, manual brightness, manual/configurable auto night mode, always-on display, top-edge swipe-down quick settings with per-app controls, and Home on startup.
- Proposed shared context-aware quick settings and Graphite default; exact shortcuts and night schedule pending. Backlight/always-on/gestures need device verification. All seven main design stages accepted; next isolated synthetic browser prototype on echo-show/prototype, alongside read-only Pi preflight. No app or hardware changes in this documentation commit.

## 2026-11-26 — App drawer and Settings direction accepted

- User selected right-side floating drawer, close/outside/app-selection dismissal, Settings Centre plus quick settings, reorder/pin apps, immediate apply and reset defaults. Initial additional apps: Settings, Calendar, System Information.
- User delegated preference storage for resource efficiency; recommend Pi-authoritative non-sensitive preferences/assets plus small local fallback. Apps label and protected Home/Apps access proposed, not individually approved. Calendar/System scope and quick settings details pending.
- Next final themes, animations and display behavior review. Documentation only, no application or hardware implementation.

## 2026-11-26 — Final Glucose layout locked for prototyping

- User requested no redundant Glucose/Libre 2 Plus or demo header in normal live UI, dark green background and lighter green cards, compact view selector top-right and graph duration/scale dropdowns within graph card.
- User explicitly selected equal-height 40/60 reading/graph split for BOTH and no graph title. Keep original data/scale behavior, stale/offline status and supplementary-display notice; synthetic previews remain labelled. No private screenshots or readings added.
- Documentation only; next app drawer and Settings design review.

## 2026-11-26 — Final Glucose refinements accepted

- User selected compact view dropdown, selectable backgrounds with green default and optional dynamic red/green/yellow-orange/orange colours, 6h/AUTO reset on reload and unchanged graph interaction.
- Recorded proposed aesthetic colour boundaries based on existing display band and requested 15+ orange, neutral stale/offline appearance and low-cost CSS implementation. No clinical thresholds or new alerts; exact palette and device performance pending.
- Next review floating app drawer and Settings; documentation only, no application or Pi changes.

## 2026-11-26 — Existing Glucose layout retained

- User supplied existing browser screenshots and requested same appearance/behavior rather than a full redesign. Preserve LIVE/GRAPH/BOTH, visible 1/3/6/12/24h buttons, AUTO/FULL toggle and original chart geometry/data semantics; adapt to 960 x 480 and right rail. Reviewed actual renderer, frontend, reader and docs. No private screenshots/readings copied into Git.
- Documented existing defaults (BOTH, remembered view, 6h, AUTO), time filtering, gaps, scale rules and backend limitations. Proposed minor visual consistency choices; not approved yet. Next complete these and review app drawer/Settings. No application or Pi changes.

## 2026-11-26 — Weather direction accepted

- User selected B large current weather above daily cards; temperature/condition, feels-like, rain probability, humidity and sunrise/sunset; configurable forecast duration and icon styles, condition-themed static backgrounds, always Bournemouth, tap day for details.
- Proposed three-day default, swipeable longer forecast, Pi-served static images and cached forecast/day-details panel; exact detail layout, API fields and resource impact pending. No implementation or hardware tests.
- Updated UI-DESIGN.md, handoff, README, architecture and roadmap. Next review Glucose using established chart preferences.

## 2026-11-26 — Spotify mode dropdown refinement

- User requested replacing the three permanent Wi-Fi/PC/Echo buttons with a compact dropdown and down arrow to reduce clutter. Display the active mode when closed; show available modes when opened, keep the playback-device selector separate. Echo mode and hardware volume remain unverified. Documentation only; Weather review next.

## 2026-11-26 — Spotify bottom row refinement

- User removed the permanent volume icon from the Spotify design; move save-song action to its position on the far right, extend the tappable playback-device selector across the remaining space. Physical volume keys and transient popup preferred. Hardware forwarding remains unverified; consider non-permanent fallback only if necessary. Documentation only; next Weather review.

## 2026-11-26 — Spotify direction accepted; physical controls and local audio research

- User selected current web player's left artwork/right controls with immersive styling, selectable backgrounds, previous/play/pause/next, seeking, shuffle/repeat and like/save; floating device selector.
- Requested physical +/- with transient volume popup and a third Echo speaker mode. Exact-model Kiosk Satellite guide assigns third button to screen power/privacy; preserve these, use three touchscreen selectors. Hardware key forwarding and local Spotify Android/Connect playback remain untested; Web API cannot stream audio. Record alternatives and sources in UI-DESIGN.md.
- Prefer last-track metadata/artwork in memory with correct paused/disconnected label if lightweight; minimal fallback. No implementation or hardware tests; next Weather layout review.

## 2026-11-26 — Home direction accepted

- User selected default B (clock with subtle widgets), optional other fixed presets if lightweight, background options conditional on resources, selectable clock styles, and fixed layout first with optional low-cost customization.
- User explicitly requires staying on current page during inactivity; page changes only by user choice. Layout B's three compact summaries are inferred from selected concept, not separately approved; validate in prototype.
- Documented one-active-layout approach, static resized wallpapers served by Pi, no initial drag/resize editor and unmeasured performance. Next design review: Spotify, with Own idea on all questions. No code/device changes.

## 2026-11-26 — Navigation behavior accepted

- User selected right-edge arrow + inward swipe to reveal; configurable inactivity timeout; full-width content when hidden; grid icon opens floating app drawer; per-page auto-hide settings.
- Updated UI-DESIGN.md, handoff, README and roadmap to supersede the earlier proposals. Default timeout and exact visual design not selected. Next review Home with Own idea options. No implementation or hardware changes.

## 2026-11-26 — Collapsible navigation proposal and design review process

- User proposed automatically hiding the right navigation icons after inactivity to reclaim screen space, with tap or small right-edge arrow to reveal.
- Recorded candidate behaviors in UI-DESIGN.md and updated handoff/README. Exact timing, reveal gesture, layout behavior, More and page designs remain open.
- User requests ideas/questions for every design stage with an explicit Own idea option, including modifications to proposed ideas. Start navigation and Home, then iterate other pages. No code or device changes.

## 2026-11-26 — Pi hosting selected; dashboard concept received

- User explicitly selected the Pi backend for future expansion and to reduce workload on the Echo Show.
- User supplied a rough UI reference with central clock/date, small weather line, abstract wallpaper and right-side vertical icon rail. The final question-mark icon is a placeholder for additional features.
- Recorded proposed five-slot navigation (Home, Spotify, Weather, Glucose, More), proposed grid icon and separate More page first, plus alternatives. Exact icons, page layout and interaction remain for user review.
- Added UI-DESIGN.md and refreshed handoff, pre-arrival plan and roadmap. No implementation, firmware or Pi changes; reference image described in text, not uploaded.

## 2026-11-26 — Omarchy tools verified; hosting alternatives reviewed

- User verified installed ADB 1.0.41 / 37.0.0p1, Fastboot 37.0.0p1 and usbutils 019 on Arch x86_64. Tool availability confirmed, not physical USB compatibility.
- User clarified Pi is powered off and Nextcloud is no longer used. Pi remains recommended initial host; native Android and Termux are possible later experiments without a separate server. Free cloud hosting is not preferred for private CGM data. See SOFTWARE-AND-PI.md.
- Next action: power on and inspect existing Pi OS/storage; no reimage without permission. No application or device changes performed.

## 2026-11-26 — Order confirmed; pre-arrival preparation

- User reported ordering the Echo Show 5; awaiting delivery. No bootloader or actual hardware result yet.
- Prioritized read-only Raspberry Pi inspection and Omarchy tool verification, followed by an isolated headless dashboard, synthetic-data UI tests at 960 x 480, and secure connectivity. See PRE-ARRIVAL.md.
- No Pi installations, firmware changes or root application changes made. Next step: obtain redacted Pi preflight output and verify tools.

## 2026-11-26 — Documentation baseline

- Created dedicated project folder for the Echo Show direction, preserving the existing root code, CAD/PCB work and documentation.
- Captured the Hardware Haven video description links, Kiosk Satellite alternative and exact target model. Rechecked upstream model guide, unlocking guide, known image release and Firebreak firmware analysis. Documented the 2024/2019/2026 LK distinction and why archive counts cannot predict a unit's success probability.
- Recorded current £45.99 candidate, pictured adapter and reported 30-day returns; prior £42.29 listing sold. No purchase or bootloader verification confirmed.
- Recorded Omarchy usbutils fix and corrected interpretation of bare-cable lsusb tests. USB-C to Micro-USB adapter data capability remains unknown.
- Proposed always-on Pi deployment, no Home Assistant dependency, separate PC companion, authenticated HTTPS and secure GGC credential handling. No Pi changes, flashing, code changes or actual-device tests performed.
- Added handoff and validation roadmap.

## Earlier discussion summary (November 2026)

- Initial research considered TECHO5 and larger Echo Show 8; user rejected 8-inch size and requested black. Video screenshots clarified first-gen Android route rather than TECHO5.
- Gen 2 considered as fallback with a distinct image and unlocking procedure. Current selection returned to first-gen model.
- Discussed PC-independent Spotify Connect control (Xbox), optional PC mode, weather and supplementary glucose display. Existing documented GGC reader is the starting point; secure remote health-data transport remains open.
- Discussed stock firmware updates/downgrades, confirmed 2024 LK support and identified alternative test point method as higher risk/unverified for actual unit.

Future updates: append dated entries with evidence and exact versions, distinguish proposed from tested, refresh CHATGPT-HANDOFF.md and checklist after significant progress.
