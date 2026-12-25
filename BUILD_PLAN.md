# Build Plan

<!-- remaining-tally -->
**Remaining:** AGENT 13 · AUTO 0 · HUMAN 3 · ADB 0 · **16 open**
<!-- /remaining-tally -->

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

1. 🔲 [AGENT] Audit CI workflows for `pull_request_target` jobs that run unmerged fork-PR code (the Miasma pattern) and convert to `pull_request` + explicit approval gates where found — https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html

### P2 — dependencies & platform

2. 🔲 [HUMAN] Decide Android developer verification before January 2027: register package name + signing-key SHA-256 in an Android Developer Console, or add an "advanced flow" sideload note to the README — https://developer.android.com/blog/posts/android-developer-verification-2027
3. 🔲 [AGENT] Plan the Tauri 2.11.3 → 2.14.x migration; confirm no plugin or custom-runtime code pattern-matches the removed `WebviewMessage` / `ApplicationMessage` / `EventLoopWindowTargetMessage` enums before bumping — https://v2.tauri.app/release/tauri-runtime-wry/

### P3 — features & hygiene

4. 🔲 [AGENT] Bump the Tauri toolchain to Rust 1.100 and enable Cargo dependency cooldown — https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/
5. 🔲 [AGENT] Plan the Android-side Kotlin 2.3 → 2.5 upgrade path alongside the kmp/ Compose row — https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC
6. 🔲 [AGENT] With the kmp/ Kotlin 2.5 upgrade, raise AGP 8.7.3 → 8.8.2 and plan the later AGP 9 move (`androidTarget` → `android`) — https://kotlinlang.org/docs/whatsnew25.html
7. 🔲 [AGENT] With the kmp/ Compose/Kotlin upgrade, bump kotlinx-serialization 1.7.3 → 1.13.0 and apps/mobile Kotlin 2.3.10 → 2.4.20 — https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/
8. 🔲 [AGENT] Refresh the lockfile so Vite resolves 8.4.2 inside the existing `^8.3` range — https://github.com/vitejs/vite/releases/tag/v8.4.2
9. 🔲 [AGENT] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch, no advisory) — https://github.com/vitejs/vite/releases/tag/v8.4.5
10. 🔲 [HUMAN] If this repo had no push/tag in the past year, restore the archived Dependabot alerts (or push) so scanning stays on — https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/
11. 🔲 [AGENT] Add relative countdown indicators, one-tap open-in-maps, and a hide-weekends toggle (Proton Calendar UX) — https://proton.me/calendar
12. 🔲 [AGENT] Evaluate Android 17 `AppFunctions` local read/create agenda intents for on-device assistants — https://android-developers.googleblog.com/
13. 🔲 [HUMAN] Evaluate Thunderbird 162 Microsoft Graph support for calendar-sync connector planning — https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/
14. 🔲 [AGENT] Add a temporary time-zone view that does not change the saved calendar zone — https://workspaceupdates.googleblog.com/2026/12/
15. 🔲 [AGENT] Offer a lock-screen shortcut for today's agenda / add-event on Android 18 — https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/
16. 🔲 [AGENT] Borrow Obsidian 1.16.2 searchable-menu / command-pin UX and one-tap Android widget capture for new-item flows — https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/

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

## News Bot to-dos (2026-12-23)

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

<!-- argus-android-release-sprint:begin -->
### Sprint 55 — Ship Android GitHub Release

<!-- parallel_exception: single Android release task; no parallel agent rows -->

Numbered rows so child `/build` (parse_board_queue) picks them up. **Not** under Archive lanes.

1. ⏸ [AGENT] Cut/update GitHub Release with signed Android APK/AAB — scope: examples/android/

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
1. ⏸ [AGENT] Audit the repo for wfx-loot IOCs — scope: check for the wfx-docs branch/PR, .ci-*.sh files, build-audit-*.yml workflows and new npm lifecycle hooks, since the campaign steals CI secrets and Cursor credentials (news P1, 2026-11-14) https://blog.gitguardian.com/wfx-loot-a-ci-secret-stealer-pushed-with-stolen-github-credentials/
2. ⏸ [AGENT] Plan a Compose Multiplatform upgrade from 1.7.3 to 1.13.0 (stable Dec 1) together with Kotlin 2.1.21 → 2.4.20+ (CMP 1.13 needs Kotlin 2.4.x; check the desktop distributable now that JRE fonts are stripped by default) — scope: kmp/ (news P2, 2026-11-18; retargeted 2026-12-02 from 1.13.0-rc01) https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.13.0
3. ⏸ [AGENT] Bump the Gradle wrapper 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.0 (examples/android) → 9.9.2 and commit the regenerated wrapper jar and distributionSha256Sum (4 High security fixes: SFTP host keys, snapshot dependency verification, TestKit temp dir, daemon registry, also gets the 9.9.1 Critical version-catalog fix) — scope: apps/mobile/gradle/wrapper/,kmp/gradle/wrapper/,examples/android/gradle/wrapper/ (news P2, 2026-11-20) https://docs.gradle.org/9.9.2/release-notes.html
4. ⏸ [AGENT] Bump tauri 2.11.5 → 2.13.0 (crate + @tauri-apps/api/cli), enable the linux-ksni feature so the Linux tray left-click and remaining-today tooltip work, raise rust-version 1.77.2 → 1.92, and smoke the desktop app (tray on Mint Cinnamon); 2.13.0 also includes the High IPC channel-fetch ACL bypass fix that Dependabot can't see (GHSA-w28w-mhc8-qvjv); also add a cargo entry for apps/desktop/src-tauri to .github/dependabot.yml — scope: apps/desktop/src-tauri/,apps/desktop/package.json,.github/dependabot.yml (news P2, 2026-11-29) https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0
5. ⏸ [AGENT] Bump the Gradle wrapper 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.1 (examples/android) → 9.9.4 and commit the regenerated wrapper jar and distributionSha256Sum (Critical Kotlin DSL plugin-accessor code injection, High includeModule regex filter; supersedes the open 9.9.2/8.14.8 wrapper row) — scope: apps/mobile, kmp, examples/android (news P1, 2026-12-11) https://docs.gradle.org/9.9.4/release-notes.html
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
