# Build Plan

<!-- remaining-tally -->
**Remaining:** AGENT 11 · AUTO 0 · HUMAN 0 · ADB 0 · **11 open**
<!-- /remaining-tally -->

> All 4 open rows resolved 2026-12-27. D1 B (README sideload note), D2 A (commit/tag landed), D3 B (research-complete), D4 A (core-library desugaring added). The 12 `⏸` rows are deferred gaps, not open work.

Finished: [COMPLETED_TASKS.md](COMPLETED_TASKS.md) · Ship: [docs/HUMAN_REMAINING.md](docs/HUMAN_REMAINING.md) · Backlog: [HUMAN_BACKLOG.md](HUMAN_BACKLOG.md)

[AGENT] code · [HUMAN] you · [ADB] device · [AUTO] CI · 🔲 open · ✅ archive · ❌ blocked · 🔶 partial (gap) · ⏸ deferred (gap)

## Do now

### Sprint KMP leftovers

<!-- parallel_exception: human-only iOS signing leftover; no AGENT parallel rows -->

1. ⏸ [HUMAN] macOS: iOS framework link / signing when ready to ship CMP iOS (paused 2026-12-24)

### Parallel

| ID | Owner | Scope | Status |
|----|-------|-------|--------|
| — | — | none | — |

## News inbox (synced)

> Synced daily by News Bot from [docs/NEWS_INBOX.md](docs/NEWS_INBOX.md) (P1/P2 only). Useful open items are staged in the [Staged work queue](#staged-work-queue-news-bot-inbox--archive) below; completed rows are archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md) (2026-12-24). The inbox itself stays append-only.

## Staged work queue (News Bot inbox + archive)

> Consolidated 2026-12-25 from open `[ ]` TODOs in [docs/NEWS_INBOX.md](docs/NEWS_INBOX.md). Ordered P1 → P3. Items already carried in this plan (local-agent lane, installer, OAuth, Google verification, Android release, Argus portfolio chores / open Dependabot alerts / Android release asset) or done in [COMPLETED_TASKS.md](COMPLETED_TASKS.md) (CodeQL pin, CI Node pin, Gradle 9.9.4, vite 8.3.7, serde_json, cookie, Tauri 2.13.2, Go 1.27.5, photo picker, Android 18 smoke) are intentionally **not** duplicated. The inbox stays append-only.

### P1 — security

### P2 — dependencies & platform


### P3 — features & hygiene

11. ⏸ [AGENT] Add relative countdown indicators, one-tap open-in-maps, and a hide-weekends toggle (Proton Calendar UX) — https://proton.me/calendar
12. ⏸ [AGENT] Evaluate Android 17 `AppFunctions` local read/create agenda intents for on-device assistants — https://android-developers.googleblog.com/ — Deferred 2026-12-26: Android 17 API investigation needed; feature requires implementation decision
14. ⏸ [AGENT] Add a temporary time-zone view that does not change the saved calendar zone — https://workspaceupdates.googleblog.com/2026/12/ — Deferred 2026-12-26: UI/UX design required; depends on timezone selector component
15. ⏸ [AGENT] Offer a lock-screen shortcut for today's agenda / add-event on Android 18 — https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/ — Deferred 2026-12-26: Android 18 Beta 2 needed; API 38 lock-screen shortcuts not yet final
16. ⏸ [AGENT] Borrow Obsidian 1.16.2 searchable-menu / command-pin UX and one-tap Android widget capture for new-item flows — https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/ — Deferred 2026-12-26: UX research needed; could enhance existing command palette

## Security & Dependencies (P1)

> Critical security fixes and dependency updates requiring immediate attention. Do these first.

> ✅ Items 2-9 archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).

## Dependabot alerts (open 2026-12-28)

