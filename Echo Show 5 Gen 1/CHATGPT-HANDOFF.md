# New conversation handoff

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

Next: pull, rerun all Python tests, then restart both existing services only if green and test F1.

## Latest checkpoint — F1 first increment (2026-12-09)

Recorded accepted sports app preferences in [SPORTS-APPS.md](SPORTS-APPS.md). Implemented F1 lazy mount/destroy, local read-only data route, Overview, Standings, Calendar and Results (race/qualifying/published grid). Football and visual/favourite/live extras remain pending. No new service or startup polling. JS syntax and 36 isolated simulated checks passed; Python/Node full suites, live data and physical verification pending. Pi: fast-forward prototype branch, run Python tests, restart both existing user services, refresh Echo, open Apps > Formula 1. Test all tabs, rapid exit/reopen, visibility, existing Spotify playback and memory.

## 2026-12-08 — on-demand sports apps proposal

User selected F1 and Football as next feature candidates with a strict low-resource/visible-only lifecycle. Researched providers, inspected existing app drawer and single-threaded Pi backend, recorded design and acceptance gates in [SPORTS-APPS.md](SPORTS-APPS.md). Existing Calendar already includes F1 session data; evaluate reuse without changing its current behavior. No runtime changes, no API probe, and no device testing yet. First implementation stage is shared lifecycle then F1; Football requires a free Pi-local API token if football-data.org is selected.

Previous marquee acceptance still not explicitly confirmed. Do not infer successful physical tests.

## Latest checkpoint — one-way marquee (2026-12-01)

User requested single-line scrolling long song names/artists and changing all existing marquees from back-and-forth to one-way reset. Applied to full Player, Lyrics footer, Spotify mini-player and existing Home marquees. Text that fits remains static; settings for disabled animation/reduced motion are retained. JS syntax and 146 isolated checks passed; real Echo visual confirmation and full Node suite pending. Pull prototype branch and refresh. Test long title/artist, queue, lyrics, mini-player, Home, short text, next track and rail resizing. No service restart/APK.

## Latest checkpoint — clean lyrics footer (2026-12-01)

User requested removing the bottom-right Lyrics · LRCLIB tag. Removed the UI element, all JS writes and unused CSS, retaining artwork/title/artist and the existing provider and Auto Lyrics behavior. JS syntax and 54 isolated lyrics/Auto Lyrics assertions passed; full Node/browser/physical confirmation pending. Pull prototype branch and refresh Echo display, no service restart or APK. Previous mini-player white-fill and Auto Lyrics physical confirmation not explicitly supplied.

## Latest checkpoint — white mini-player progress (2026-12-01)

User accepted the preceding mini-player layout and progress feature and requested a white fill instead of green. CSS fill is now #ffffff; no other application behavior changed. 37 isolated assertions passed; physical colour confirmation and full Node suite pending. Next: fast-forward the Pi prototype branch and refresh the Echo dashboard. No backend restart or APK required. Auto Lyrics physical testing remains unconfirmed unless separately reported.

## Latest checkpoint — mini-player polish (2026-12-01)

User requested centred mini-player controls and a thin song-progress line along the top. Implemented on shared Spotify browser mini-player: 3px green progress, existing playback clock, no new API requests; visible-only timer, centred controls, metadata retained. JS syntax and 65 isolated assertions passed; full Node and physical layout/timing pending. Auto Lyrics physical testing remains unconfirmed.

Next: Pi fast-forward `echo-show/prototype`, refresh dashboard (no backend restart/APK). Test centred controls with rail expanded/hidden and long titles; progress while playing, pause/resume, next/previous, end of track, hidden/revealed mini-player and search keyboard. Verify Auto Lyrics if not already checked. Record actual physical results before further changes.

## Latest checkpoint — Auto Lyrics (2026-12-01)

User confirmed all 12 prior physical regression checklist items work. No explicit fresh Python count was supplied, so 156 remains expected, not confirmed; Node tests remain pending. Latest change is optional Auto Lyrics, default Off, in Settings > Spotify and Spotify quick settings. Full Player only; existing LRCLIB lookup must return usable matching lyrics before automatic opening. Missing/instrumental/error tracks stay on Player. Returning manually to Player suppresses automatic reopen for that track. Automatic view returns to Player on track change before checking availability. Manual lyrics still work. No new scopes/API/APK/backend changes.

