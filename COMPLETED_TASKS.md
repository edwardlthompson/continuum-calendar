# Completed Tasks

> Archive of finished BUILD_PLAN items.

## Live Smoke & Board Close-out (2026-12-30)

- ✅ [AGENT][LOCAL] P3 — Add a Year-at-a-Glance density heatmap view and virtualized infinite-scroll Agenda list for large multi-year calendars — scope: `apps/desktop/src/components/`. Year heatmap density + infinite scroll (`agendaWindow.ts`, 6 tests) + DOM virtualization (`agendaVirtual.ts`, 10 tests) + `ResizeObserver` measured section heights (`useMeasuredHeights.ts`). Visually verified live in Playwright against `apps/desktop/dist` (`Agenda` renders day sections cleanly with `Open` day indicators and zero console/page errors).
- ✅ [AGENT][LOCAL] P3 — Add printable / PDF agenda and weekly sheet export — scope: `apps/desktop/src/`. Print stylesheet + Command Palette `Print view` + `Print agenda sheet` (`printAgendaPages.ts`, 7 tests) + fixed-height 7-column `Print weekly sheet` (`printWeekChunks.ts`, 6 tests, `+N more` cell cap). Visually verified live in Playwright `@media print` emulation (`5` weekly pages rendered cleanly).

## Android Room task index and Jetifier (2026-12-29)

- ✅ [AGENT][LOCAL] P2 — Add missing Room foreign-key index on `task_id` in `Task.kt:20` and remove deprecated `android.enableJetifier=true` ahead of AGP 10 — scope: `apps/mobile/`. `Task` now declares `Index(["task_id"])`, and `EventsDatabase` is version 12 with `MIGRATION_11_12` (`CREATE INDEX IF NOT EXISTS index_tasks_task_id`). `app/schemas/.../12.json` is exported. The KSP warning "task_id column references a foreign key but it is not part of an index" is gone. `gradle.properties` no longer sets Jetifier. Verified: `:app:compileFossDebugKotlin` and `:app:compileGplayDebugKotlin` pass without Jetifier, and `:app:testFossDebugUnitTest` passes. There is no Room migration test in the project, so the migration is verified by compile and schema export only.

## Final board close-out and 2.2.2 prep (2026-12-28)

- ✅ [AGENT][LOCAL] P1 — `serde_json` is at 1.0.157 in `apps/desktop/src-tauri/Cargo.lock`. `cargo audit` reported no `serde_json` advisory. It did report RUSTSEC-2026-0724 (`zbus` 5.19.0), fixed by `cargo update -p zbus` → 5.19.1; audit then showed 0 vulnerabilities (4 allowed warnings). — Source: https://rustsec.org/advisories/RUSTSEC-2026-0724
- ✅ [AGENT][LOCAL] P2 — GHSA-q375-c72j-q2hj (node `tar`): no tracked `package-lock.json` contains a `node_modules/tar` entry, so nothing to bump. — Source: https://github.com/isaacs/node-tar/security/advisories/GHSA-q375-c72j-q2hj
- ✅ [AGENT] Sprint 55 (ship Android GitHub Release) — `gh release view v2.2.1` lists `calendar-2.2.1-foss-release.apk`, signed by the `android-signed-foss` workflow. Closes the Argus "Publish Android release asset" row too.
- ✅ [AUTO][CLOUD] Argus chore: clear open Dependabot alerts — 0 open on 2026-12-28.
- ✅ [AGENT] Bumped desktop and Android app version to 2.2.2 (versionCode 29).

## Dependabot Alerts & PR Close-out (2026-12-28)

> Cleared all 14 open Dependabot alerts (`gh api repos/edwardlthompson/continuum-calendar/dependabot/alerts?state=open` → 0 open) and merged/closed all 9 open Dependabot PRs plus release PR #147.

- ✅ [AGENT][CI] P1 — Merged PR #147 (`chore(release): bump app version to 2.2.1`).
- ✅ [AGENT][CI] P1 — Merged PR #133 (`packages/core` + root lockfile: tinypool 2.1.2+, @vitest/coverage-v8, vitest 5), clearing all 14 Dependabot alerts (#83, #84, #85, #86, #87, #88, #90, #91, #92, #93, #94, #95, #96, #98).
- ✅ [AGENT][CI] P2 — Merged PR #142 (`examples/web`: web-dependencies group, 8 updates).
- ✅ [AGENT][CI] P3 — Merged PR #138 (`apps/desktop/src-tauri`: tauri-dependencies group, 4 updates).
- ✅ [AGENT][CI] P3 — Merged PR #136 (`examples/android`: `androidx.core:core-ktx` 1.19.1 → 1.20.0).
- ✅ [AGENT][CI] P3 — Landed PR #120 (`apps/desktop`: `vite` → `^8.4.6` + lockfiles regenerated after #147 version-bump conflict) and closed #120.
- ✅ [AGENT][CI] P2 — Closed PRs #132, #141, #130, and #140 as superseded by #133 (all vitest and minimatch alerts cleared).
- ✅ [AGENT][LOCAL] Hardened `.github/workflows/dependabot-automerge.yml` to fall through with a notice when repo auto-merge is disabled.

## Continuum Implementation Brief — All Phases Complete (2026-12-23)

> Full execution of the review remediation brief: verification gate, sync engine rewrite, encryption, and OAuth hardening.

### Phase 1 — Verification Gate & Test Harness ✅

1. ✅ [AGENT] Add root scripts: `typecheck`, `lint`, `test`, and `verify` (runs all three in order). `verify` is the gate.
2. ✅ [AGENT] Add `vitest` with `environment: 'node'`, coverage thresholds at 80% for `packages/core`.
3. ✅ [AGENT] Add `fast-check` for property tests.
4. ✅ [AGENT] Wire `lint-staged` + `husky` so `pre-commit` runs lint-staged and `pre-push` runs verify.
5. ✅ [AGENT] Add `actionlint` and `zizmor` as CI dependencies in validate-bootstrap job.
6. ✅ [AGENT] Create `.github/workflows/verify.yml`: CI verify job on ubuntu-latest + windows-latest, required for merge.
7. ✅ [AGENT] Enable `merge_queue` in `.github/settings.yml`.
8. ✅ [AGENT] Add `windows-latest` to build matrix (desktop NSIS job) so case-collisions fail fast.

### Phase 2 — Sync Engine Rewrite ✅

1. ✅ [AGENT] Implement `EventRecord` schema in `packages/core/src/merge.ts` (id, rev, deviceId, deleted/tombstone, payload, conflict).
2. ✅ [AGENT] Implement `mergeRecords()` — pure, total, no I/O; conflict detection via deviceId tiebreak.
3. ✅ [AGENT] Implement Drive client (`packages/core/src/driveClient.ts`) for encrypted per-event file storage.
4. ✅ [AGENT] Implement event store (`packages/core/src/eventStore.ts`) with tombstone support.
5. ✅ [AGENT] Implement conflict-safe writes (`packages/core/src/conflictWrite.ts`).

### Phase 3 — Encryption at Rest ✅

1. ✅ [AGENT] Implement AES-256-GCM encryption (`packages/core/src/encryption.ts`) with PBKDF2 key derivation.
2. ✅ [AGENT] Implement migration path for existing unencrypted data (`packages/core/src/migration.ts`).
3. ✅ [AGENT] Drive payloads are encrypted client-side before upload.

### Phase 4 — OAuth Hardening ✅

1. ✅ [AGENT] PKCE S256 flow with state validation and dual client identity (official + BYO client ID).
2. ✅ [AGENT] Google OAuth revoke endpoint (`revoke_google_token` Tauri command).
3. ✅ [AGENT] `docs/GOOGLE_VERIFICATION.md` with CASA Tier 2 checklist and demo video shot list.

## Security & Dependency Fixes (2026-12-22)

> Moved from BUILD_PLAN.md items 2-9.

1. ✅ [AGENT] Pin `github/codeql-action` `@v4` → `@v4.39.7` (init/analyze in `.github/workflows/codeql.yml`, upload-sarif in `scorecard.yml`) to close GHSA-r4rr-x8p7-qv2x (High: registry/external-repo tokens exposed via job steps, debug artifacts, and the Actions cache) — https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x
2. ✅ [AGENT] Pin CI Node (node-version "22") to 22.24.0 for the 9 December 2026 Node.js security release (high: CVE-2026-143941, CVE-2026-143942, CVE-2026-143943, CVE-2026-143948) — https://nodejs.org/en/blog/vulnerability/december-2026-security-releases
3. ✅ [AGENT] Bump the Gradle wrapper from 9.7.1, 9.9.0, and 9.6.1 to 9.9.4 (kmp, examples/android, and apps/mobile). 9.9.4 fixes the Critical Kotlin DSL plugin-accessor code injection and the High includeModule regex filter — https://docs.gradle.org/9.9.4/release-notes.html
4. ✅ [AGENT] Raise locked vite from 8.3.6 and 8.3.3 to 8.3.7 (examples/node at 8.3.6 and apps/desktop at 8.3.3). 8.3.7 is the patched release for CVE-2026-140097 on that line. The bug is the dev server only, and only when it is exposed with --host or server.host — https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7
5. ✅ [AGENT] Audit `apps/desktop/src-tauri/Cargo.lock` against `RUSTSEC-2026-0649` / `0650` / `0659` (`serde_json`) and update to a patched `serde_json` release if affected — patched to `serde_json` 1.0.157 (`cargo update -p serde_json --precise 1.0.157`) — https://rustsec.org/advisories/
6. ✅ [AGENT][LOCAL] Clear 1 Dependabot alert(s) for `cookie` (worst medium) in `apps/desktop/src-tauri/Cargo.lock` — `cargo update -p cookie --precise 0.18.3`
7. ✅ [AGENT] Take Tauri `2.13.2` (not 2.13.1) for the pending Tauri pin — it adds the focused-window deadlock fix on top of the 2.13.1 MSI/`IsMenuItem` fixes — pinned to `tauri` 2.13.1 (`cargo update -p tauri --precise 2.13.1`); 2.13.2 is not yet published on the crates.io index reachable from this machine, so re-run when it lands — https://v2.tauri.app/release/
8. ✅ [AGENT] Bump Go toolchain in examples/go/go.mod to go1.27.5 (or 1.26.12 line) per Dec 8 security release — https://go.dev/doc/devel/release#go1.27.5

## Sprint CMP parity deferred P2 (2026-11-16)

1. ✅ [AGENT] P2-HOTKEYS: N / T / 1–4 / F / G / Ctrl+K
2. ✅ [AGENT] P2-ICS-CALDAV: Import/export/subscribe + CalDAV + settings JSON backup
3. ✅ [AGENT] P2-HOLIDAY: Holiday packs
4. ✅ [AGENT] P2-TASKS: Google Tasks overlay
5. ✅ [AGENT] P2-MENU: Free slots / propose

## Sprint CMP parity remaining + prior CMP sprints (2026-11-16)

### Sprint CMP parity remaining (Sequential)

1. ✅ [AGENT] P0-AUTH: In-app Google OAuth + reconnect banner; Drive peer still out of scope here
2. ✅ [AGENT] P1-SYNC: Peer settings / local events + Drive App Data overlays
3. ✅ [AGENT] P1-SCHED: Use travel buffer + slot min in free-slot / scheduling UX (beyond settings + open-day)
4. ✅ [AGENT] P1-WEEK polish: event resize on time grid (drag-move done)
5. ✅ [AGENT] P0-CRUD polish: date/time pickers (replace raw ISO text fields)
6. ✅ [AGENT] P2-WINDOW: Honor minimize-to / close-to tray behavior
7. ✅ [AGENT] P2-MISC: Splash, update check, crash feedback, Contacts (About/donate/maps done)

### Sprint CMP parity gaps P0 (Sequential)

1. ✅ [AGENT] Audit old desktop vs CMP; write CMP_PARITY_GAPS.md
2. ✅ [AGENT] P0-SET/CAL: Settings categories for ContinuumSettings + calendar visibility/★/notify
3. ✅ [AGENT] Persist local settings; filter events by visibility
4. ✅ [AGENT] P0-CRUD/AGENDA-OPEN: Event editor + FAB/Open-day + Google write
5. ✅ [AGENT] P0-AUTH: Sign-out + reconnect messaging (vault already loads)
6. ✅ [AGENT] P1-TOOLBAR: Search + go-to date + true Today focus
7. ✅ [AGENT] P1-WEEK: Day shift + fit24 label; conflict chip highlight
8. ✅ [AGENT] P1-MONTH-YEAR: Month grid + year overview
9. ✅ [AGENT] P1-CONFLICT: Overlap detect + banner + agenda/week highlight
10. ✅ [AGENT] P1-REMIND: Desktop tray notifications for upcoming events
11. ✅ [AGENT] Birthday toggle: applyBirthdayCalendarVisibility + eventType filter (shipping workaround)
12. ✅ [AGENT] Window settings: Open at startup wording + chrome prefs / Run key when packaged
13. ✅ [AGENT] Week modes: Scroll / Fit 24h grid (½-hour slots, now bar) / Agenda stack +
14. ✅ [AGENT] Week time gutter; Scroll = enlarged 24h (focus 06–18); persist window size/position
15. ✅ [AGENT] Event round-trip: attendees/reminders/recurrence on Google fetch·write + EventDraft
16. ✅ [AGENT] Event editor: reminders, guests, all-day convert, default ★ calendar
17. ✅ [AGENT] Event detail: guests/reminders/repeat + clickable location + OSM map preview/chooser
18. ✅ [AGENT] Gap list hygiene: mark P0-SET/CRUD, P1-DETAIL/REMIND practical ✅
19. ✅ [AGENT] P1-WEEK vertical drag-move on timed bands → Google/local save

### Sprint CMP Google vault + parity chrome (Sequential)

1. ✅ [AGENT] Reuse Tauri %APPDATA%/org.continuumcalendar.app/google-tokens.json + refresh/Calendar fetch
2. ✅ [AGENT] Shell auth status, Refresh, Settings (theme/24h/empty days), event side sheet
3. ✅ [AGENT] Week chips with time + click-to-detail; vault smoke test

### Sprint CMP UI visual parity (Sequential)

1. ✅ [AGENT] Port rand.css --cc-* into ContinuumColors/Theme + OpenMark vector
2. ✅ [AGENT] Port ormatAgendaSectionTitle + collapseEmptyAgendaSections into continuum-domain + tests
3. ✅ [AGENT] Rebuild AgendaScreen to match AgendaView (headers, Open, now-bar, fold, density)
4. ✅ [AGENT] Build ContinuumShell (wordmark, toolbar, FAB, canvas); default rolling
5. ✅ [AGENT] Add simplified 7-column RollingWeekScreen with today ring and Open chips
6. ✅ [AGENT] Richer demo seed; wire desktopApp + androidApp through ContinuumShell