> ✅ All 14 open alerts (#83–#98) cleared and all 9 Dependabot PRs + release PR #147 resolved on 2026-12-28 (archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md)). Live alert count: **0 open**.

## Dependencies (P2)

> Important but non-critical dependency updates.

3. ⏸ [AGENT] Smoke the Android app on Android 18 Beta 2 (API 38, build DP21.261204.009). Beta 2 is mostly fixes. Check background-service memory, main-thread MessageQueue assumptions, and share or capture intents that rely on an implicit URI grant — https://developer.android.com/about/versions/18/release-notes

## Dependency Hygiene (P2)

> Agent-fixable Dependabot alerts; non-critical. Bump the lockfile locally, confirm the project test command passes, and the alert clears once the change merges.

## Feature Enhancements (P3)

> Nice-to-have features and improvements. Ship after P1/P2 work.

### News Bot To-Dos (folded from NEWS_INBOX.md)

14. ⏸ [AGENT] Evaluate pnpm 13 Alpha migration path — current pnpm 12.25.1; v13.0.0-alpha.0 is too early for a production repo with 3 workspaces and CI. Re-evaluate when beta ships.
15. ⏸ [AGENT] Take Tauri `2.13.2` — still not published on crates.io index (latest reachable is 2.11.3, which is already installed). Tauri 3.x is alpha. Re-run when 2.13.x lands.

## News Bot to-dos

> All completed News Bot rows archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md) (2026-12-24). Photo Picker row paused.

1. ⏸ [AGENT] Adopt the Android 18 Beta 2 Photo Picker inline camera tile (onCameraButtonClicked) for event-photo attachments, and accept the picker's native HEIF-to-JPEG conversion (EXIF preserved) instead of decoding HEIF in-app. Paused 2026-12-24: needs Android code, outside this run's allowed paths; the Beta 2 platform folder is installed but the ApiLevel line reads 37.2, so the build match is unconfirmed. — Label: [AGENT][LOCAL] · Priority: P3 · https://developer.android.com/about/versions/18/release-notes


## Installer & Auto-Updater (P2)

> Implementation of cross-platform installers with integrated update checks.

> All completed rows (1, 2, 4, 5) archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md) (2026-12-24). Row 3 paused — blocked: the key is not a minisign key, and the endpoint is the GitHub releases API, not a Tauri update manifest. A real signing key and a manifest endpoint are needed.

1. ⏸ [AGENT] Configure Tauri's `updater` plugin for automated download and installation of `.msi` (Windows), `.deb` (Linux), and `.app` (macOS) bundles. Paused/blocked 2026-12-24: the key is not a minisign key, and the endpoint is the GitHub releases API, not a Tauri update manifest. A real signing key and a manifest endpoint are needed.

## Human Actions Required

> Items requiring your review, merge decision, or GitHub configuration.

### GitHub PR Reviews (Dependabot)

> ✅ Items 18-25 archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).

### Google OAuth Verification

1. ⏸ [HUMAN] Complete Google OAuth CASA Tier 2 verification (paused 2026-12-24): fill in privacy policy URL and homepage URL in `docs/GOOGLE_VERIFICATION.md`, record a demo video covering calendar.events and drive.appdata scopes, and submit for review — see `docs/GOOGLE_VERIFICATION.md` for the checklist and BYO client ID instructions for testers

### Repository Maintenance

> ✅ Item 27 archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).

## AUTO

Monday crons + Dependabot. Deferred: glib in desktop Cargo.lock (stay off GTK4).



### Local agent (This Computer)

Standing queue for This Computer. Rows: `🔲 [AGENT][LOCAL] … — scope: path`.

<!-- local-agent-lane:begin -->
_No local agent items open._
<!-- local-agent-lane:end -->

### Cloud agent (Cursor Cloud)

Standing queue for Cursor Cloud. Rows: `🔲 [AGENT][CLOUD] … — scope: path`.

<!-- cloud-agent-lane:begin -->
_No cloud agent items._
<!-- cloud-agent-lane:end -->

## Inbox backlog (unchecked NEWS_INBOX items)