Next: on Pi `git pull --ff-only origin echo-show/prototype` in existing checkout, refresh Echo display. If previous full Python suite has not been run, run it; no service restart required solely for Auto Lyrics. Enable Auto Lyrics and verify available/missing tracks, manual override until track change, no interruption of browser/queue/overlays, preference persistence, Off and normal manual lyrics. JS syntax and 29 isolated assertions passed; physical and full Node tests pending. Resume Stage 8 only after feature acceptance.

The previous checkpoint below is historical; its physical checklist is now user-confirmed.

## Current checkpoint — 2026-12-01, 18:45 UK time

**Active branch: `echo-show/prototype` (application baseline `c5a90d4`).** The main branch remains the earlier design/mechanical baseline; do not switch to main for Echo deployment. This checkpoint supersedes pre-arrival and design-only status statements below. The historical notes are retained for provenance.

- Echo Show Gen 1 has been received, unlocked and boots Android 11; the paired Spotify Desk Android HOME launcher and official Spotify app are operational. Previously reported physical checks include speaker playback, Connect transfers, physical volume overlay, brightness/night mode, reboot/reconnection and System Information. Do not repeat firmware installation, pairing, or credential setup.
- Raspberry Pi 4 (8 GB), existing Debian installation, hosts the isolated loopback dashboard (8765), paired HTTPS device gateway (8443) and gateway health timer via user systemd. Autostart/recovery was previously verified. Preserve existing storage, private configuration, TLS and device session; no reimage or new secrets. Existing desktop/CAD baseline is separate.
- Home, Spotify, weather, supplementary Gluroo display, public Calendar (UK holidays/observances and F1, not private iCloud) and System Information are implemented. Optional PC agent controls were physically checked on Omarchy but further PC work is deferred in favour of Wi-Fi/Connect. Keep official Spotify Android as the Echo speaker engine.
- Spotify browser: capability and explicit OAuth expansion passed; all eight capability probes returned HTTP 200 after consent. Player, Queue, browser Home, recent/favourites, search, Library and detail/collection playback, playlist management/multi-playlist save and local pins are implemented in the branch. Playlist write safety/reconciliation and permission limits remain in place. Do not infer individual physical acceptance from implementation alone.
- **Last actual user-reported automated run (2026-12-01 18:06): 154/154 Python tests passed. Node was unavailable, so Node suites were not run.** This predates the latest queue/backend changes. Expected new Python count is 156, not a verified result. Stage 8 performance testing is paused at user's request until visual polish is accepted.
- Latest implementation commits: `f494d6f` (compact non-scrolling Spotify navigation, text-only Player/Spotify toggle, left-edge page swipe, conditional Pinned, hide browser mode control, remove visible mini-player reveal and custom on-screen search keyboard); `0ea7bad` (clickable queue using bounded, verified sequential skips instead of replacing playback context; exact device/current/next URI checks, invalid/ambiguous prefixes rejected); `c5a90d4` (cancel queue jump when opening overlays/selects and reveal mini-player by tapping empty screen outside page). Current deployment and physical acceptance of these three commits are unconfirmed.

### Next action — test the existing fixes, do not reimplement

On the Raspberry Pi, fast-forward the existing prototype checkout, run the full Python suite, and restart **both** dashboard and HTTPS gateway only if tests pass. No APK rebuild, re-pairing, OAuth consent, .env edits or firmware changes needed for this increment.

```bash
cd ~/Projects/Spotify-Desk-Echo-Prototype
git status -sb
git pull --ff-only origin echo-show/prototype
git log -1 --oneline
./.venv/bin/python -m unittest discover -s "Echo Show 5 Gen 1/prototype" -p 'test_*.py'
# Only after a clean test run:
systemctl --user restart spotify-desk.service spotify-desk-device.service
systemctl --user is-active spotify-desk.service spotify-desk-device.service
```

Expected 156 Python tests; record actual count/output and do not restart on failure. The new documentation commit may be HEAD; application baseline remains c5a90d4. Reload the Echo display. Test queue first/third item and context/order preservation, ambiguous/changed queue cancellation and opening overlays during a jump; do not retry unconfirmed skips automatically. Test mini-player visible/hidden layout, no unnecessary left navigation scroll, text-only toggle and left-edge swipe in both views, bottom swipe and empty-screen tap reveal, hidden Wi-Fi mode control in browser (Player retains mode), conditional pinned section, search keyboard editing/symbols/submit/hide, and playback/device selection regression. Record pass/fail and screenshots only privately with identifiers/readings redacted. Node/browser tests and extended soak remain pending; no performance claims. If any test fails, fix that specific regression and update this handoff, changelog and relevant implementation notes before proceeding.

