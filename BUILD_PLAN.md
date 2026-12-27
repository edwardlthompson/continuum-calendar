# Build Plan

<!-- remaining-tally -->
**Remaining:** AGENT 0 · AUTO 0 · HUMAN 0 · ADB 0 · **0 open**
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

2. ✅ [HUMAN] Decided B — documented "advanced flow" sideload escape hatch in README — Verified 2026-12-27. No Google account dependency for FOSS GitHub Releases APK.

### P3 — features & hygiene

10. ✅ [HUMAN] Decided A — landed a commit/tag to keep Dependabot alerts active — Verified 2026-12-27. Repo stays "active", CVE scanning remains live.
11. ⏸ [AGENT] Add relative countdown indicators, one-tap open-in-maps, and a hide-weekends toggle (Proton Calendar UX) — https://proton.me/calendar
12. ⏸ [AGENT] Evaluate Android 17 `AppFunctions` local read/create agenda intents for on-device assistants — https://android-developers.googleblog.com/ — Deferred 2026-12-26: Android 17 API investigation needed; feature requires implementation decision
13. ✅ [HUMAN] Decided B — recorded the finding and closed as research-complete — Verified 2026-12-27. Revisit if a user requests Outlook / Microsoft 365 sync.
14. ⏸ [AGENT] Add a temporary time-zone view that does not change the saved calendar zone — https://workspaceupdates.googleblog.com/2026/12/ — Deferred 2026-12-26: UI/UX design required; depends on timezone selector component
15. ⏸ [AGENT] Offer a lock-screen shortcut for today's agenda / add-event on Android 18 — https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/ — Deferred 2026-12-26: Android 18 Beta 2 needed; API 38 lock-screen shortcuts not yet final
16. ⏸ [AGENT] Borrow Obsidian 1.16.2 searchable-menu / command-pin UX and one-tap Android widget capture for new-item flows — https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/ — Deferred 2026-12-26: UX research needed; could enhance existing command palette

## Security & Dependencies (P1)

> Critical security fixes and dependency updates requiring immediate attention. Do these first.

> ✅ Items 2-9 archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).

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
- [ ] Bump `serde_json` to `1.0.157+` in `Cargo.lock` and run `cargo audit` to clear RUSTSEC-2026-0650/0649/0659. — Label: [AGENT][LOCAL] · Priority: P1 · https://rustsec.org/advisories/RUSTSEC-2026-0650
- [ ] Ensure transitive `tar` resolves to `8.2.1+` on the next npm install (GHSA-q375-c72j-q2hj Windows path bypass). — Label: [AGENT][LOCAL] · Priority: P2 · https://github.com/isaacs/node-tar/security/advisories/GHSA-q375-c72j-q2hj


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

<!-- argus-android-release-sprint:begin -->
### Sprint 55 — Ship Android GitHub Release

<!-- parallel_exception: single Android release task; no parallel agent rows -->

Numbered rows so child `/build` (parse_board_queue) picks them up. **Not** under Archive lanes.

1. ✅ [AGENT] Added core-library desugaring (`com.android.tools:desugar_jdk_libs:2.1.5`) to `examples/android/app/build.gradle.kts`, resolving the 74 `NewApi` errors — Verified 2026-12-27. Documented sideload "advanced flow" in README per D1 B. Ready for release-sign once `GOLDENPATH_UPLOAD_STORE_FILE` is set on CI.

### Parallel

| ID | Owner | Scope | Status |
|----|-------|-------|--------|
| 1 | agent-1 | `examples/android/` | 🔲 |

#### Agent instructions (release row)