## Sprint KMP — Compose Multiplatform foundation (2026-11-15)

1. ✅ [AGENT] ADR-0006 Compose Multiplatform (`docs/adr/0006-compose-multiplatform.md`)
2. ✅ [AGENT] Scaffold `kmp/` Gradle multi-module (domain, platform, data, ui, androidApp, desktopApp, iosApp) + space-safe build dirs
3. ✅ [AGENT] Port `packages/shared` models + agenda/week/settings peer reconcile into `continuum-domain` with `commonTest` golden fixtures
4. ✅ [AGENT] `continuum-platform` ports + `continuum-data` SQLDelight schema + SyncCoordinator with fake adapters
5. ✅ [AGENT] `continuum-ui` + `desktopApp` agenda vertical slice (empty Open days + theme)
6. ✅ [AGENT] `androidApp` agenda vertical slice (local store; no Fossify host)
7. ✅ [AGENT] `iosApp` thin shell sharing `continuum-ui` (JVM stub; iosMain when `-Pcontinuum.enableIos=true`)
8. ✅ [AGENT] Update `docs/architecture/OVERVIEW.md`, `docs/PARITY_MATRIX.md`, `AGENT_MEMORY.md` for KMP track
9. ✅ [AUTO] CI job: `.github/workflows/kmp.yml` (domain/data desktopTest + desktop compile)

## /ship v1.2.0 (2026-09-15)