---

## Historical design handoff (2026-11-26; superseded by current checkpoint)

**Historical handoff last updated: 2026-11-26**

Repository: https://github.com/Cousinsuke/Spotify-Desk  
Folder: Echo Show 5 Gen 1  
Branch: main (documentation baseline). Read the actual latest files before acting.

## User's intended project

- Repurpose a charcoal-black 5.5-inch Echo Show 5 (2019), not an 8-inch model, as the Spotify Desk touchscreen.
- Home dashboard, Spotify, Bournemouth weather, supplementary live CGM display; expandable to more widgets later.
- Spotify Wi-Fi mode must control the active Spotify Connect device (including Xbox) with the PC off. PC mode remains separate and optional; it controls local Windows/Omarchy media, system volume and audio meter when its companion is running.
- User explicitly selected the existing Raspberry Pi 4 (8 GB) as always-on host; user clarified the Pi is currently powered off and Nextcloud is no longer in use; no extra hardware or paid hosting if avoidable. No Home Assistant requirement.
- Reuse existing interface and code; keep old CAD/PCB and software baselines intact. Design for the 960 x 480 screen and 1 GB RAM.
- Follow the upstream exact-model guide; the stock firmware/bootloader must be checked first. Keep stock device offline until then.
- Use clear OS-specific commands (Omarchy/Arch Linux preferred for firmware checks; Windows 11 and Pi Linux are distinct). Never advise destructive steps before compatibility and prerequisites are known.

- New UI direction: user's rough reference has a large central clock/date, small weather line, abstract background and right-side vertical navigation. Five primary slots: Home, Spotify, Weather, Glucose, More. User accepted reveal by right-edge arrow AND inward swipe, configurable inactivity delay, content expands when hidden, per-page auto-hide, and grid icon opening a floating app drawer. Exact defaults, rail sizing and other visual details remain pending. For every design decision include Own idea and optional modifications. Home default B accepted (clock with subtle summaries); optional other fixed presets/backgrounds if lightweight, selectable clock styles, fixed layouts first, no automatic page changes on inactivity. Exact widget details inferred from B and need prototype review. Spotify direction accepted: current web player artwork left with immersive colour background selectable in Settings; previous/play/pause/next, seek, shuffle/repeat, save, floating device selector. User requests physical +/- with temporary volume popup and experimental Echo speaker mode; no permanent volume icon/slider, save song at far right and extended tappable active-device selector. If hardware volume fails, evaluate non-permanent fallback; preserve third privacy/power button, use a single compact Wi-Fi/PC/Echo dropdown with current mode and down arrow, separate from the bottom device selector. Last track retained in memory if lightweight, correctly labelled. Local Spotify playback, remote key bridge and new API actions unverified; see UI-DESIGN.md for sources and gates. Weather direction accepted: B large current weather above daily cards, temperature/condition/feels-like/rain probability/humidity/sunrise/sunset, configurable forecast duration, selectable icons, static condition-themed backgrounds, fixed Bournemouth, tap forecast day for details. Proposed three-day default and swipeable longer forecasts; details need prototype review. Glucose: user supplied existing browser screenshots and wants same LIVE/GRAPH/BOTH layouts, 1/3/6/12/24h and AUTO/FULL functionality, original chart algorithm and green design adapted to 960 x 480/right rail. Source code reviewed; default BOTH (remember view), 6h, AUTO. Final refinements accepted: compact view dropdown, selectable backgrounds with default green, optional dynamic red/green/yellow-orange/orange by display range (15+ orange; exact proposed boundaries in UI-DESIGN.md), 6h/AUTO on reload, existing graph unchanged. Final layout: no redundant Glucose/Libre 2 Plus or graph/current-reading headings, no DEMO in real live UI (synthetic previews remain labelled); dark page and lighter green cards, equal-height 40/60 BOTH split, view dropdown top-right, duration and scale dropdowns inside graph card replacing visible buttons/toggle. Preserve clear stale/offline status and update age. Dynamic colours purely aesthetic; neutral on stale/offline. Do not upload the screenshots or any private data. Drawer/Settings accepted: right-side floating Apps drawer, close button/outside tap/app selection, reorder apps and choose main rail pins, full Settings Centre plus quick settings, immediate apply/reset defaults, initial Settings/Calendar/System Information. User delegated storage; recommend Pi-authoritative non-sensitive preferences/assets with small local fallback. Apps name and Home/Apps protected access proposed; quick settings details and Calendar/System scope pending. Final display choices accepted: Graphite/Black only, selectable rail styles/transparency, 10s auto-hide default, selectable animation style/speed, manual brightness, manual/configurable automatic night mode, always-on display, top-edge downward swipe for contextual quick settings (exact controls proposed), Home on startup. All seven main design stages accepted; next isolated browser prototype. Read UI-DESIGN.md before designing or coding.