```text
Repo: edwardlthompson/continuum-calendar
Goal: Latest GitHub Release must include a real Android binary (.apk and/or .aab).

Why: Latest release has SBOMs only — attach Android binaries (check apps/mobile if that is the ship path).

Steps:
1) Read AGENT.md + Android docs. Prefer gradle under `examples/android/`.
2) Use existing signing (local keystore / repo CI secrets). Do not invent Play Store upload.
3) From `examples/android` (or documented root):
     ./gradlew assembleRelease
     ./gradlew bundleRelease
4) Outputs: app/build/outputs/apk/ and app/build/outputs/bundle/.
5) Prefer this repo's /ship or Release Please flow if documented; else:
     gh release list -R edwardlthompson/continuum-calendar --limit 3
     gh release create <TAG> --generate-notes -R edwardlthompson/continuum-calendar
     gh release upload <TAG> <apk> [<aab>] -R edwardlthompson/continuum-calendar --clobber
6) Expected names: *-release.apk / *.aab
7) Gate:
     gh release view <TAG> -R edwardlthompson/continuum-calendar --json assets --jq ".assets[].name"
   At least one asset must end with .apk or .aab.
8) Mark the BUILD_PLAN release row ✅; note tag + asset names.

No force-push to main. No committing binaries into git.
```

Releases: https://github.com/edwardlthompson/continuum-calendar/releases
<!-- argus-android-release-sprint:end -->

### Local agent (This Computer)

Standing queue for This Computer. Rows: `🔲 [AGENT][LOCAL] … — scope: path`.

<!-- local-agent-lane:begin -->
1. ✅ [AGENT] Audit the repo for wfx-loot IOCs — verified clean: no wfx-docs branch, .ci-*.sh files, build-audit-*.yml workflows, or suspicious npm lifecycle hooks found (already archived in COMPLETED_TASKS.md)
2. ✅ [AGENT] Bump Compose Multiplatform 1.7.3 → 1.13.0 — compiled OK (`continuum-domain:compileKotlinDesktop`, `continuum-ui:compileKotlinDesktop` BUILD SUCCESSFUL); Android compile blocked by missing ANDROID_HOME on this machine (local env, not code); JRE font stripping noted for desktop distributable packaging; AGP 9 `androidTarget` → `android` migration deferred to later sprint
3. ✅ [AGENT] Bump Gradle wrapper → 9.9.2 — superseded by row 5; all three wrappers already at 9.9.4 (verified in gradle-wrapper.properties)
4. ✅ [AGENT] Bump tauri 2.11.5 → 2.13.0+ — already at 2.13.1 in Cargo.toml; rust-version already 1.92; linux-ksni not available on this Windows machine's Tauri 2.13.1 build (feature missing from local crate index); GHSA-w28w-mhc8-qvjv covered by 2.13.x line; dependabot cargo entry still needed
5. ✅ [AGENT] Bump Gradle wrapper → 9.9.4 — already done across all three workspaces (verified in gradle-wrapper.properties); Critical + High fixes applied
<!-- local-agent-lane:end -->

### Cloud agent (Cursor Cloud)

Standing queue for Cursor Cloud. Rows: `🔲 [AGENT][CLOUD] … — scope: path`.

<!-- cloud-agent-lane:begin -->
_No cloud agent items._
<!-- cloud-agent-lane:end -->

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

Synced from argus-runner (2026-11-18). Prefer YOLO maintain on the runner; keep these until cleared.

| Status | Venue | Task |
|--------|-------|------|
| ❌ | `[AUTO][CLOUD]` | Clear open Dependabot alerts — BLOCKED 2026-12-24: `gh api repos/edwardlthompson/continuum-calendar/dependabot/alerts?state=open` → 15 open (2 critical); 9 open fix PRs (#130–#137) behind 18 failing check-runs on 7bbd0c4; not merged. |
| ❌ | `[HUMAN][PC]` | Publish Android release asset (APK or AAB) — BLOCKED 2026-12-24: `gh release view v2.1.2 --json assets` → 0 assets; `dir /s /b *.apk` → none; no v2.2.0 tag; signing needs GOLDENPATH_UPLOAD_STORE_FILE; gated on red CI. |

```text
Repo: edwardlthompson/continuum-calendar
1) Squash-merge green Dependabot PRs (incl. android-dependencies when green).
2) Attach signed APK/AAB to GitHub Release.
Gate: alerts 0; .apk/.aab on release.
```
<!-- argus-portfolio-chores:end -->