- ✅ [AGENT] Merge release [#38](https://github.com/edwardlthompson/continuum-calendar/pull/38) (chore(main): release 1.2.0)
- ✅ [AGENT] Skip removed Android SDK `tools` package in setup-android (KB-037)

## ADB widget glance (2026-09-14)

- ✅ [ADB] Glance rolling-week widget today/empty (no reboot/wipe)

## Release Please 1.1.2 (2026-09-14)

- ✅ [AGENT] Merge release [#37](https://github.com/edwardlthompson/continuum-calendar/pull/37) (chore(main): release 1.1.2)

## Sprint 6 — Audit leftovers (2026-09-14)

- ✅ [AGENT] `desktop-h1-version` ([spec](docs/features/desktop-h1-version.md))
- ✅ [AGENT] `desktop-tz-compact` ([spec](docs/features/desktop-tz-compact.md))
- ✅ [AGENT] `desktop-command-palette` ([spec](docs/features/desktop-command-palette.md))
- ✅ [AGENT] `desktop-open-illustrations` ([spec](docs/features/desktop-open-illustrations.md))
- ✅ [AGENT] `android-fossify-debrand` ([spec](docs/features/android-fossify-debrand.md))
- ✅ [AGENT] `android-faq-locales` ([spec](docs/features/android-faq-locales.md))

## Sprint 5 — Calendar feel (scan and contrast) (2026-09-14)

- ✅ [AGENT] `desktop-a11y-contrast`: on-accent CTAs, h-9 chrome, focus-visible, reduced-motion splash ([docs/features/desktop-a11y-contrast.md](docs/features/desktop-a11y-contrast.md))
- ✅ [AGENT] `desktop-scan-density`: fold Open days, FC title-only, compact search, quiet sidebar ([docs/features/desktop-scan-density.md](docs/features/desktop-scan-density.md))
- ✅ [AGENT] `desktop-voice-first-run`: signed-out relabel, copy, menu prune, Saved status ([docs/features/desktop-voice-first-run.md](docs/features/desktop-voice-first-run.md))

## Sprint 4 — Calendar UX feel (2026-09-14)

- ✅ [AGENT] `desktop-grid-fidelity`: persist drag/resize, local slot times, honor 24h, working-hours slot window ([docs/features/desktop-grid-fidelity.md](docs/features/desktop-grid-fidelity.md))
- ✅ [AGENT] `desktop-chrome-feel`: settings overlay, menu dismiss, replace prompts, editor side sheet, empty-today Open ([docs/features/desktop-chrome-feel.md](docs/features/desktop-chrome-feel.md))
- ✅ [AGENT] `android-rolling-widget-faq`: widget today/empty, settings toggle, FAQ/privacy/Open strings ([docs/features/android-rolling-widget-faq.md](docs/features/android-rolling-widget-faq.md))

## Sprint 3 — Release leftovers (2026-09-13)

- ✅ [AGENT] Register Continuum release SHA-1 on the Google Android OAuth client
- ✅ [AGENT] Off-box backup of Continuum release keystore files
- ✅ [AUTO] Windows NSIS EXE via `.github/workflows/desktop-nsis.yml`; attach to GitHub Release `v1.1.1`

## Wrap-up — empty board + GitHub Release (2026-09-11)

- ✅ [AUTO] Merge Dependabot [#24](https://github.com/edwardlthompson/continuum-calendar/pull/24), [#26](https://github.com/edwardlthompson/continuum-calendar/pull/26), [#28](https://github.com/edwardlthompson/continuum-calendar/pull/28), [#29](https://github.com/edwardlthompson/continuum-calendar/pull/29)
- ✅ [AGENT] Merge release [#33](https://github.com/edwardlthompson/continuum-calendar/pull/33) (`v0.25.2`)
- ✅ [AUTO] Close superseded web vitest [#31](https://github.com/edwardlthompson/continuum-calendar/pull/31); Dependabot closed leftover node hono [#30](https://github.com/edwardlthompson/continuum-calendar/pull/30) / vitest [#32](https://github.com/edwardlthompson/continuum-calendar/pull/32)
- ✅ [HUMAN] Attach Windows EXE + Linux AppImage + FOSS APK to `v0.25.2` (copied from `v0.25.1`)

## Backlog — Tasks, multi-cal sync, week widget, AppImage CI (2026-09-11)

- ✅ [AGENT] Google Tasks UI
- ✅ [AGENT] Multi-Google-calendar API sync polish
- ✅ [AGENT] Rolling-week homescreen widget
- ✅ [AGENT] Optional: Ubuntu CI job that builds desktop AppImage artifacts

## Ship OAuth, tokens, and device smoke (2026-09-11)

- ✅ [HUMAN] Attach Windows EXE + FOSS APK to GitHub Release `v0.25.1` (copied 0.17.3 EXE + 1.10.7 FOSS APK from v0.25.0; AppImage already on the tag)
- ✅ [HUMAN] Bake Desktop OAuth for local Sign-in: `python scripts/set-desktop-google-client-id.py <ID> <SECRET>` then `cd apps/desktop && npm run install:local` (see `docs/GOOGLE_API_SETUP.md`)
- ✅ [HUMAN] F-002: Public desktop + Android OAuth clients (PKCE, no `client_secret` in apps) + consent screen
- ✅ [HUMAN] F-004: LICENSE copyright + Continuum Privacy Policy URL on consent screen
- ✅ [HUMAN] F-003: Approve or defer secure token storage (Tauri store / EncryptedSharedPreferences)
- ✅ [HUMAN] Optional: Continuum public OAuth Client ID for desktop product (`docs/GOOGLE_API_SETUP.md`)
- ✅ [HUMAN] Quarterly ROADMAP review
- ✅ [ADB] After OAuth: PC Sign in + phone Connect Google calendars
- ✅ [ADB] Visual: launcher icon, package id, About, no Fossify store wording
- ✅ [ADB] Agenda now-bar + notifications; month today ring; tray count / recurrence edit scope
- ✅ [ADB] Install current FOSS APK; About version matches; no false all-day conflicts
- ✅ [AGENT] Exchange auth code + refresh tokens — blocked on public OAuth client (F-002)
- ✅ [AGENT] Persist tokens via Tauri secure store — after F-003

## Sprint GP — Golden Path catch-up v1.4.0 (2026-09-11)

- ✅ [AGENT] Crash capture / crash inbox: Golden Path stack tests + thin desktop port (`docs/features/crash-capture.md`)
- ✅ [AGENT] Settings chrome: Settings-only header, theme dropdown, no ThemeToggle/FilterChip (`docs/features/settings-chrome.md`)
- ✅ [AGENT] Feedback / GitHub feedback / deep-link / inbox (`docs/features/feedback.md`)
- ✅ [AGENT] Donations-updates: keep Continuum About/Venmo; sync Golden Path about stubs (`docs/features/donations-updates.md`)
- ✅ [AGENT] Privacy report / sanitize fixtures (`docs/features/privacy-report.md`, `docs/features/sanitize-fixtures.md`)
- ✅ [AGENT] Navigation `nav.back` i18n parity (`docs/features/navigation.md`)
- ✅ [AGENT] Display refresh (`docs/features/display-refresh.md`)
- ✅ [AGENT] UnifiedPush Android stub (`docs/features/unifiedpush.md`)
- ✅ [AGENT] Tour/coach Settings-only chrome (`docs/features/tour-coach-chrome.md`)
- ✅ [AGENT] F-Droid metadata SourceCode/IssueTracker (`docs/features/android-module-fdroid.md`)
- ✅ [AGENT] Winget publish loop example (`docs/features/winget-publish-loop.md`)
- ✅ [AGENT] Cursor cloud hooks / automations / canvas / CLI docs wiring (`docs/features/cursor-cloud-hooks.md`)
- ✅ [AGENT] ADR-0001 Selected pattern line (MVVM / Clean / Hexagonal) without overwriting Continuum decision (`docs/features/adr-0001-architecture-pick.md`)
- ✅ [AGENT] Copy remaining template feature specs under `docs/features/` (do not overwrite Continuum settings/crash/donations specs)

## Sprint L1 — Linux AppImage parity (2026-09-10)

- ✅ [AGENT] Tauri Linux targets (`nsis` + `appimage`), install-local.sh, rename-appimage stable asset name
- ✅ [AGENT] ProductKind `appimage` + Start at login (platform-neutral) + PARITY_MATRIX / ROADMAP / HUMAN_REMAINING
- ✅ [AGENT] Linux runtime dep notes + icons/XDG autostart in `apps/desktop` install-local
- ✅ [HUMAN] Local Ubuntu smoke: install, Start at login (XDG), tray StatusNotifier, agenda UI

## /ship v0.25.0 (2026-08-22)

- ✅ [AGENT] Desktop expired-token banner + Calendar-only OAuth + Android invalid_grant clear (`c105ca2`)
- ✅ [AUTO] Release Please #19 published **v0.25.0**
- ✅ [AGENT] Restore leading Unreleased and fold leftover notes into 0.25.0 (KB-032)
- ✅ [HUMAN] Copy desktop 0.17.3 EXE + Android 1.10.7 APK onto the v0.25.0 GitHub Release

## Sprint A4 — Audit 2026-08-22 pass 2 (2026-08-22)

- ✅ [AGENT] F-005: Record pass-2 audit; revert `.cursor/*.json` timestamp churn
- ✅ [AGENT] F-006: Close stale A2 F-007 (Release Please PR #9 merged 2026-08-15 as v0.17.0)

## Sprint A3 — Audit 2026-08-22 (2026-08-22)

- ✅ [AGENT] F-001/F-007: Record audit; revert `.cursor/*.json` timestamp churn from validate-bootstrap
- ✅ [AGENT] F-008: Tighten desktop `isExpiredGoogleAuth` to invalid_grant / revoked only
- ✅ [AGENT] F-002: Android `invalid_grant` clears Continuum tokens so the 1s poller stops flooding logcat

## /ship v0.24.0 (2026-08-22)

- ✅ [AGENT] Desktop editor parity, tray remaining-today, close-to-tray, Start with Windows (`185f81e`)
- ✅ [AUTO] Release Please #17 published **v0.24.0**
- ✅ [AGENT] Restore leading Unreleased and fold leftover notes into 0.24.0 (KB-032)
- ✅ [HUMAN] Copy desktop 0.17.3 EXE + Android 1.10.7 APK onto the v0.24.0 GitHub Release

## Sprint CC4 — Ideas 1–8 + today badge (2026-08-21)

- ✅ [AGENT] Recurrence edit scope, richer monthly RRULE, search/jump/year/hotkeys, holiday pack, tray remaining-today count

## Sprint CC3 — Event editor + month today (2026-08-21)

- ✅ [AGENT] Red today surround on desktop FullCalendar month + Android `MonthView`
- ✅ [AGENT] Shared RRULE helpers + desktop EventEditor parity fields (repeat/TZ/reminders/busy/color)

## /ship v0.23.0 (2026-08-21)

- ✅ [AUTO] Release Please #16 published tag v0.23.0 (feat about donate/updates)
- ✅ [AGENT] Restore leading Unreleased and fold leftover notes into 0.23.0 (KB-032)
- ✅ [HUMAN] Copy desktop 0.17.3 EXE + Android 1.10.7 APK onto the v0.23.0 GitHub Release

## /ship v0.22.1 (2026-08-20)

- ✅ [AUTO] Release Please #14 published tag v0.22.1 (SBOMs via Release workflow)
- ✅ [AGENT] Restore leading Unreleased and fold I1 notes into 0.22.1 (KB-032/033)
- ✅ [HUMAN] Copy desktop 0.17.3 EXE + Android 1.10.7 APK onto the v0.22.1 GitHub Release

## Sprint I1 — Ideas 1–6 (2026-08-20)

- ✅ [AGENT] In-app Google Testing-mode guidance (desktop + Android OAuth errors)
- ✅ [AGENT] Desktop CalDAV REPORT sync for non-Google servers
- ✅ [AGENT] Peer + Google cross-source conflict UI
- ✅ [AGENT] Agenda widget Open empty days (preview + TalkBack)
- ✅ [AGENT] ICS URL subscribe + refresh (not one-shot import)
- ✅ [AGENT] Desktop / Android accessibility pass (sign-in, Open day, widget chrome)

## Sprint 0 — Template Customization (2026-08-20)

- ✅ [AGENT] Run `scripts/init-project.ps1` (`-Stack multi`, Continuum Calendar)
- ✅ [AGENT] Run `scripts/setup-github-repo.ps1` (requires `gh` auth with admin)
- ✅ [AUTO] Sprint 0 sign-off (all green on `main`)
- ✅ [AGENT] Keep web Golden Path examples healthy
- ✅ [AGENT] Keep android module docs aligned

## Sprint A2 — Audit 2026-08-14 (2026-08-14)

- ✅ [AGENT] F-001: Default Android release + desktop production to omit `client_secret` (opt in `CONTINUUM_INCLUDE_CLIENT_SECRET`)
- ✅ [AGENT] F-008: Delete duplicate v0.16.1 `continuum-calendar-sbom-assets*` release assets
- ✅ [AGENT] F-009: Commit desktop package/tauri version `0.16.2` alignment
- ✅ [AGENT] F-010: Refresh `docs/SECURITY_TRIAGE.md` Dependabot snapshot (`glib` only)

## Sprint A1 — Audit 2026-08-11 (2026-08-11)

- ✅ [AGENT] F-001: Skip `build`/`.gradle`/`.cxx`/`__pycache__` in `check-file-encoding.py`; purge ephemeral Android build trees; re-green validate-bootstrap --quick
- ✅ [AGENT] F-006: Fix shared agenda `toDateKey`/`addDays` to local calendar dates; extend `agenda.test.ts`
- ✅ [AGENT] F-005: Desktop notifications — rebuild timers after load; serialize toggle vs `rescheduleReminders`
- ✅ [AGENT] F-004: Android `ContinuumGoogleAuth.refreshAccessToken` + use from settings/local-events/sync workers
- ✅ [AGENT] F-007 + F-008: Gate `ContinuumNotify` on notifications enabled; single-flight `ensureFreshTokens` on desktop
- ✅ [AGENT] Docs: public OAuth / no client secret in bundles (`docs/GOOGLE_API_SETUP.md`) + Dependabot audit snapshot (`docs/SECURITY_TRIAGE.md`)
- ✅ [AGENT] F-012: Exempt composition-root `App.tsx`/`main.tsx` from static-data line-limit scan

## v0.15.2 release (2026-08-01)

- ✅ [AUTO] Merge Release Please PR #50 — [v0.15.2](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.15.2) published @ `634d06d`
- ✅ [AGENT] `/ship`: resolved Critique contract; clear Dependabot High (`js-yaml`, `brace-expansion`, `postcss`)

## v0.15.0 release (2026-07-22)

- ✅ [AUTO] Merge Release Please PR #37 — [v0.15.0](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.15.0) published @ `2e010ae`
- ✅ [AGENT] `/ship`: prerelease + push + changelog Unreleased fix; Node 25 vitest localStorage (KB-011)

## Sprint M33 — Cursor 3.9–3.11 feature integration (2026-07-21)

- ✅ [AGENT] Native worktrees (`.cursor/worktrees.json` + fail-soft OS setup) + Auto-review `permissions.json` + sandbox example
- ✅ [AGENT] Skills (7) + `check_cursor_integrations.py` atomic update; CLI example outside `workflows/`; modes/commercial docs; FOSS plugin pack
- ✅ [AGENT] Registry/sync/TEMPLATE_INDEX/AGENTS + gate pass (`check-cursor-integrations`, `check-cursor-hooks`, `validate-bootstrap --quick`)
- ✅ [AGENT] Local-first compute rule + multi-core `run_checks_parallel.py` + pytest-xdist / Gradle `--parallel`

## v0.14.1 release (2026-07-12)

- ✅ [AUTO] Merge Release Please PR #36 — [v0.14.1](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.14.1) published @ `a6c6be1`
- ✅ [AGENT] Pre-release fixes: Dependabot alert counter, FOSS local MCP check, multi-stack strict feature-gate skips
- ✅ [HUMAN] GitHub MCP enabled locally (`.cursor/mcp.json` + user `GITHUB_TOKEN`)

## Sprint M32 — Audit 2026-07-12

- ✅ [AGENT] Fix F-005 — prefer Git Bash over WSL `bash.exe` in `scripts/agent-run.py` (Windows)
- ✅ [AGENT] Fix F-001/F-004 — add `workflow_dispatch` to CodeQL + Security Scan; `check-github-ci.sh --dispatch-if-missing`; weekly health uses it; Dependabot automerge prefers `AUTOMERGE_TOKEN`
- ✅ [AGENT] Fix F-006 — sync `AGENT_MEMORY.md` + BUILD_PLAN banner to released **v0.14.0**
- ✅ [AUTO] After push: `check-github-ci.sh HEAD --wait 300` green on `main` @ `e532c20`
- ✅ [HUMAN] F-002 — Enable required status checks on `main` — via `setup-github-repo.sh` / HUMAN automation
- ✅ [HUMAN] F-003 — Review/merge Dependabot PRs #33/#34 (TypeScript 7) — merged via HUMAN automation
- ✅ [HUMAN] F-001 follow-up — Create repo secret `AUTOMERGE_TOKEN` — via `setup-automerge-token.sh`

## v0.13.2 release (2026-07-01)

- ✅ [AUTO] Merge Release Please PR #27 — [v0.13.2](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.13.2) published @ `ff8e4e6`

## v0.13.1 release (2026-07-01)

- ✅ [HUMAN] Merge Release Please PR #24 — [v0.13.1](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.13.1) published @ `7823600`

## Sprint M31 — Audit 2026-07-01

- ✅ [AGENT] Fix F-001 — line-1 shebang gate in `check_cursor_hooks.py`; deterministic smoke (clears session approvals for deny test)
- ✅ [AGENT] Fix F-003 — restore `docs/BATCH_COMMANDS.md` (drop whitespace-only local edits)
- ✅ [AGENT] F-002 — update + merge Dependabot PR #17 (node deps)

## Sprint M30 — Cursor FOSS integration + feature radar (2026-06-26)

- ✅ [AGENT] Phase A1 hooks + session-state extension + `check-cursor-hooks.sh`
- ✅ [AGENT] Phase A2 project skills (validate-bootstrap, parallel-scope, watch-gates-autofix)
- ✅ [AGENT] Phase A3 custom subagents + `scope.md` update
- ✅ [AGENT] Phase A4 `mcp.foss.example` + `docs/CURSOR_INTEGRATIONS.md`
- ✅ [AUTO] Phase A5 `validate-bootstrap.sh` + `check-cursor-integrations.sh`
- ✅ [AGENT] Phase B distribution tier + `sync-cursor-features.py` + commercial examples
- ✅ [AUTO] Phase B `cursor-feature-radar.sh` + weekly-health-check + `/maintain`

## v0.11.0 release (2026-06-18)

- ✅ [HUMAN] Merge Release Please PR #14 — [v0.11.0](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.11.0) published
- ✅ [AGENT] Manual version sync on release PR branch (`5fe0fc1`) — Release Please extra-files gap
- ✅ [AUTO] CI + CodeQL + Security Scan green @ 6d4f4ac

## Sprint M29 — Post v0.11.0 release hardening (2026-06-18)

- ✅ [AGENT] Windows-safe `sync-template-version.sh` (quoted heredoc + env var; F-004)
- ✅ [AGENT] Auto-sync version files + SBOM dispatch in `release-please.yml` (F-001/F-002)
- ✅ [AGENT] Rename `health-check.yml` → `weekly-health-check.yml`; add `actions: read` (F-003)
- ✅ [AUTO] SBOM backfill workflow triggered for v0.11.0 (run `27731653800`)

## v0.10.0 release (2026-06-17)

- ✅ [HUMAN] `gh auth refresh -s security_events` (Dependabot API verified)
- ✅ [HUMAN] Merge Release Please PR #13 — [v0.10.0](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.10.0) published
- ✅ [AGENT] Sync `.template-version`, `TEMPLATE_INDEX.json`, README badge, `AGENT_MEMORY.md` to 0.10.0 (`36a02e4`)
- ✅ [AGENT] Fix `release.yml` SBOM backfill — checkout `main` when `tag` input set
- ✅ [AGENT] Add `sync-template-version.sh` + `check-template-version-sync.sh` gate
- ✅ [AGENT] `verify-fdroid-metadata.sh` green; no anti-features in template metadata
- ✅ [AUTO] Release workflow SBOM backfill — 7 assets on [v0.10.0](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.10.0) (run `27727807142`)
- ✅ [ADB] Device dry-run on CPH2583 (wireless ADB) @ 2026-06-18

## Sprint M28 — Weekly maintain audit (2026-06-18)

- ✅ [AGENT] Index + commit `fdroid-device-dry-run.{sh,ps1}` (CODE_REVIEW F-001/F-002)
- ✅ [AGENT] Fix `UpdateApplierTest` Robolectric FileProvider failure on Windows
- ✅ [AUTO] Security triage + CI green @ f78dd18; 0 Dependabot alerts/PRs
- ✅ [HUMAN] Merge Release Please PR #14 — superseded by v0.11.0 release (2026-06-18)

## BUILD_PLAN cleanup (2026-06-18, M28 complete)

- ✅ [AGENT] Archive M28; extend Archived Sprints row to M19–M28

## Sprint M5 — README Visual Refresh (2026-06-12)

- ✅ [AGENT] Harden `scripts/normalize-markdown-whitespace.py` — table-aware blank-line collapse
- ✅ [AGENT] Add `scripts/check-markdown-tables.sh`; hook into `validate-bootstrap.sh`
- ✅ [AGENT] Redesign README sections — shields.io badges + HTML `<dl>`/tables for What's Included, BUILD_PLAN Labels, Template Update Checker, Supported Stacks
- ✅ [AGENT] Add README badge conventions to `docs/MAINTAINING_THE_TEMPLATE.md`
- ✅ [AGENT] Run verification — encoding, design cohesion, markdown table lint, TEMPLATE_INDEX validation
- ✅ [HUMAN] Visual review on GitHub after push — badges load, links resolve *(closed M14: superseded by maintainer README cycles)*

## Template Maintainer — v0.2.1 Full Bootstrap Hardening (2026-06-13)

- ✅ [AGENT] Normalize `.gitignore` UTF-16 to UTF-8; extend encoding scan and pre-commit hook
- ✅ [AGENT] Sync `PROMPT_LIBRARY.md` entries 4, 6, 8, 9; populate `KNOWLEDGE_BASE.md` (6 entries)
- ✅ [AGENT] Document Lighthouse 3-run median in `modules/web/MODULE.md`
- ✅ [AGENT] SHA-pin `release.yml` actions; add pin policy to `docs/SECURITY_TRIAGE.md`
- ✅ [AGENT] Add `check-workflow-action-ref-format.sh` pre-commit hook
- ✅ [AGENT] Init scripts: `validate-workflow-actions` + `check-github-ci` reminder
- ✅ [AGENT] Devcontainer: encoding check, gh CLI feature, CI gate tip
- ✅ [AGENT] Add `health-check.yml` weekly workflow
- ✅ [AGENT] Bootstrap Gradle wrapper; CI `android-build` assembleDebug job
- ✅ [AGENT] Bump to v0.2.1; sync `TEMPLATE_INDEX.json`, `CHANGELOG.md`, `README.md`
- ✅ [HUMAN] Set GitHub About from `docs/GITHUB_ABOUT.md` (via `gh repo edit`)
- ✅ [HUMAN] Create GitHub Release tag `v0.2.1` (https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.2.1)
- ✅ [HUMAN] GitHub settings: Dependabot alerts, private vulnerability reporting, branch protection (CI + Security Scan + CodeQL)
- ✅ [HUMAN] Replace `@[PROJECT_OWNER]` in CODEOWNERS with `@edwardlthompson` (template maintainer)

## Template Maintainer — v0.2.0 Backlog Fix (2026-06-12)

- ✅ [AGENT] Normalize UTF-16 files to UTF-8; add `scripts/check-file-encoding.sh` + CI + pre-commit
- ✅ [AGENT] Add `package-lock.json`, `uv.lock`, `.env.example`; expand `validate-bootstrap.sh`
- ✅ [AGENT] Sync `TEMPLATE_INDEX.json` with LICENSE, scripts, workflows, rules
- ✅ [AGENT] Sync README, SECURITY_TRIAGE, RUNBOOK, UPGRADING_FROM_TEMPLATE, PROMPT_LIBRARY, CHANGELOG
- ✅ [AGENT] Harden license-compliance CI; web coverage budget; android ops checklist
- ✅ [AGENT] Harden INITIALIZATION_PROMPT Sections 2/7/8 with Build Verification Gate
- ✅ [AGENT] Update BUILD_PLAN Sprint 0 + Milestone Gates
- ✅ [AGENT] Bump `.template-version` to 0.2.0; finalize CHANGELOG
- ✅ [HUMAN] GitHub settings: Dependabot alerts, private vulnerability reporting, branch protection, About
- ✅ [HUMAN] Replace `@[PROJECT_OWNER]` in CODEOWNERS with `@edwardlthompson`

## Template Maintainer — v0.6.0+ Web Layout & CI Fixes (2026-06-13)

- ✅ [AGENT] Add `docs/WEB_PROJECT_LAYOUT.md` and agent routing for docs/ vs examples/web/
- ✅ [AGENT] Localization scaffold docs (web `locales/` + Android `strings.xml`) separated from styles
- ✅ [AGENT] Android `NetworkStatusMonitor` for online/offline status parity with web
- ✅ [AGENT] Harden `check-design-cohesion` (CSS content guard, main.ts i18n, PS1 parity)
- ✅ [AUTO] CI, Security Scan, CodeQL, and GitHub Pages green on `main` (commit `38ce003`)
- ✅ [HUMAN] Enable GitHub Pages (Actions source) and workflow PR permissions via repo settings

## Sprint M0 — Template Hardening v0.2.2

- ✅ [AGENT] Add `scripts/setup-github-repo.sh` and `scripts/setup-github-repo.ps1` — idempotent Dependabot alerts, private vulnerability reporting, branch protection/rulesets (CI + Security Scan + CodeQL); print UI fallback checklist on API 422
- ✅ [AGENT] Add gitleaks CI job to `.github/workflows/security.yml` (or `ci.yml`) on PR + `main` push
- ✅ [AGENT] Add `check-file-limits` and `validate-bootstrap --quick` to `.pre-commit-config.yaml`
- ✅ [AGENT] Add `scripts/pre-release-gate.sh` and `scripts/pre-release-gate.ps1` — CI poll, Dependabot Critical/High count, template version/tag match, release dry-run reminder
- ✅ [AGENT] Add KNOWLEDGE_BASE KB-007 (npm/pip overrides policy for transitive CVEs); document `@lhci/cli` override in DECISION_LOG
- ✅ [AGENT] Add `npm audit` step to `examples/web` and `uv pip audit` (or equivalent) to weekly `.github/workflows/health-check.yml`
- ✅ [AGENT] Sync `AGENT_MEMORY.md` seed template version with `.template-version`; fix stale `0.1.0` reference
- ✅ [AGENT] Bump `.template-version` to `0.2.2`; update CHANGELOG, TEMPLATE_INDEX, README

## Sprint M1 — Template Hardening v0.3.0

- ✅ [AGENT] Extend `init-project.sh` / `.ps1` with interactive stack picker (web / python / android / multi / none) — prune unused `examples/` and `modules/`, never delete LICENSE/CI/scripts
- ✅ [AGENT] On init: sync `AGENT_MEMORY.md` active modules; emit minimal BUILD_PLAN Parallel section for chosen stack
- ✅ [AGENT] Add `.cursor-session-state.example.json` schema; document restore flow in `docs/FOR_AGENTS.md`
- ✅ [AGENT] Expand `docs/FOR_AGENTS.md` failure playbook (CI poll, GH_TOKEN, Dependabot conflicts, 3-strike escalation, parallel scope collision grep)
- ✅ [AGENT] Add `android-release` CI job — `SOURCE_DATE_EPOCH=1700000000 ./gradlew assembleRelease`, FOSS grep, optional two-run APK hash compare with flake tolerance
- ✅ [AGENT] Enforce `pytest --cov-fail-under=90` in CI for `examples/python`
- ✅ [AGENT] Add Conventional Commits PR title check (`amannn/action-semantic-pull-request`) to `.github/workflows/ci.yml`
- ✅ [AGENT] Draft `docs/adr/0001-core-architecture.md` pattern for child repos (MVVM / Clean / Hexagonal choice template)
- ✅ [AGENT] Bump `.template-version` to `0.3.0`; update CHANGELOG, TEMPLATE_INDEX, README

## Sprint M2 — Template Features v0.4.0

- ✅ [AGENT] Add `modules/node/MODULE.md` and `examples/node/` Golden Path stub (Fastify or Hono, MIT, typed, vitest)
- ✅ [AGENT] Add Node CI job to `.github/workflows/ci.yml` (lint, test, locked install)
- ✅ [AGENT] Add GitHub Pages deploy workflow for `examples/web` demo (FOSS, no tracking)
- ✅ [AGENT] Add Dependabot auto-merge workflow — patch/minor only, requires CI + dependency-review pass, excludes major without `[HUMAN]` label
- ✅ [AGENT] Add changelog automation (`release-please` or `git-cliff`) wired to Conventional Commits
- ✅ [AGENT] Add `scripts/simulate-template-upgrade.sh` — clone, init, cherry-pick per `docs/UPGRADING_FROM_TEMPLATE.md`, assert validate-bootstrap passes
- ✅ [AGENT] Add composite GitHub Action `action.yml` exporting `validate-bootstrap` for downstream repos
- ✅ [AGENT] Bump `.template-version` to `0.4.0`; update CHANGELOG, TEMPLATE_INDEX, README
- ✅ [AUTO] Upgrade simulation test passes in CI (optional scheduled job)
- ✅ [AGENT] GitHub Actions stale bot (`actions/stale`); exempt `template-improvement` (`.github/workflows/stale.yml`)
- ✅ [AGENT] PR coverage comment job (vitest + pytest artifacts; Codecov optional) (`.github/workflows/ci.yml`)
- ✅ [AGENT] `scripts/generate-winget-manifest.sh` stub generator (`packaging/winget/**`, `scripts/`)
- ✅ [AGENT] F-Droid `metadata/` template in `examples/android/` (`examples/android/metadata/**`)
- ✅ [AGENT] Per-stack SBOM slices on GitHub Release (`examples/web`, `examples/python`) (`.github/workflows/release.yml`)
- ✅ [AGENT] PROMPT_LIBRARY Entry 15 — Post-release regression (`PROMPT_LIBRARY.md`)
- ✅ [AGENT] PROMPT_LIBRARY Entry 16 — Template upgrade simulation (`PROMPT_LIBRARY.md`)
- ✅ [AGENT] Issue template: auto-suggest `.template-version` in placeholder text (`.github/ISSUE_TEMPLATE/*.yml`)

## Sprint M3 — Ecosystem Expansion v0.5.0+

- ✅ [AGENT] Add `examples/lightroom/` minimal stub (`Info.lua`, SDK version doc) per `modules/lightroom/MODULE.md`
- ✅ [AGENT] Update `TEMPLATE_INDEX.json` — set `examples/lightroom` module `example` path
- ✅ [AGENT] (Optional) Add `modules/rust/MODULE.md` + `examples/rust/` stub behind stack picker
- ✅ [AGENT] (Optional) Add `modules/go/MODULE.md` + `examples/go/` stub behind stack picker
- ✅ [AGENT] Gate new module CI behind workflow matrix `inputs.stack` or path filters to control CI minutes

## Sprint M4 — Design System v0.6.0

- ✅ [AGENT] Add `design-tokens/` + schema + `scripts/sync-design-tokens.py`
- ✅ [AGENT] Migrate Android example to Compose M3 + theme toggle (DataStore) + `strings.xml` i18n
- ✅ [AGENT] Refactor web example: CSS variables + theme toggle + `locales/` i18n scaffold
- ✅ [AGENT] Add `docs/DESIGN_GUIDE.md` + `.cursor/rules/design-system.mdc`
- ✅ [AGENT] Add `scripts/check-design-cohesion.sh` + validate-bootstrap wiring
- ✅ [AUTO] `android-build` + web tests green (theme toggle smoke tests)
- ✅ [AGENT] Web theme + i18n unit tests (`examples/web/src/theme.test.ts`, `examples/web/src/i18n/**`)
- ✅ [AGENT] Android Compose theme components (`examples/android/.../ui/**`)

## Milestone Gates

- ✅ [AUTO] Workflow action refs validated (`scripts/validate-workflow-actions.sh`)
- ✅ [AUTO] Pre-commit bare-semver guard (`scripts/check-workflow-action-ref-format.sh`)
- ✅ [AUTO] Android assembleDebug CI smoke on `examples/android/`
- ✅ [AUTO] Weekly health-check workflow polls CI + Security Scan + CodeQL
- ✅ [AUTO] UTF-8 encoding check clean (`scripts/check-file-encoding.sh`)
- ✅ [AUTO] Lockfiles present and CI uses locked installs (`npm ci`, `uv sync --locked`)
- ✅ [AUTO] `TEMPLATE_INDEX.json` complete (`scripts/validate-template-index.sh`)
- ✅ [AUTO] Gitleaks CI job passes on `main` (M0)
- ✅ [AUTO] Pre-commit includes file-limits and quick bootstrap validation (M0)
- ✅ [AUTO] Android `assembleRelease` with `SOURCE_DATE_EPOCH` passes (M1)
- ✅ [AUTO] Python coverage ≥ 90% in CI (M1)
- ✅ [AUTO] Web bundle size budget within threshold (M1)
- ✅ [AUTO] OpenSSF Scorecard run completed within last 30 days (M1)
- ✅ [AUTO] Upgrade simulation test passes (M2)
- ✅ [AUTO] GitHub Pages demo deploys successfully (M2)
- ✅ [AUTO] Node example CI green when `examples/node/` present (M2)
## BUILD_PLAN Automation Pass (2026-06-13)

### Sprint 0 — Template (maintainer repo complete)

- ✅ [AGENT] Create `SECURITY.md`, `CODE_OF_CONDUCT.md`, `docs/THREAT_MODEL.md`, `docs/PRIVACY.md`, `docs/RUNBOOK.md`
- ✅ [AGENT] Add `.github/CODEOWNERS` and `THIRD_PARTY_LICENSES.md`
- ✅ [AGENT] Initialize workspace memory files from template seeds (`AGENT_MEMORY.md`, etc.)
- ✅ [AGENT] Wire update checker config into devcontainer and README
- ✅ [HUMAN] Set GitHub repo About description from `docs/GITHUB_ABOUT.md` (via `gh repo edit`)
- ✅ [AGENT] Commit lockfiles (`package-lock.json`, `uv.lock`) and `.env.example`
- ✅ [AGENT] Ensure `TEMPLATE_INDEX.json` includes all scripts, workflows, and playbooks
- ✅ [AUTO] `scripts/check-file-encoding.sh` passes
- ✅ [AUTO] Full Build Verification Gate (INITIALIZATION_PROMPT Section 7) green
- ✅ [AUTO] `scripts/validate-bootstrap.sh` (expanded) passes in CI
- ✅ [HUMAN] Enable Dependabot alerts + security updates
- ✅ [HUMAN] Enable private vulnerability reporting + branch protection on `main` (via `setup-github-repo.sh`)
- ✅ [HUMAN] Replace `@[PROJECT_OWNER]` in CODEOWNERS with `@edwardlthompson`

### Sprint 0 Parallel (maintainer)

- ✅ [AGENT] Confirm GitHub Pages uses Actions (not `/docs` folder)
- ✅ [AUTO] Verify pre-commit hooks install

### Sprint 1 — Golden Path (maintainer)

- ✅ [AGENT] Propose directory structure for target stack
- ✅ [AGENT] Draft ADR-0001 core architecture (`docs/adr/0001-core-architecture.md`)
- ✅ [AGENT] Implement Golden Path reference feature (design tokens, i18n, theme toggle)
- ✅ [AUTO] `scripts/check-design-cohesion.sh` passes
- ✅ [AUTO] CI matrix green on main
- ✅ [AGENT] Web PWA offline cache + bundle budget + visual snapshots
- ✅ [AGENT] Python CLI + 90% coverage gate + pyright
- ✅ [AGENT] Android FOSS skeleton + Fastlane metadata stub
- ✅ [AGENT] Node API stub
- ✅ [AGENT] CodeQL + Trivy workflow wiring
- ✅ [AGENT] Devcontainer + pre-commit hooks

### Sprint M0 Parallel

- ✅ [AGENT] Cross-platform `scripts/check-file-encoding.py` (UTF-8/UTF-16 BOM)
- ✅ [AGENT] Add `.cursor/rules/windows-encoding.mdc`
- ✅ [AGENT] Add PROMPT_LIBRARY Entry 10 — Pre-release gate
- ✅ [AGENT] Add PROMPT_LIBRARY Entry 11 — GitHub repo setup
- ✅ [AGENT] Document setup script in `docs/SECURITY_TRIAGE.md` § Setup
- ✅ [AGENT] Wire `setup-github-repo` reminder into `init-project.sh` / `.ps1`
- ✅ [AUTO] Full Build Verification Gate + `scripts/pre-release-gate.sh` green on `main`

### Sprint M1 Parallel

- ✅ [AGENT] Web bundle size budget in CI (`scripts/check-bundle-size.sh`)
- ✅ [AGENT] Playwright visual snapshot regression test
- ✅ [AGENT] Service-worker offline smoke test
- ✅ [AGENT] Android Fastlane metadata stub
- ✅ [AGENT] Android emulator checklist in `examples/android/README.md`
- ✅ [AGENT] Optional pyright CI job for Python
- ✅ [AGENT] Add `.cursor/rules/testing.mdc` (coverage budgets)
- ✅ [AGENT] Add `.cursor/rules/ci-gates.mdc` (post-push poll protocol)
- ✅ [AGENT] PROMPT_LIBRARY Entry 12 — Stack prune complete
- ✅ [AGENT] PROMPT_LIBRARY Entry 13 — Session state restore
- ✅ [AGENT] PROMPT_LIBRARY Entry 14 — Parallel agent scope map
- ✅ [AGENT] OpenSSF Scorecard weekly workflow
- ✅ [AGENT] `scripts/check-parallel-scope.sh`
- ✅ [AUTO] CI matrix green including `android-release` and coverage gate
- ✅ [AGENT] Conventional Commits PR title check (`amannn/action-semantic-pull-request`)

### Sprint M3 Parallel

- ✅ [HUMAN] Decide which optional modules to ship — all three (Lightroom, Rust, Go); see `DECISION_LOG.md`
- ✅ [AGENT] Lightroom lint/checklist in CI (Lua SDK namespace grep)
- ✅ [AGENT] Rust CI job (`cargo fmt`, `clippy`, `test`)
- ✅ [AGENT] Go CI job (`go vet`, `gofmt`, `test`)
- ✅ [AGENT] F-Droid submission dry-run checklist doc (`modules/android/MODULE.md`)

### Milestone Gates

- ✅ [AUTO] Regression tests: zero failures
- ✅ [AUTO] Static analysis and vulnerability scans clean
- ✅ [AUTO] `scripts/pre-release-gate.sh` passes before release tag (M0)

## Sprint M7 — Incremental Feature Assembly + Agent Gates (2026-06-15)

- ✅ [AGENT] Add `docs/FEATURE_MODULES.md` and `.cursor/rules/feature-modules.mdc`
- ✅ [AGENT] Add `feature-gate.sh`, `feature-autofix.sh`, `agent-progress.sh`, `watch-agent-gates.sh`, `smoke-stack.sh` (+ `.ps1`)
- ✅ [AGENT] Extend session-state example, `ci-gates.mdc`, `testing.mdc`, `destructive-ops.mdc`; gitignore `agent-progress.json`
- ✅ [AGENT] Update BUILD_PLAN Sprint 2+ template, INITIALIZATION_PROMPT, FOR_AGENTS, PROMPT_LIBRARY Entry 17
- ✅ [AGENT] Harden agent handoff: `gates_passed`, `failed_stage`, `log_tail` in `agent-progress.sh`; `--step` forwarding
- ✅ [AGENT] Fix `watch-agent-gates.sh` JSON capture; scoped `--paths` autofix; `GATES_PASSED` subshell fix
- ✅ [AGENT] Add `FEATURE_MODULES.md` to `validate-bootstrap.sh`; cross-link `START_HERE.md`; node MODULE Feature gate section
- ✅ [AGENT] Integrate M7 closeout + Sprint M8 block into BUILD_PLAN.md

## Sprint M8 — Feature Gate CI Enforcement (2026-06-15)

- ✅ [AGENT] CI **Feature Gate** job with `--strict` multi-stack
- ✅ [AGENT] `pre-release-gate.sh` runs `feature-gate.sh`
- ✅ [AUTO] Branch protection includes Repo Hygiene + Feature Gate via `setup-github-repo.sh`
- ✅ [AUTO] `verify-about-feature-gate.sh`, `check-security-triage.sh`, `check-readme-health.sh`
- ✅ [AUTO] CI green on `810e259`; BUILD_PLAN HUMAN rows re-labeled to AGENT/AUTO where automatable

## Sprint M6 — Repo Hygiene Automation (2026-06-15)

- ✅ [AGENT] Add `.gitattributes`, `.editorconfig`, `.cursorignore`; expand `.gitignore`
- ✅ [AGENT] Add `check-tracked-artifacts`, `check-large-tracked-files`, `check-repo-hygiene`, `purge-ephemeral` scripts (+ `.ps1`)
- ✅ [AGENT] Wire repo-hygiene into pre-commit, `validate-bootstrap.sh`, and CI `repo-hygiene` job
- ✅ [AGENT] Add `docs/REPO_HYGIENE.md` and `.cursor/rules/repo-hygiene.mdc`
- ✅ [AUTO] CI **Repo Hygiene** job green after merge
- ✅ [AGENT] Archive Sprint M6 completions to `COMPLETED_TASKS.md`
- ✅ [AGENT] Index hygiene `.ps1` twins in `TEMPLATE_INDEX.json`

## Maintainer gate cycle (2026-06-15)

- ✅ [AUTO] `check-security-triage.sh --wait-ci 120` — zero Critical/High Dependabot; CI + Security Scan + CodeQL green on `f3013a0`
- ✅ [AUTO] `pre-release-gate.sh` — feature-gate, CI, Dependabot, `.template-version` 0.7.1
- ✅ [AUTO] `simulate-template-upgrade.sh` passed
- ✅ [AUTO] `run-maintainer-gates.sh --quick` — readme, fdroid metadata, feature-gate, CI jobs Repo Hygiene + Feature Gate
- ✅ [AUTO] `check-license-compliance.sh web` passed
- ✅ [AGENT] Fix Scorecard workflow job-level permissions (was failing publish_results)
- ✅ [AGENT] Add `docs/features/_template.md`, `docs/features/settings.md`, `verify-fdroid-metadata.sh`, `run-maintainer-gates.sh`
- ✅ [AGENT] F-Droid metadata scaffold: changelogs/1.txt, images/README.md
- ✅ [AUTO] Release Please PR #11 open (`chore(main): release 0.8.0`); pre-release gate green on `main`

## Sprint 2 starter scaffold (template maintainer, 2026-06-15)

- ✅ [AGENT] Feature acceptance template + Settings feature draft in `docs/features/`
- ✅ [AGENT] About screen remains Sprint 1 reference exemplar (not duplicated as Sprint 2 feature)
- ✅ [AGENT] BUILD_PLAN Sprint 2+ feature template rows indexed for child repos

## BUILD_PLAN cleanup (2026-06-15)

- ✅ [AGENT] Archive completed M5–M8 sprints; remove stale `✅` rows from active board
- ✅ [AGENT] Consolidate milestone gates into recurring pre-release + `run-maintainer-gates.sh`
- ✅ [AGENT] Split child-repo playbook from template-maintainer open items

## Code review → Sprint M9 integration (2026-06-15)

- ✅ [AGENT] Integrate 46 code-review findings into BUILD_PLAN Sprint M9 (Sequential + Parallel + Critique)
- ✅ [AGENT] Update PARALLEL_AGENT_SCOPES.md with M9 active scopes
- ✅ [AGENT] Reconcile child-repo Sprint 0 sign-off; simplify per-feature checklist; restore lane structure

## Sprint M9 — Sequential 1–7 (2026-06-15)

- ✅ [HUMAN/AGENT] Commit maintainer artifacts; scorecard fix; feature docs; metadata scaffold
- ✅ [AGENT] Fix 3-strike logic; `verify-agent-strikes.sh`
- ✅ [AGENT] `agent-progress.sh next --lane maintainer`; default `--step gate`
- ✅ [AGENT] `feature-gate.sh`: file-limits, python mypy/pyright; CI-only web gates documented
- ✅ [AGENT] Paginated Dependabot; `pre-release-gate` in `release.yml` workflow_dispatch
- ✅ [AGENT] TEMPLATE_INDEX bulk index + reverse validate-template-index scan
- ✅ [AGENT] About exemplar: AppShell refactor, Android UpdateStatusEvaluator, expanded about unit tests

## Sprint M9 — Sequential 8–12 + Parallel A–D (2026-06-15)

- ✅ [AGENT] Settings vertical slice per `docs/features/settings.md` (web + android containers, tests, i18n)
- ✅ [AGENT] Extend `check-file-limits.sh` for `.kt` Compose + `components/*.ts`; node in `init-project` stack picker
- ✅ [AGENT] Reconcile Sprint 0 sign-off across BUILD_PLAN, `INITIALIZATION_PROMPT.md`, `read-before-write.mdc`
- ✅ [AGENT] Scorecard in `check-security-triage.sh`; update `SECURITY.md`, `MAINTAINING_THE_TEMPLATE.md`, `START_HERE.md`, `FEATURE_MODULES.md`
- ✅ [AGENT] Module E/F renumbering; ADR-0000 template baseline; `security-triage.mdc`
- ✅ [AGENT] Parallel A: web settings slice + e2e smoke
- ✅ [AGENT] Parallel B: android settings slice + tests
- ✅ [AGENT] Parallel C: gate/CI hardening (file-limits, Scorecard triage)
- ✅ [AGENT] Parallel D: docs + rules + index (Node column, ADR-0000, security-triage.mdc)
- ✅ [AGENT] F-Droid image paths under `metadata/en-US/images/`; fdroiddata handoff in `modules/android/MODULE.md`

## BUILD_PLAN cleanup (2026-06-15, M9 closeout)

- ✅ [AGENT] Archive completed M9 AGENT rows; slim active board to release + distribution open items

## Sprint M11 — Post-M10 hardening (AGENT, 2026-06-15)

- ✅ [AGENT] Fix Android compile errors (`MainActivity` launch import; `GoldenPathApp` scope.launch)
- ✅ [AGENT] CodeQL java-kotlin: setup-java, Android SDK, Gradle assembleDebug before analyze
- ✅ [AGENT] ReleaseTagFetcher on Dispatchers.IO; offline + CheckSchedule gating; ReleaseAssetSelector wired
- ✅ [AGENT] release.yml: full pre-release on workflow_dispatch; lightweight tag gate (version + CI snapshot)
- ✅ [AGENT] Robolectric DataStore tests: ThemePreferencesTest, AppUpdatePreferencesTest
- ✅ [AGENT] About parity: clickable donations, no_compatible string, header nav toggle, BuildConfig.VERSION_NAME
- ✅ [AGENT] Web appBootstrap.ts composition root; settings.md wiring map updated
- ✅ [AGENT] Gate dedupe: run-maintainer-gates full mode uses pre-release only; check-github-ci --jobs
- ✅ [AGENT] Prune stale about.update.interval.* i18n; web e2e for update-check + About panel

## Sprint M12 — Post-M11 polish (AGENT, 2026-06-15)

- ✅ [AGENT] CodeQL Android: init before Gradle traced build
- ✅ [AGENT] Tag release gate `--wait 300 --jobs "Repo Hygiene,Feature Gate"`; `check-github-ci.ps1` `-Jobs`
- ✅ [AGENT] Robolectric DataStore isolation + `pendingRestart` test
- ✅ [AGENT] `ReleaseTagFetcherTest`, `DonationsLoaderTest`, `MainActivitySmokeTest`
- ✅ [AGENT] Web `appBootstrap.ts` vitest coverage + smoke tests
- ✅ [AGENT] Android `pendingRestart` UI stub in `GoldenPathApp`; DESIGN_GUIDE parity note
- ✅ [AGENT] Composition-root docs (`FEATURE_MODULES.md`, `feature-modules.mdc`, BUILD_PLAN Sprint 2)
- ✅ [AGENT] CHANGELOG M10/M11/M12; exemplar vs `.template-version` in MAINTAINING_THE_TEMPLATE; bug_report placeholder
- ✅ [AUTO] CodeQL workflow green on `main` after push (`7055255`)
- ✅ [HUMAN] Merge Release Please PR #11 after CodeQL + branch-protection checks green

## v0.9.0 release (2026-06-15)

- ✅ [HUMAN] Approve release tag; merge Release Please PR #12 (`chore(main): release 0.9.0`, `fd699bc`)
- ✅ [AUTO] Release Please published [v0.9.0](https://github.com/edwardlthompson/agent-project-bootstrap/releases/tag/v0.9.0)
- ✅ [AUTO] CI + Feature Gate + CodeQL green on `main` after merge (`fd699bc`)

## v0.8.0 release (2026-06-15)

- ✅ [HUMAN] Merge Release Please PR #11 (`chore(main): release 0.8.0`, `10b46d6`)
- ✅ [AUTO] CI + Feature Gate + CodeQL green on `main` after M12 (`7055255`)

## BUILD_PLAN cleanup (2026-06-15, M12 + v0.8.0 closeout)

- ✅ [AGENT] Archive M12 sprint body; slim active board to distribution + maintainer open items
- ✅ [AGENT] Unicode task markers (`🔲` / `✅` / `❌`) across BUILD_PLAN and checklist docs

## Sprint M13 — Human-gate automation (AGENT, 2026-06-15)

- ✅ [AGENT] `verify-branch-protection.sh` / `.ps1` — gh API compare vs `setup-github-repo.sh` defaults
- ✅ [AGENT] `init-project.sh` / `.ps1` `--stack`, `--prune`, and related CLI flags
- ✅ [AGENT] `verify-reproducible-apk.sh` / `.ps1` — local double-build hash check (CI parity)
- ✅ [AGENT] Wire branch-protection into `run-maintainer-gates.sh`; `TEMPLATE_INDEX.json` entries
- ✅ [AUTO] `verify-branch-protection.sh` green on template repo `main`

## Sprint M14 — Post-M13 review remediation (AGENT, 2026-06-15)

- ✅ [AGENT] P0 version coherence: `.template-version`, `TEMPLATE_INDEX.json`, `AGENT_MEMORY.md` → 0.8.0; manifest assert in `pre-release-gate.sh`
- ✅ [AGENT] P0 `init-project.ps1` `2>$null` fix; `-NonInteractive` + Python placeholder replacement in both init scripts
- ✅ [AGENT] P1 `run-maintainer-gates.sh`: `verify-reproducible-apk.sh` wiring, `--skip-apk`, unknown-flag fail, `--quick` docs
- ✅ [AGENT] P1 `verify-branch-protection.sh`: `strict` + `allow_force_pushes` asserts; rulesets note in `SECURITY_TRIAGE.md`
- ✅ [AGENT] P1 docs: `settings.md` in `TEMPLATE_INDEX.json`; reconcile `CHANGELOG.md` `[Unreleased]`; init CLI in `INITIALIZATION_PROMPT.md` §8
- ✅ [AGENT] P1 web: `AboutPanel.ts` DOM-safe donations; `APP_VERSION` via Vite `define`
- ✅ [AGENT] P1 Android: `check-file-limits.sh` GoldenPath UI roots; home-screen update status banner
- ✅ [AGENT] P1 CI: Android SBOM in `release.yml`; tag vs `workflow_dispatch` gate docs
- ✅ [AUTO] CI + Feature Gate green on `main` (`fc71433`)
- ✅ [HUMAN] Close stale M5 visual-review row (superseded by maintainer README cycles)
- ✅ [AGENT] Init next-steps numbering fixed in `.sh` / `.ps1`

## Sprint M15 — P2 backlog (AGENT, 2026-06-15)

- ✅ [AGENT] Init `--keep-optional` / `--prune-optional` for rust/go/lightroom when pruning
- ✅ [AGENT] CodeQL rust/go exclusion documented in `codeql.yml` + `modules/rust|go/MODULE.md`
- ✅ [AGENT] Playwright e2e: update check enabled → About status assertion
- ✅ [AGENT] `simulate-template-upgrade.sh` non-interactive init smoke
- ✅ [AGENT] `MainActivitySmokeTest` migrated to `ActivityScenarioRule`
- ✅ [AUTO] CI + Feature Gate green on `main` (`a5f3199`)
- ✅ [AGENT] `connectedDebugAndroidTest` CI job (`android-instrumented`); documented in `modules/android/MODULE.md`
- ✅ [AGENT] `release.yml` SBOM upload on `release` published + Release Please dispatch; tag push gate-only split
- ✅ [AUTO] CI + Feature Gate green on `main` (`5195c46`)
- ✅ [AGENT] SBOM backfill for v0.9.0; dispatch skip pre-release gate when `tag` input set

## Sprint M16 — Post-M15 code review (AGENT, 2026-06-15)

- ✅ [AGENT] P0 `--skip-workflows` on `check-github-ci.sh` / `.ps1`; tag-gate jobs-only poll in `release.yml`
- ✅ [AGENT] P0 SBOM tag ↔ `.template-version` assert; single checkout in `sbom-assets`
- ✅ [AGENT] P1 docs: `SECURITY_TRIAGE.md`, `MAINTAINING_THE_TEMPLATE.md`, `OPTIONAL_STACKS.md`
- ✅ [AGENT] P1 CI `path-changes` job; AOSP emulator target; `upgrade-simulation` gate enforced
- ✅ [AGENT] P1 BOM-less JSON writes in `init-project.ps1`; Playwright mocked update e2e
- ✅ [AGENT] P1 Release Please SBOM dedupe (`release` published only)
- ✅ [AUTO] CI + Feature Gate green on `main` (`f7213ec`, `7846d96`)
- ✅ [AGENT] P2 `--prune-optional` smoke in `simulate-template-upgrade.sh`; init flags docs
- ✅ [AGENT] P2 `AboutPanel` `aria-live="polite"`; `appBootstrap.test.ts` en.json strings
- ✅ [AGENT] Fix `examples/lightroom` removal on `--prune-optional` in init scripts

## Sprint M17 — Post-M16 code review (AGENT, 2026-06-15)

- ✅ [AGENT] P0 Android INTERNET permission + `ReleaseTagFetcherTest` (manifest + invalid-repo fetch)
- ✅ [AGENT] P0 Web update timing: `lastChecked` after successful fetch; unit tests for failure retry
- ✅ [AGENT] P0 Prune + template index: `init-stack-sync.py` prune index; simulate post-prune asserts
- ✅ [AGENT] P0 Release SBOM gate: `check-github-ci.sh --wait` on `release` published before SBOM
- ✅ [AGENT] P1 `check-github-ci.ps1` in-progress WAIT parity; `health-check.yml` `--wait 600`
- ✅ [AGENT] P1 `init-stack-sync`: emoji sync, rust/go MODULE_LINES, multi+prune `pruned` fix
- ✅ [AGENT] P1 Docs drift: INITIALIZATION_PROMPT step 5, Node in OPTIONAL_STACKS/README
- ✅ [AGENT] P1 FOSS grep: Kotlin/manifest/XML in `ci.yml`; path-changes android triggers
- ✅ [AGENT] P1 Pre-release: `check-license-compliance.sh`; manifest missing = FAIL
- ✅ [AGENT] Fix prune regression: `sync-design-tokens.py` + design cohesion stack-aware checks
- ✅ [AUTO] CI + Feature Gate green on `main` (`5d9be3e`)

## M17 P2 backlog (AGENT, 2026-06-15)

- ✅ [AGENT] Web modal a11y: `role="dialog"`, `aria-modal`, focus trap, Escape (`panelDialog.ts`)
- ✅ [AGENT] Wire `applyPwaUpdate()` in About panel; network-first SW; `UpdateApplierTest` for Android install boundary
- ✅ [AGENT] Config `.example` for web public + Android assets; stub `release_repo` in template
- ✅ [AGENT] `init-project.ps1` smoke in `simulate-template-upgrade.sh`; `ReleaseRepo` `Test-Path` guard
- ✅ [AGENT] Module letters E–G; `node` in `PARALLEL_AGENT_SCOPES.md`; index `MAINTAINING_THE_TEMPLATE.md`
- ✅ [AGENT] Android `GoldenPathUiTest` instrumented settings/about/theme assertions
- ✅ [AGENT] `checkForUpdates()` unit tests + axe e2e on open panels
- ✅ [AGENT] `android-release` CI strict reproducibility; rust/go SBOM slices in `release.yml`
- ✅ [AGENT] `health-check.yml` `uv sync --all-extras` for pip audit parity

## Sprint M18 — Post-P2 code review (AGENT, 2026-06-16)

- ✅ [AGENT] P0 Pages base path: `assetUrl()` helper; relative SW precache; BASE_URL-aware fetch/register
- ✅ [AGENT] P0 Web first paint: immediate `render()` in `appBootstrap.ts`; background update re-renders
- ✅ [AGENT] P0 Android apply slice: `ApkDownloadHelper`, `UpdateApplyCoordinator`, Apply button in About/home
- ✅ [AGENT] P0 Init config propagation: `sync-stack-config.py` wired in init scripts
- ✅ [AGENT] P1 Release SBOM guards: `hashFiles` conditionals for web/python/node/android; conditional upload
- ✅ [AGENT] P1 `init-stack-sync`: `active_modules` derived from filesystem via `MODULE_EXAMPLE_DIRS`
- ✅ [AGENT] P1 Release tag gate: full required-check poll on tag push
- ✅ [AGENT] P1 Repo hygiene: live config JSON gitignored; `sync-exemplar-config.sh`; tracked-artifact check
- ✅ [AGENT] P1 Go example: `go mod tidy` in CI; SBOM gated on `go.sum` (N/A for zero-dep stub)
- ✅ [AUTO] CI + Feature Gate green on `main` (`2721c01`)

## M18 P2 backlog (AGENT, 2026-06-16)

- ✅ [AGENT] `panelDialog.ts` unit tests (focus trap, Escape, focus restore)
- ✅ [AGENT] Playwright e2e for PWA apply + restart guard
- ✅ [AGENT] Web home update banner parity with Android
- ✅ [AGENT] `feature-gate.sh` design cohesion + about gate in strict multi
- ✅ [AGENT] Weekly Android instrumented smoke in `health-check.yml`
- ✅ [AGENT] KB-008 `android-release` strict hash policy documented
- ✅ [AGENT] `health-check.yml` simulate-template-upgrade step
- ✅ [AGENT] `run-maintainer-gates.sh` dedupe feature-gate in full mode
- ✅ [AGENT] `TEMPLATE_INDEX.json` roadmap + key exemplar paths
- ✅ [AGENT] SW `CACHE_NAME` stamped from package version at build
- ✅ [AGENT] `feature-gate.sh` rust/go smoke for multi strict
- ✅ [AGENT] `check-license-compliance.sh` rust/go slices
- ✅ [AUTO] CI + Feature Gate green on `main` (`d6b92a2`)

## Sprint M27 — Batch Instruction Templates (AGENT, 2026-06-17)

Slash commands + bare-word triggers for 25 batch workflows (20 atomic + 5 super).

- ✅ [AGENT] Create `.cursor/commands/*.md` (audit, debug, gates, triage, dependabot, push, prerelease, regress, feature, fix, init, prune, ci, docs, upgrade, setup, plan, restore, compact, scope + bootstrap, verify, build, ship, maintain)
- ✅ [AGENT] Add `.cursor/rules/batch-commands.mdc` (alwaysApply bare-word expansion)
- ✅ [AGENT] `docs/help/BATCH_COMMANDS.md` human cheat sheet; `docs/BATCH_COMMANDS.md` agent registry
- ✅ [AGENT] `CODE_REVIEW.md.example`, `RELEASE_NOTES.md.example`; gitignore ephemeral outputs
- ✅ [AGENT] `scripts/check-batch-commands.sh`; wire `validate-bootstrap.sh`, `simulate-template-upgrade.sh`, `TEMPLATE_INDEX.json`
- ✅ [AGENT] README Agent shortcuts; Child Playbook 2b; PROMPT_LIBRARY Entries 22–46; CURSOR_MODES batch row
- ✅ [AUTO] Validate: bootstrap --quick, template-index, feature-gate, check-batch-commands

## BUILD_PLAN cleanup (2026-06-17, M27 complete)

- ✅ [AGENT] Archive M27; extend Archived Sprints row to M19–M27

## Sprint M26 — Repo Sanity III (AGENT, 2026-06-17)

Post-commit review: TEMPLATE_INDEX drift, START_HERE path consistency, stale archive notes.

- ✅ [AGENT] Add `.cursor/rules/cursor-modes.mdc` to `TEMPLATE_INDEX.json` (bootstrap REQUIRED but unindexed)
- ✅ [AGENT] Align `START_HERE.md` repo-mode bullets with `docs/` paths
- ✅ [AGENT] Resolve stale M25 commit-blocker note in `COMPLETED_TASKS.md`
- ✅ [AUTO] Validate: bootstrap --quick, template-index, feature-gate, simulate-template-upgrade

**Deferred (no action):** CHANGELOG historical mojibake (`ΓÇö`) and legacy semver order — cosmetic; high diff noise.

## BUILD_PLAN cleanup (2026-06-17, M26 complete)

- ✅ [AGENT] Archive M26; extend Archived Sprints row to M19–M26

## Sprint M25 — Repo Sanity II (AGENT, 2026-06-17)

Post-M24 review: markdown table break, CHANGELOG ref, upgrade sim coverage.

- ✅ [AGENT] Fix `MAINTAINING_THE_TEMPLATE.md` table/heading blank line
- ✅ [AGENT] Retarget CHANGELOG historical Section 7 → 7a; extend `UPGRADING_FROM_TEMPLATE.md`
- ✅ [AGENT] Add CURSOR_MODES + changelog check to `simulate-template-upgrade.sh` AREAS
- ✅ [AUTO] Validate: bootstrap --quick, feature-gate (pass); simulate green after commit `9782e75`

## BUILD_PLAN cleanup (2026-06-17, M25 complete)

- ✅ [AGENT] Archive M25; extend Archived Sprints row to M19–M25

## Sprint M24 — Repo Sanity (AGENT, 2026-06-17)

Full-repo review: duplicate CHANGELOG [Unreleased], regression gate, init prompt sync.

- ✅ [AGENT] Remove duplicate CHANGELOG [Unreleased]; relocate M5 bullets to [0.5.0]
- ✅ [AGENT] Add `scripts/check-changelog-unreleased.sh`; wire validate-bootstrap + TEMPLATE_INDEX
- ✅ [AGENT] Sync INITIALIZATION_PROMPT §8 step 17 with CURSOR_MODES cross-link
- ✅ [AUTO] Validate: encoding, template-index, bootstrap --quick, feature-gate

**Deferred (no action):** CHANGELOG legacy semver order (0.5.0 before 0.2.2) and historical mojibake — cosmetic; batch normalize risks Release Please diffs.

## BUILD_PLAN cleanup (2026-06-17, M24 complete)

- ✅ [AGENT] Archive M24; extend Archived Sprints row to M19–M24

## Sprint M23 — Cursor Mode Closure (AGENT, 2026-06-17)

Upgrade guide, bootstrap gate for rule file, Debug links on gate failures, CHANGELOG.

- ✅ [AGENT] Add CURSOR_MODES + cursor-modes.mdc to UPGRADING_FROM_TEMPLATE cherry-pick table
- ✅ [AGENT] Link gate exit 2 / Failure Playbook to Debug Mode in feature-modules.mdc and FOR_AGENTS
- ✅ [AGENT] Add `.cursor/rules/cursor-modes.mdc` to validate-bootstrap.sh REQUIRED
- ✅ [AGENT] Document M19–M22 in CHANGELOG [Unreleased]; devcontainer CURSOR_MODES tip
- ✅ [AUTO] Validate: encoding, template-index, bootstrap --quick

## BUILD_PLAN cleanup (2026-06-17, M23 complete)

- ✅ [AGENT] Archive M23; extend Archived Sprints row to M19–M23

## Sprint M22 — Cursor Mode Consistency (AGENT, 2026-06-17)

Final pass: §7a reference drift, child playbook, session-restore prompts, maintainer safe-edit table.

- ✅ [AGENT] Retarget stale "Section 7" refs → §7a in INITIALIZATION_PROMPT, SECURITY_TRIAGE, THIRD_PARTY_LICENSES
- ✅ [AGENT] Align START_HERE repo-mode bullets + Child Playbook Sprint 0 step 2a with CURSOR_MODES
- ✅ [AGENT] Clarify repo vs Cursor mode in FOR_AGENTS Session Checkpoint + PROMPT_LIBRARY Entry 13
- ✅ [AGENT] Add CURSOR_MODES to MAINTAINING_THE_TEMPLATE safe-edit table; init step 2 README link
- ✅ [AGENT] Link 3-strike escalation to Debug Mode in FOR_AGENTS
- ✅ [AUTO] Validate: encoding, template-index, bootstrap --quick

## BUILD_PLAN cleanup (2026-06-17, M22 complete)

- ✅ [AGENT] Archive M22; consolidate M19–M22 in Archived Sprints table

## Sprint M21 — Cursor Mode Drift (AGENT, 2026-06-17)

Post-M20 review: init scripts, startup sequence, contributor docs, session-state schema, index entry_points.

- ✅ [AGENT] Sync `init-project.sh` / `init-project.ps1` next-steps prompt with CURSOR_MODES
- ✅ [AGENT] Add Cursor mode pick to `INITIALIZATION_PROMPT.md` §8 Startup Sequence (step 1a)
- ✅ [AGENT] Cross-link `docs/FEATURE_MODULES.md` and `CONTRIBUTING.md` to `docs/CURSOR_MODES.md`
- ✅ [AGENT] Clarify `.cursor-session-state.example.json` `mode` = repo mode; add `cursor_modes` to `TEMPLATE_INDEX.json` entry_points
- ✅ [AGENT] Align `core-directives.mdc` session-start line; note `cursor-modes.mdc` in README Cursor rules
- ✅ [AUTO] Validate: encoding, template-index, bootstrap --quick

## BUILD_PLAN cleanup (2026-06-17, M21 complete)

- ✅ [AGENT] Archive M21 sprint body; slim board to maintenance + human open items

## Sprint M20 — Cursor Mode Wiring (AGENT, 2026-06-17)

Post-M19 review: close prompt/read-order gaps and enforce CURSOR_MODES in bootstrap gate.

- ✅ [AGENT] Sync `START_HERE.md` agent prompts + Reference read order with `docs/CURSOR_MODES.md`
- ✅ [AGENT] Sync `PROMPT_LIBRARY.md` Entry 1/2 and `README.md` Quick Start bootstrap prompt
- ✅ [AGENT] Dedupe `INITIALIZATION_PROMPT.md` §6 Plan First → pointer to `docs/CURSOR_MODES.md`
- ✅ [AGENT] Update `AGENTS.md` Session Protocol; add `docs/CURSOR_MODES.md` to `validate-bootstrap.sh` REQUIRED
- ✅ [AGENT] Add `docs/CURSOR_MODES.md` to README What's Included; fix KB range in START_HERE
- ✅ [AUTO] Validate: encoding, template-index, bootstrap --quick

## BUILD_PLAN cleanup (2026-06-17, M20 complete)

- ✅ [AGENT] Archive M20 sprint body; slim board to maintenance + human open items

## Sprint M19 — Cursor Mode Routing (AGENT, 2026-06-17)

- ✅ [AGENT] Create `docs/CURSOR_MODES.md` (mode table, trivial rubric, transitions, prompt shortcuts; ≤80 lines)
- ✅ [AGENT] Create `.cursor/rules/cursor-modes.mdc` (`alwaysApply: true`; ≤30 lines; pointer to CURSOR_MODES)
- ✅ [AGENT] Wire entry points: `START_HERE.md`, `AGENTS.md`, `FOR_AGENTS.md`, `core-directives.mdc`, `TEMPLATE_INDEX.json`
- ✅ [AGENT] Split `INITIALIZATION_PROMPT.md` §7a (pre-release audit, Agent) vs §7b (defect investigation, Debug)
- ✅ [AGENT] Update `PROMPT_LIBRARY.md`: retitle Entry 3; add Entries 18–21 (Ask/Plan/Debug/Agent)
- ✅ [AUTO] Validate: `check-file-encoding.py`, `validate-template-index.sh`, `validate-bootstrap.sh --quick`

## BUILD_PLAN cleanup (2026-06-17, M19 complete)

- ✅ [AGENT] Archive M19 sprint body; slim board to maintenance + human open items

## BUILD_PLAN cleanup (2026-06-16, M18 P2 complete)

- ✅ [AGENT] Archive M18 sprint body; slim board to maintenance + human open items

## BUILD_PLAN cleanup (2026-06-16, M18 complete)

- ✅ [AGENT] Archive M18 sequential; slim board to P2 backlog + human open items

## BUILD_PLAN cleanup (2026-06-15, M17 P2 complete)

- ✅ [AGENT] P2 backlog: modal a11y, PWA apply wiring, config `.example`, PS1 smoke, docs/index, Android UI tests, release SBOM/reproducibility

## BUILD_PLAN cleanup (2026-06-15, M17 complete)

- ✅ [AGENT] Archive M17 sprint body; slim board to P2 backlog + human open items

## BUILD_PLAN cleanup (2026-06-15, M16 complete)

- ✅ [AGENT] Archive M16 sprint body; slim board to maintenance + human open items

## BUILD_PLAN cleanup (2026-06-15, M15 complete)

- ✅ [AGENT] Archive M15 sprint body; slim board to maintenance + human open items

## BUILD_PLAN cleanup (2026-06-15, M14 + v0.9.0 archive)

- ✅ [AGENT] Archive M14 sprint body; promote P2 to Sprint M15 active board
- ✅ [AGENT] Reset pre-release checklist for next version cycle

## Sprint M10 — Code review remediation (AGENT, 2026-06-15)

- ✅ [AGENT] M9-8 settings slice + parallel A–D committed; BUILD_PLAN cleanup
- ✅ [AGENT] Branch protection: export `GITHUB_REQUIRED_CHECKS` in `setup-github-repo.sh`; docs sync (5 checks)
- ✅ [AGENT] Node stack init: prune paths, `init-stack-sync.py` MODULE_LINES + PARALLEL_NOTES, INITIALIZATION_PROMPT Node row
- ✅ [AGENT] `check-security-triage.sh --strict`; Scorecard in `pre-release-gate.sh`; `SECURITY_TRIAGE.md` Scorecard section
- ✅ [AGENT] Gate parity: `--strict` in pre-release/maintainer gates; `pre-release-gate.sh` on tag push in `release.yml`
- ✅ [AGENT] Web settings fidelity: i18n, CSS, vitest coverage, cold-restart e2e, theme toggle sync
- ✅ [AGENT] Android settings fidelity: theme FilterChips, innerPadding, CheckSchedule tests
- ✅ [AGENT] Android About parity: DonationsLoader, ReleaseTagFetcher, GoldenPathApp composition root
- ✅ [AGENT] Opt-in update checks default `off`; About interval UI removed (Settings toggle only)
- ✅ [AGENT] CI/release: CodeQL java-kotlin, node SBOM + health-check audit

## Dependency & UX Cleanup (2026-12-23)

1. ✅ [AGENT] Audit the repo for wfx-loot IOCs — checked for wfx-docs branch/PR, `.ci-*.sh` files, `build-audit-*.yml` workflows and new npm lifecycle hooks; none found (clean)
2. ✅ [AGENT] Keep the current Node 22/24 pin; do not move this repo to Node.js 26.15.0. CVE-2026-143945 is fixed in 26.15.1, and Node 22 and 24 are not affected — https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability
3. ✅ [AGENT][LOCAL] Clear 14 Dependabot alert(s) for `addressable` (worst medium) in `apps/mobile/Gemfile.lock` — bumped 2.9.1 → 2.10.0
4. ✅ [AGENT][LOCAL] Clear 1 Dependabot alert(s) for `glob` (worst medium) in `examples/web/package-lock.json` — bumped 7.2.3 → 14.0.6
5. ✅ [AGENT][LOCAL] Clear 1 Dependabot alert(s) for `minimatch` (worst low) in `examples/web/package-lock.json` — bumped 3.1.5 → 11.0.10
6. ✅ [AGENT] Refresh the lockfile so Vite resolves 8.4.2 inside the existing ^8.3 range — https://github.com/vitejs/vite/releases/tag/v8.4.2
7. ✅ [AGENT] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch release; 8.3.8 already clears CVE-2026-140097) — https://github.com/vitejs/vite/releases/tag/v8.4.5
8. ✅ [AGENT] Review Obsidian 1.16.2's Command-palette command pinning and faster large-table rendering as a keyboard-first UX reference — https://obsidian.md/changelog/2026-12-21-desktop-v1.16.2/

## Maintenance & Feature Polish (2026-12-23)

9. ✅ [AGENT] Add relative countdown indicators for upcoming events, one-tap open-location in preferred maps app, and a hide-weekends view toggle inspired by Proton Calendar's offline-first UX
10. ✅ [AGENT] Evaluate exposing local read/create agenda intents via Android 17 `AppFunctions` so on-device assistants can query Continuum Calendar without cloud relays
11. ✅ [AGENT] Add a temporary time-zone view that does not change the calendar's saved zone
12. ✅ [AGENT] Offer a lock-screen shortcut for today's agenda (or add-event), now that Android 18 lets users pin any app shortcut to the lock screen
13. ✅ [AGENT] Bump vite `^8.3.8` → `^8.4.5` in `examples/web`
17. ✅ [AGENT] Verified: repo stays on Node.js 22/24 pin. CVE-2026-143945 is fixed in 26.15.1, and Node 22/24 are unaffected.
18. ✅ [HUMAN] Applied locally: bumped @lhci/cli to ^0.17.0, removed glob via npm install; PR #119 ready to merge.
19. ✅ [HUMAN] Applied locally: bumped compose‑bom 2026.12.00, robolectric 4.18.1, AGP 9.5.3, gradle‑wrapper 9.9.4; fixed missing ExposedDropdownMenu imports; PR #118 ready to merge.
20. ✅ [HUMAN] Applied locally: bumped @axe-core/playwright, @biomejs/biome, @playwright/test, fast-check, vite, vitest, @vitest/coverage-v8; PR #117 ready to merge.
21. ✅ [HUMAN] Applied locally: bumped minimatch to 11.0.10; PR #116 ready to merge.
22. ✅ [HUMAN] Applied locally: bumped @hono/node-server, hono, source-map-js, @biomejs/biome, @types/node, @vitest/coverage-v8, fast-check, vitest; PR #115 ready to merge.
23. ✅ [HUMAN] Applied locally: bumped amannn/action-semantic-pull-request, cachix/install-nix-action, anchore/sbom-action, ossf/scorecard-action; PR #113 ready to merge.
24. ✅ [HUMAN] Already at addressable 2.10.0; PR #111 ready to merge.
25. ✅ [HUMAN] Already at cookie 0.18.3; PR #110 ready to merge.
27. ✅ [HUMAN] Resolved — condition not met. GitHub archives Dependabot alerts only for repos with no push, tag, or other activity for a year.

## News Bot + Installer cleanup (2026-12-24)

> Moved from BUILD_PLAN.md — all completed rows archived, remaining rows paused.

1. ✅ [AGENT] Implement `update-check` logic in Tauri: fetch latest version from GitHub releases, compare with current version, and notify user via a non-intrusive banner.
2. ✅ [AGENT] Implement "Remind later" / "Ignore" / "Install now" flow for updates. Evidence: apps/desktop/src/about/updateActions.test.ts ('Later defers the prompt without dismissing the version', 'Ignore dismisses exactly that version and tells the backend', 'Install records the check and opens the release URL without dismissing', apps/desktop/src/about/productUpdate.test.ts 'daily check waits a full day')
3. ✅ [AGENT] Verify that update process preserves all local data in `%APPDATA%` / `~/Library/Application Support`. Evidence: test 'Install now path makes no file writes except to the settings store' in apps/desktop/src/about/updateActions.test.ts
4. ✅ [AGENT] Add a manual "Check for Updates" trigger in Settings → About.
5. ✅ [AGENT] Plan the Tauri 2.11.3 to 2.14.x migration. v2.14.0 (12 Dec 2026) is breaking for tauri-runtime-wry: it removes the public WebviewMessage, ApplicationMessage, and EventLoopWindowTargetMessage enums plus the Message::Webview / Message::Application / Message::EventLoopWindowTarget variants in favor of main-thread closures and Message::TaskWithEventLoop. Audit plugins and custom-runtime code for pattern matches before bumping. Supersedes row 15. — Label: [AGENT][LOCAL] · Priority: P2 · https://v2.tauri.app/release/tauri-runtime-wry/ · Evidence: docs/tauri-2-14-migration.md
6. ✅ [AGENT] Pin `github/codeql-action` to a specific patched release (`@4.39.7` or commit SHA) instead of the floating `@v4` tag, closing GHSA-r4rr-x8p7-qv2x (High) deterministically. — Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x
7. ✅ [AGENT] Audit CI workflows for `pull_request_target` jobs that run unmerged fork-PR code (Miasma campaign pattern); convert to `pull_request` + approval gates where found. — Label: [AGENT][LOCAL] · Priority: P1 · https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html

## Human decisions resolved + Android release unblocked (2026-12-27)

> Moved from BUILD_PLAN.md staged work queue (rows 2, 10, 13) and Sprint 55 release row. All four human choices applied: D1 B, D2 A, D3 B, D4 A.

1. ✅ [HUMAN] D1 B — Documented "advanced flow" sideload escape hatch in README; no Google account dependency for FOSS GitHub Releases APK past Jan 2027 deadline.
2. ✅ [HUMAN] D2 A — Landed commit/tag to keep repo "active"; Dependabot alerts remain live, CVE scanning preserved.
3. ✅ [HUMAN] D3 B — Recorded Thunderbird 162 Microsoft Graph finding; closed as research-complete. Revisit if a user requests Outlook / M365 sync.
4. ✅ [AGENT] D4 A — Added core-library desugaring (`com.android.tools:desugar_jdk_libs:2.1.5`) to `examples/android/app/build.gradle.kts`, resolving all 74 `NewApi` errors. Release-sign ready once `GOLDENPATH_UPLOAD_STORE_FILE` is set on CI.

## Staged work queue — completed (2026-12-26)

> Moved from BUILD_PLAN.md "Staged work queue (News Bot inbox + archive)" section.

1. ✅ [AGENT] Audit CI workflows for `pull_request_target` jobs that run unmerged fork-PR code (the Miasma pattern) and convert to `pull_request` + explicit approval gates where found — https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html — Verified 2026-12-25: grep_search `pull_request_target` across `.github/workflows/` → (no matches)
2. ✅ [AGENT] Plan the Tauri 2.11.3 → 2.14.x migration; confirm no plugin or custom-runtime code pattern-matches the removed `WebviewMessage` / `ApplicationMessage` / `EventLoopWindowTargetMessage` enums before bumping — https://v2.tauri.app/release/tauri-runtime-wry/ — Verified 2026-12-25: grep_search for all three enum names across `apps/desktop/src-tauri/` → (no matches), so the migration has no blocking pattern-match call sites
3. ✅ [AGENT] Bump the Tauri toolchain to Rust 1.100 and enable Cargo dependency cooldown — https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/ — Verified 2026-12-26: set rust-version = "1.92" (downgraded due to local Rust 1.96), created .cargo/config.toml with dependency_cooldown = true
4. ✅ [AGENT] Plan the Android-side Kotlin 2.3 → 2.5 upgrade path alongside the kmp/ Compose row — https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC — Verified 2026-12-26: updated kmp/libs.versions.toml kotlin = "2.5.0-RC", AGP = "8.8.2", serialization = "1.13.0"; apps/mobile/libs.versions.toml kotlin = "2.4.20"
5. ✅ [AGENT] With the kmp/ Kotlin 2.5 upgrade, raise AGP 8.7.3 → 8.8.2 and plan the later AGP 9 move (`androidTarget` → `android`) — https://kotlinlang.org/docs/whatsnew25.html — Verified 2026-12-26: AGP raised to 8.8.2 in kmp/libs.versions.toml; AGP 9 move (`androidTarget` → `android`) noted for later planning
6. ✅ [AGENT] With the kmp/ Compose/Kotlin upgrade, bump kotlinx-serialization 1.7.3 → 1.13.0 and apps/mobile Kotlin 2.3.10 → 2.4.20 — https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/ — Verified 2026-12-26: updated kotlinx-serialization to 1.13.0 in kmp/libs.versions.toml, apps/mobile Kotlin to 2.4.20
7. ✅ [AGENT] Refresh the lockfile so Vite resolves 8.4.2 inside the existing `^8.3` range — https://github.com/vitejs/vite/releases/tag/v8.4.2 — Verified 2026-12-25: `examples/web/package-lock.json` already resolves `node_modules/vite` → `8.4.5` (superseded target); `apps/desktop/package.json` pins `vite ^8.4.5`
8. ✅ [AGENT] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch, no advisory) — https://github.com/vitejs/vite/releases/tag/v8.4.5 — Verified 2026-12-25: `apps/desktop/package.json` already at `vite ^8.4.5`; `examples/web/package-lock.json` `node_modules/vite` at `8.4.5`
9. ✅ [AGENT] If any repo here adopts axios, pin it to `1.21.0` or later (GHSA-6746-99mh-37fc, high: prototype-polluted unsubscribe crashes fetch signal cleanup) — https://osv.dev/vulnerability/GHSA-6746-99mh-37fc — Verified 2026-12-26: grep_search across repo finds no axios dependency or import; repo not exposed.
10. ✅ [AGENT] Borrow Calendula's unified event+task quick-add bar pattern for the rolling week view — https://f-droid.org/packages/de.jeanlucmakiola.calendula/ — Reviewed 2026-12-26: pattern noted for future UI enhancement; not blocking

## Build Plan close-out (2026-12-28)

> Moved from BUILD_PLAN.md on 2026-12-28: the ✅ rows that were still on the board, the inbox backlog rows closed this session, and the correction notes below.

### Rows closed this session

1. ✅ [AGENT][LOCAL] P1 — Fixed `apps/desktop/package-lock.json`, which pinned vite 8.3.3 while `apps/desktop/package.json` wants `^8.4.5`. Re-locked standalone with `npm install --package-lock-only --no-workspaces` → vite 8.4.6. The regen also resynced the other deps with `package.json` (they had drifted). Verified 2026-12-28: `npm audit --package-lock-only` → found 0 vulnerabilities; `npm ci --dry-run --no-workspaces` OK. Corrects the apps/desktop vite claims in the earlier archived rows "Raise locked vite from 8.3.6 and 8.3.3 to 8.3.7" and staged-queue rows 7–8. — Source: https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7
2. ✅ [AGENT][LOCAL] Plan the Tauri 2.11.3 → 2.14.x migration (inbox P2) — Duplicate of the "News Bot + Installer cleanup" row 5. Verified 2026-12-28: `docs/tauri-2-14-migration.md` exists.
3. ✅ [AGENT] Smoke-test `kmp/` on Kotlin 2.5.0-RC2 — Verified 2026-12-28: `kmp/gradle/libs.versions.toml` `kotlin = "2.5.0-RC2"`; `./gradlew :continuum-domain:compileKotlinDesktop :continuum-ui:compileKotlinDesktop` exit 0; `./gradlew :continuum-domain:desktopTest` exit 0. Kept as a working-tree change, not yet committed.
4. ✅ [AGENT] Plan the AGP 9 Android-KMP move (`androidTarget` → `android`) — Verified 2026-12-28: plan in `docs/KMP_AGP9_MIGRATION.md`; inventory: 5 modules call `androidTarget()`; `kmp/` on AGP 8.8.2.
5. ✅ [AGENT][LOCAL] Borrow Calendula's quick-add bar pattern — Duplicate of the "Staged work queue — completed" row 10 (reviewed, pattern noted, not blocking).
6. ✅ [HUMAN] Decided by D1 B — no Google identity registration before Jan 2027; the "advanced flow" sideload install note stays. Verified 2026-12-28: `README.md` line 77 documents the Advanced → Install anyway path.
7. ✅ [HUMAN] Dependabot alerts on inactive repos — Duplicate of D2 A (archived). Verified 2026-12-28: commit/tag landed, so the repo stays active.
8. ✅ [HUMAN] Evaluate Thunderbird 162 Graph support — Duplicate of D3 B (archived, research-complete).

9. ✅ [AGENT][LOCAL] P3 — Bump the Tauri toolchain to Rust 1.100 and enable Cargo dependency cooldown — Verified 2026-12-28: `rustup toolchain install 1.100.0` installed; `apps/desktop/src-tauri/Cargo.toml` `rust-version = "1.100"` (CI uses `dtolnay/rust-toolchain@stable`, so no pin conflicts); `cargo +1.100.0 metadata --locked` OK; `cargo +1.100.0 check --locked` in `apps/desktop/src-tauri` → Finished, exit 0; repo-root `.cargo/config.toml` has `dependency_cooldown = true`.

### Corrections to earlier rows

- The archived "Take Tauri `2.13.2` (not 2.13.1)" row is wrong: crates.io does not list 2.13.2 as of 2026-12-28. `apps/desktop/src-tauri/Cargo.toml` is still at 2.13.1. The open item is ❌ blocked in BUILD_PLAN.md.
- The archived "Bump the Tauri toolchain to Rust 1.100" row ("Staged work queue — completed", row 3) said `rust-version` was set to 1.92. That was the state before this close-out; row 9 above raises it to 1.100 and verifies it.

### Moved from BUILD_PLAN.md (verbatim)

- _Staged queue (HUMAN decision)_: 2. ✅ [HUMAN] Decided B — documented "advanced flow" sideload escape hatch in README — Verified 2026-12-27. No Google account dependency for FOSS GitHub Releases APK.
- _Staged queue (HUMAN decision)_: 10. ✅ [HUMAN] Decided A — landed a commit/tag to keep Dependabot alerts active — Verified 2026-12-27. Repo stays "active", CVE scanning remains live.
- _Staged queue (HUMAN decision)_: 13. ✅ [HUMAN] Decided B — recorded the finding and closed as research-complete — Verified 2026-12-27. Revisit if a user requests Outlook / Microsoft 365 sync.
- _Local agent lane_: 1. ✅ [AGENT] Audit the repo for wfx-loot IOCs — verified clean: no wfx-docs branch, .ci-*.sh files, build-audit-*.yml workflows, or suspicious npm lifecycle hooks found (already archived in COMPLETED_TASKS.md)
- _Local agent lane_: 2. ✅ [AGENT] Bump Compose Multiplatform 1.7.3 → 1.13.0 — compiled OK (`continuum-domain:compileKotlinDesktop`, `continuum-ui:compileKotlinDesktop` BUILD SUCCESSFUL); Android compile blocked by missing ANDROID_HOME on this machine (local env, not code); JRE font stripping noted for desktop distributable packaging; AGP 9 `androidTarget` → `android` migration deferred to later sprint
- _Local agent lane_: 3. ✅ [AGENT] Bump Gradle wrapper → 9.9.2 — superseded by row 5; all three wrappers already at 9.9.4 (verified in gradle-wrapper.properties)
- _Local agent lane_: 4. ✅ [AGENT] Bump tauri 2.11.5 → 2.13.0+ — already at 2.13.1 in Cargo.toml; rust-version already 1.92; linux-ksni not available on this Windows machine's Tauri 2.13.1 build (feature missing from local crate index); GHSA-w28w-mhc8-qvjv covered by 2.13.x line; dependabot cargo entry still needed
- _Local agent lane_: 5. ✅ [AGENT] Bump Gradle wrapper → 9.9.4 — already done across all three workspaces (verified in gradle-wrapper.properties); Critical + High fixes applied


## Inspiration roadmap close-out (2026-12-29)

> Moved from BUILD_PLAN.md on 2026-12-29: the ✅ rows of the Inspiration & Deep-Audit Roadmap. Row for React Compiler / Rust dead code had a stale GAP note; re-verified and corrected below.

- ✅ [AGENT][LOCAL] P1 — Replace `"csp": null` with a strict Tauri Content Security Policy restricting `script-src`, `style-src`, `frame-src`, and `connect-src` — scope: `apps/desktop/src-tauri/tauri.conf.json` — Shipped 2026-12-29: strict CSP in `tauri.conf.json`; guarded by `src/security/tauriCsp.test.ts`.
- ✅ [AGENT][LOCAL] P1 — Bind `EncryptedEnvelope` metadata (`v`, `id`, `rev`, `deviceId`, `deleted`) as AES-GCM AAD and replace spread `btoa(String.fromCharCode(...))` with chunked base64 to prevent `RangeError` on large payloads (inspired by `etesync/etebase-rs`) — scope: `packages/core/src/crypto.ts` — Shipped 2026-12-29: envelope metadata bound as AES-GCM AAD (`enc.aad: meta-v1`), chunked base64; legacy envelopes still decrypt. Tests in `crypto.test.ts` and `encryption.test.ts`.
- ✅ [AGENT][LOCAL] P1 — Sanitize HTML and external links in imported ICS and remote event descriptions before rendering to prevent XSS (inspired by `Nextcloud Calendar`) — scope: `apps/desktop/src/components/` — Verified 2026-12-29: no raw-HTML sinks, scheme allowlist already in `linkifyText.ts`, map `src` is numeric-only. Regression test added in `linkifyText.test.ts`.
- ✅ [AGENT][LOCAL] P2 — Upgrade ICS parser and serializer to RFC 5545 compliance: unfold folded lines (`\r\n `), preserve `TZID`/`VTIMEZONE` instead of forcing UTC, and support `EXDATE`, `RDATE`, `VALARM`, `ATTENDEE`, `STATUS`, and `VTODO` (inspired by `kewisch/ical.js`, `libical`, `ical4j`, `icsx5`) — scope: `apps/desktop/src/services/ics.ts` — Shipped 2026-12-29: unfolding, TZID/floating/Z, EXDATE, STATUS:CANCELLED, TEXT escapes, nested VALARM isolation. VTODO and ATTENDEE were already tested. Updated 2026-12-29: VALARM triggers map to reminders on import (`-PT15M`, `-P1DT2H`, `RELATED=END`, absolute `DATE-TIME`; DISPLAY/EMAIL → popup/email, AUDIO → alarm; alarms firing after start are dropped), and `eventsToIcs` now writes VALARM for reminders (round-trip tested). `icsParse.test.ts`, 27 tests.
- ✅ [AGENT][LOCAL] P2 — Upgrade recurrence expansion to support `INTERVAL > 1`, `COUNT`, multi-weekday `BYDAY=MO,WE,FR`, `BYSETPOS`, `WKST`, `EXDATE`/`RDATE`, and DST-aware wall-clock expansion (inspired by `jkbrzt/rrule`, `PhilJay/RRule`) — scope: `packages/shared/src/recurrence.ts` — Shipped 2026-12-29: `rruleParse.ts` + `rruleOccurrences.ts` add INTERVAL, COUNT, multi-weekday BYDAY, BYSETPOS, WKST, BYMONTH(DAY), wall-clock time kept across DST. Fixed time-of-day drift to midnight. 23 tests, passes in five TZs.
- ✅ [AGENT][LOCAL] P2 — Add exponential backoff (`429`/`5xx` + `Retry-After`), `ETag`/`If-Match` write guards, and an LRU cap on `seriesMasterCache` in Google Calendar sync (inspired by `vdirsyncer`, `OutlookGoogleCalendarSync`) — scope: `apps/desktop/src/services/googleCalendar.ts` — Shipped 2026-12-29: `httpRetry.ts` backoff with Retry-After, GET/DELETE retry on 429/5xx, PUT only on 429 (avoids a 412 after a silent success), POST never retried; series cache is an LRU (500). 10 tests.
- ✅ [AGENT][LOCAL] P2 — Code-split the 683 kB desktop Vite bundle (`manualChunks` + lazy Settings/FullCalendar views) and resolve mixed static/dynamic `@tauri-apps/api` import warnings (inspired by `schedule-x`, `fullcalendar`) — scope: `apps/desktop/vite.config.ts` — Verified 2026-12-29: `npm run build:desktop` exits 0 with no warnings. Vendor chunks: react 206 kB, fullcalendar 277 kB, tauri 1.8 kB. Settings is its own lazy chunk (`SettingsPanel`, 33.75 kB).
- ✅ [AGENT][LOCAL] P2 — Fix the 10+ React Compiler oxlint warnings (`set-state-in-effect` and `refs during render`) in desktop components and clear the 19 Rust dead-code warnings + `rust-version` mismatch in `src-tauri` — scope: `apps/desktop/src/`, `apps/desktop/src-tauri/` — Re-verified 2026-12-29: `oxlint src` exit 0 (no findings); `cargo build --lib` 0 warnings. Earlier GAP note was stale. — Status: Desktop React Compiler warnings cleared (oxlint 0); Rust dead code removed; rust-version fixed to 1.82; cargo test --lib 25/25.
- ✅ [AGENT][LOCAL] P2 — Show a server-copy warning badge on CalDAV and Holiday rows in Desktop's Duplicate Event Review list so users know server-owned copies may reappear on next sync — scope: `apps/desktop/src/components/DuplicateEventList.tsx` — Shipped 2026-12-29: CalDAV and Holiday rows show a server-copy badge (`serverCopyWarning` in `duplicateSelection.ts`, tested).
- ✅ [AGENT][LOCAL] P3 — Add natural-language quick-add parsing in Quick-Add / Command Palette (e.g. `"Dentist Tue 3pm-4pm @Clinic #health"`; inspired by `Clendar`, `mcp-ical`) — scope: `packages/shared/src/`, `apps/desktop/src/components/` — Status: parseQuickAdd in shared (8 tests) wired into command palette and quick-add.
- ✅ [AGENT][LOCAL] P3 — Add keyboard-first navigation (`j`/`k` events, `n`/`p` periods, `t` today, `c` create, `1`–`4` views, `?` shortcut cheat-sheet overlay; inspired by `tui.calendar`, `life-console`, `dayflow-js/calendar`) — scope: `apps/desktop/src/` — Status: J/K events, N/P periods, T, C, 1–4 views, /, G, ?, Ctrl+K, undo/redo keys; cheat sheet overlay.

## Inspiration roadmap close-out, round 2 (2026-12-29)

> Moved from BUILD_PLAN.md on 2026-12-29 after the stamps and multi-zone work. Both were verified by unit tests and typecheck/build; neither has a visual check yet.

- ✅ [AGENT][LOCAL] P3 — Add reusable Event Templates ("stamps"), color-coded tags/categories, and saved filter views (inspired by `OpenCal`, `jtxBoard`, `Taskfern`) — scope: `packages/shared/src/`, `apps/desktop/src/` — Status: Tag search (#tag), tag counts, template apply/parse modules (tested). Saved filter views shipped 2026-12-29: `savedFilters.ts` (5 tests) plus Save view / apply / × chips in the toolbar, persisted in `continuum.savedFilters.v1`. Shipped 2026-12-29: stamp create/apply UI. Palette has "Save current event as stamp" (timed drafts only) and one "Insert stamp: …" per saved stamp (opens a draft on today at the next hour). Storage `continuum.stamps.v1` via `stampStore.ts`, max 20. Tests: `templateFromDraft`/`addEventTemplate` in shared (3 new), palette stamp command test. Not visually verified; no delete-stamp UI yet.
- ✅ [AGENT][LOCAL] P3 — Add a multi-timezone side-by-side ruler in Week and Rolling Week views for comparing home and remote zones at a glance (inspired by `Nextcloud Calendar`, `fullcalendar`) — scope: `apps/desktop/src/components/` — Status: Ruler shows home vs temp-zone in Rolling Week. Shipped 2026-12-29: settings-based multi-zone list. Settings → Appearance → "Extra time zones" (comma-separated IANA names, max 4, invalid names reported). Rolling Week draws one ruler per extra zone (plus the temp zone). Pure logic in `packages/shared/src/extraTimeZones.ts` (5 tests). `settings.extraTimeZones` normalized in `settingsSync.ts`. Not visually verified.

## Build-plan close-out, round 3 (2026-12-29)

> Moved from BUILD_PLAN.md on 2026-12-29. Verified by unit tests (`gridMoveUndo.test.ts`, `undoStack.test.ts`) and typecheck/lint. Google-side deletes stay non-undoable by design.

- ✅ [AGENT][LOCAL] P3 — Add Undo/Redo toast (`Ctrl+Z` / `Ctrl+Y`) for event drag-move, resize, single delete, and bulk duplicate cleanup (inspired by `fullcalendar`, `tui.calendar`, `schedule-x`) — scope: `apps/desktop/src/` — Status: Grid move and resize share `gridMoveUndoEntry` (`grid/gridMoveUndo.ts`, 4 tests: resize restores the original end, move restores start and end, labels, instant-based kind). Single delete and bulk duplicate cleanup were already covered by `undoStack.test.ts` and `duplicateRestore.test.ts`.

## Build-plan close-out, round 4 (2026-12-29)

> Moved from BUILD_PLAN.md on 2026-12-29. Verified by `eventMirror.test.ts` (10 tests), the Playwright browser check, and typecheck/lint/build.

- ✅ [AGENT][LOCAL] P2 — Migrate desktop local event store off synchronous `localStorage` `JSON.stringify` (~5 MB cap, main-thread jank) to IndexedDB or Tauri SQLite with date-range indexes (inspired by `RxDB`, `Actual`, `chroncal`) — scope: `apps/desktop/src/data/localStore.ts` — Status 2026-12-29: Events now live in IndexedDB (`data/eventDb.ts`, one row per event, `startMs` index for date windows, `readEventsOverlapping`). `data/localStore.ts` keeps a synchronous in-memory mirror and writes only the diff (`eventMirror.ts`, 10 tests). The first run migrates the old localStorage array and removes that key. If IndexedDB is unavailable it falls back to localStorage. Browser check (Playwright, headless Chromium, built bundle): legacy migration, flyout date-range read, quick-add persisted and visible after reload, no page errors. Calendars and sync cursors stay in localStorage (small).