## Current checkpoint

The £45.99 used H23K37 candidate has a pictured UK 15 W adapter, seller condition Very Good, screenshot listing two units available, and a reported 30-day returns policy. A previous £42.29 unit sold. User confirmed ordering the Echo Show on 2026-11-26; awaiting delivery. Final price, exact shipped unit, condition, bootloader, cable capability and return eligibility after modification remain unverified. Existing Micro-USB cables cannot be tested on their own; an unbranded USB-C female to Micro-USB male adapter is available but data capability is unverified. Omarchy tool checks passed on 2026-11-26: android-tools 37.0.0.p1-1, ADB 1.0.41 / 37.0.0p1, Fastboot 37.0.0p1, usbutils 019; physical USB detection remains pending. USB utilities are installed on Omarchy; a bare-cable lsusb test returned no new device, which is expected.

The primary source for installation is the current Kiosk Satellite unlocking guide; model-specific firmware analysis is in HARDWARE-AND-FIRMWARE.md. A 2024 LK build is documented as supported, a 2019 LK is unsupported by Fastbrick USB, and the 2026 LK is not confirmed. Do not update Fire OS just to try to get a different LK. Do not assume stock firmware downgrades are possible.

The existing Gluroo reader and dashboard are already in the repository; a prior Windows live-feed test is recorded in docs/GLUCOSE-LIVE.md. The current medical-data endpoint is deliberately loopback-only. No secure external Echo Show connection or Pi deployment is implemented yet. Keep the upstream credential private on the Pi and do not expose the entire Flask app through a reverse proxy.

## Next step

While awaiting delivery, start with the read-only Pi preflight in PRE-ARRIVAL.md (Omarchy tool checks are complete). Pi is off and unused; existing OS/storage and whether old Nextcloud data should be preserved are unknown; do not assume a deployment architecture until preflight results arrive. Pi is now the user-selected initial host, to reduce Echo Show workload and simplify future expansion. Native Android APK or Termux loopback server are later alternatives; neither is tested. Do not erase existing storage without explicit approval. In parallel, build the isolated synthetic-data browser prototype on echo-show/prototype (all main design stages accepted), using UI-DESIGN.md. Start shared shell/Home/navigation/drawer/quick settings, then add pages and Settings in reviewable increments. Build the isolated headless backend separately after Pi preflight, then secure and test it before enabling real data. On delivery, keep stock Fire OS offline, inspect the device and follow INSTALLATION-AND-USB.md; request redacted product and LK version only. Do not flash until compatibility and the current guide are checked.

## Copy/paste prompt for a new chat

> Continue my Spotify Desk Echo Show 5 Gen 1 project in https://github.com/Cousinsuke/Spotify-Desk. Read every Markdown file in the "Echo Show 5 Gen 1" folder, then inspect relevant existing code and docs before making changes. Follow the latest handoff, preserve previous hardware/software work, and do not repeat resolved troubleshooting. Give practical OS-specific commands. After each meaningful research finding, fix, completed task or validation result, update the appropriate Markdown files and CHANGELOG directly in GitHub; refresh this handoff with the current status and next step. Label unverified assumptions and keep personal data, credentials and actual CGM readings out of GitHub. Ask for user validation where physical testing is required. Do not perform or recommend destructive flashing without checking the exact unit and current upstream guide.

## Documentation workflow

Read before editing; append dated evidence; keep one current next action; record actual test outputs in redacted form, not invented results. For changes to code, add tests and note commit(s), validation status and any rollback path. If GitHub write access is unavailable, say so and supply a patch or suggested document update instead of claiming it was saved.