> Added 2026-12-28 from the 17 unchecked `- [ ]` items in [docs/NEWS_INBOX.md](docs/NEWS_INBOX.md). The 9 items closed on 2026-12-28 are archived in [COMPLETED_TASKS.md](COMPLETED_TASKS.md#build-plan-close-out-2026-12-28). Only the rows below stay on the board.

- ❌ [AGENT][LOCAL] P2 — Take Tauri `2.13.2`. BLOCKED 2026-12-28: `cargo info tauri@2.13.2` → not found in the crates.io index. `src-tauri/Cargo.toml` and `Cargo.lock` remain at 2.13.1. Retry when the index lists 2.13.2; do not take it from git. — Source: https://v2.tauri.app/release/

## Inspiration & Deep-Audit Roadmap (2026-12-29)

> Sourced from the codebase audit against the 256 FOSS projects in [docs/INSPIRATION.md](docs/INSPIRATION.md). Ordered P1 → P3; skips items already paused above (temporary TZ view, hide-weekends, Proton countdown, Obsidian command-pin, Tauri updater, Android 18 Photo Picker).

### P1 — Security, Integrity & Data Safety

- 🔶 [AGENT][LOCAL] P1 — Encrypt desktop OAuth tokens at rest with the OS keychain (Windows DPAPI / Credential Manager, macOS Keychain, Linux Secret Service) instead of plaintext `google-tokens.json` (`lock_owner_rw` is a no-op on Windows; inspired by `DAVx5`, `etebase-rs`) — scope: `apps/desktop/src-tauri/src/token_vault.rs` — Shipped 2026-12-29 (Windows): DPAPI-sealed `dpapi1:` store via crypt32 FFI, legacy plaintext migrated on first load; `cargo test token_vault` 5/5. GAP: macOS Keychain and Linux Secret Service need new crates (not added).
- 🔶 [AGENT][LOCAL] P1 — Add E2EE key-rotation, recovery-key export/verify flow, and an offline-only / air-gap mode toggle (inspired by `etebase-js`, `KashCal`, `OpenCal`) — scope: `packages/core/src/`, `apps/desktop/src/` — Status: E2EE recovery-key + rotation primitives in core (tested); offline-only toggle done. 2026-12-29 (pass 2): desktop Settings → Recovery key section (`SettingsRecoveryKey.tsx`) generates a key and checks a typed key's checksum via core `validateRecoveryKey` (4 tests). 2026-12-29 (pass 3): vault key rotation is applied from the UI. Core `rotateVaultFile` (`vaultRotate.ts`, 5 tests) re-seals the remote vault under a new passphrase in one version-guarded write and refuses when any remote record belongs to another vault. Desktop `rotateVaultSecret` re-seals local pending records; Settings → Encrypted sync → Change passphrase (`passphraseChange.ts`, 1 test). Gap: the generated recovery key is shown once and is not the vault secret (it is not stored and does not unlock vault data); rotation has not been run against a live Drive account; other devices must unlock again with the new passphrase.
- 🔶 [AGENT][LOCAL] P1 — Add optional app-lock (biometric/PIN on Android, OS unlock or idle lock on desktop) for private calendars (inspired by `Etar`, `Fossify`) — scope: `apps/mobile/`, `apps/desktop/src/` — Status: Desktop PIN + idle lock done (PBKDF2, lockout). Gap: Android biometric/PIN not built. 2026-12-29 (pass 5): Android app lock built. `AppLockPin` (PBKDF2-SHA256, 310k iterations, lockout backoff, idle rule; 6 JVM tests), `AppLockStore`, `AppLockGate` (covers every screen; locked at process start and after the idle period), `AppLockActivity` (PIN plus optional BiometricPrompt) and `AppLockSettingsActivity` (Settings → App lock). `androidx.biometric` 1.1.0 is declared (already in the graph through commons). Gap: installed as the debug build on a device, but the device sat at its secure keyguard, so the lock screen and biometric prompt have not been exercised on screen.

### P2 — Sync, RFC 5545 Recurrence & Performance

- 🔶 [AGENT][LOCAL] P2 — Upgrade CalDAV from read-only full-window pull to two-way `PUT`/`DELETE` with `If-Match` ETag concurrency, `sync-collection` (RFC 6578) / `getctag` incremental sync, and `PROPFIND` multi-calendar + `/.well-known/caldav` autodiscovery (inspired by `DAVx5`, `vdirsyncer`, `tsdav`, `KashCal`, `RustiCal`) — scope: `apps/desktop/src/services/caldavSync.ts` — Status 2026-12-29: protocol layer (`caldavXml.ts`, `caldavClient.ts`, 26 tests); read path with per-account sync-tokens (`caldavCollect.ts`, 6 tests). 2026-12-29 (pass 3): write path wired. `caldavWriteQueue.ts` coalesces creates, edits and deletes per UID, keeps the base ETag, flushes in order and stops on a network error; a 412 drops the local edit and the server copy wins. `caldavEventWrite.ts` keeps the server UID verbatim and finds the server URL and ETag for an existing event (`caldavEventWrite`/`caldavWriteQueue` tests, 13). Accounts are `writable: true`; App save and delete hooks run the queue; a sync uploads before it pulls. Gap: recurring CalDAV series are read-only (blocked with a message, since the RRULE is not written); a 412 is reported but not resolved side by side; new objects are named `<uid>.ics`; not verified against a live server.
- 🔶 [AGENT][LOCAL] P2 — Add a Sync Health & Conflict Resolution panel showing per-source last sync, pending peer tombstones, and side-by-side resolution for `mergeRecords` LWW conflicts (inspired by `EteSync`, `DAVx5`, `syncall`) — scope: `apps/desktop/src/components/`, `packages/core/src/merge.ts` — Status 2026-12-29: per-source health panel shipped (`SettingsSyncHealth.tsx` over `syncHealth.ts`, tested). Side-by-side resolution primitives in core: `conflictFieldDiff` and `resolveConflict` (`conflictResolve.ts`, 6 tests). 2026-12-29 (pass 2): encrypted sync path. Core `vault.ts`, `syncState.ts`, `vaultSync.ts` (15 core tests). Desktop: `services/encryptedSync/` (Drive appData transport, in-memory key, 30 tests) and Settings → Encrypted sync with side-by-side conflict cards. 2026-12-29 (pass 3): vault key rotation is wired (see row 143). Gap: the Drive round trip has not been run against a live account, so the `If-Match` behaviour on appData is unverified; local records survive restart only through sealed localStorage.

### P3 — UX, UI, Organization & Cross-Platform Parity

- 🔶 [AGENT][LOCAL] P3 — Add Time-Blocking & Task-to-Calendar drag-and-drop (drag Google Tasks or local `VTODO`s onto time slots, plus optional focus/Pomodoro timer tied to an event block; inspired by `super-productivity`, `open-sunsama`, `Planly`, `life-console`, `daytile`) — scope: `apps/desktop/src/` — Status 2026-12-29: open Google Tasks are draggable chips above the week grid (`TaskTray.tsx`, FullCalendar `Draggable`). A drop opens the event editor pre-filled with the task title and a 30-minute block at the drop slot (all-day drops start at 09:00; `taskTimeBlock.ts`, 4 tests). The save path, undo and conflict checks are the existing ones. 2026-12-29 (pass 4): Pomodoro focus timer shipped. `focus/focusTimer.ts` plans 25/5 work and break segments clipped to the block (12 tests). `focus/FocusTimerPanel.tsx` opens from an existing timed event's editor ("Focus on this block") with start, pause, skip and reset. Gap: local VTODOs have no store, so only Google Tasks can be dragged; the drag itself has not been exercised with live tasks; the timer has no OS notification when a segment ends. 2026-12-29 (pass 5): local to-do store shipped (`services/localTasks.ts`, 6 tests). The task tray has an add box and removable local chips that drag like Google Tasks; it shows on every rolling-week view. Focus timer sends an OS notification at each segment boundary (`focusTransitionLabel`, 2 tests). Gap: drag not exercised with live tasks; notification not seen on a desktop session.
- 🔶 [AGENT][LOCAL] P3 — Add a Desktop Tray / Taskbar Quick-Peek Calendar flyout (today's agenda + mini-month + quick-add without opening the main window; inspired by `Calio`, `menubar-calendar`) — scope: `apps/desktop/src-tauri/`, `apps/desktop/src/` — Status 2026-12-29: a left click on the tray icon toggles a borderless flyout (`src-tauri/src/flyout.rs`, placement tested in 5 Rust tests). The flyout hides on focus loss and Escape. It shows today's agenda from the IndexedDB date index and has a quick-add that writes the next-hour event (`flyout/FlyoutView.tsx`, `flyoutAgenda.ts`, 6 tests). 2026-12-29 (pass 3): mini-month added (`flyout/miniMonth.ts`, 9 tests; `FlyoutMiniMonth.tsx`): six-week grid, prev/next/today navigation, dots on days that start an event, Monday-first. Gap: the native tray click and focus-hide were not exercised on a desktop session; the flyout was checked only as a rendered page in a headless browser; mini-month days are not selectable.
- 🔶 [AGENT][LOCAL] P3 — Add a Year-at-a-Glance density heatmap view and virtualized infinite-scroll Agenda list for large multi-year calendars (inspired by `HorizonCalendar`, `react-calendar-heatmap`, `schedule-x`) — scope: `apps/desktop/src/components/` — Status: Year heatmap view done (tested density). 2026-12-29 (pass 2): infinite scroll added — the agenda extends its range by 30 days near the bottom and fills short viewports (`agenda/agendaWindow.ts`, 6 tests, capped at 3 years). Row components moved to `AgendaRows.tsx`. Gap: off-screen rows are still mounted (no DOM virtualization); scroll feel not visually verified. 2026-12-29 (pass 5): DOM virtualization shipped. `agenda/agendaVirtual.ts` (9 tests) mounts only the day sections near the viewport and pads the rest with spacers; jump-to-day sets the estimated offset, then `scrollIntoView`. Gap: section heights are estimates, so scroll feel is not visually verified.
- 🔶 [AGENT][LOCAL] P3 — Add printable / PDF agenda and weekly sheet export (inspired by `remarkable-daily-planner`) — scope: `apps/desktop/src/` — Status: Print stylesheet + palette "Print view" (prints current view). 2026-12-29: dedicated agenda sheet added — palette "Print agenda sheet" paginates the agenda range into 34-row A4/Letter pages (`print/printAgendaPages.ts`, 7 tests; days kept whole or split with a continued header) and renders a print-only `PrintAgendaSheet`. 2026-12-29 (pass 2): palette "Print weekly sheet" added — every day in range, grouped into weeks and paginated (`print/printWeekChunks.ts`, 3 tests). Gap: print output not visually verified; week pages are not sized to a fixed grid. 2026-12-29 (pass 5): weekly sheet prints one fixed-height page per week on a seven-column grid, cells capped at 8 events with a `+N more` marker (`summarizeWeekCell`, 3 tests; CSS `.print-week-*`). Gap: print output still not visually checked.
- 🔲 [AGENT][LOCAL] P3 — Bring Desktop's Duplicate Event Scanner & Selective Review UI, unified birthday filtering (`ContinuumBirthdayFilter.kt`), and Jetpack Glance resizable widgets (Agenda + Open days, Rolling Week, Mini-Month) to Android (inspired by `KashCal`, `Etar`, `Orrery`, `android-calendar-widget`) — scope: `apps/mobile/` 2026-12-29 (pass 5): birthday rule decided: Android keeps exact calendar-name matching in `ContinuumBirthdayFilter.kt`, so manual events such as "Birthday party" are never hidden. Not built yet: Android duplicate scanner UI and Glance resizable widgets. Build blocker fixed on the way: commons' legacy `com.android.support:support-compat` is excluded (dex duplicate with androidx.core 1.17).

## Archive

[COMPLETED_TASKS.md](COMPLETED_TASKS.md)

### Open PRs (synced)

> Auto-managed. Do not hand-edit rows inside the markers.

<!-- open-prs-sync:begin -->
_No open Dependabot or Release Please PRs._
<!-- open-prs-sync:end -->

### Template gaps (synced)

> Auto-managed Monday cron + sync-template-gaps-build-plan. Do not hand-edit inside markers.

<!-- template-gaps-sync:begin -->
_No template gaps; .template-version matches upstream (or template maintainer N/A)._
<!-- template-gaps-sync:end -->


<!-- argus-portfolio-chores:start -->
## Argus portfolio chores

> ✅ Dependabot alerts and Android release asset rows archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).
<!-- argus-portfolio-chores:end -->
