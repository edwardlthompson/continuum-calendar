# Build Plan

<!-- remaining-tally -->
**Remaining:** AGENT 7 · AUTO 0 · HUMAN 10 · ADB 0 · **17 open**
<!-- /remaining-tally -->

Finished: [COMPLETED_TASKS.md](COMPLETED_TASKS.md) · Ship: [docs/HUMAN_REMAINING.md](docs/HUMAN_REMAINING.md) · Backlog: [HUMAN_BACKLOG.md](HUMAN_BACKLOG.md)

[AGENT] code · [HUMAN] you · [ADB] device · [AUTO] CI · 🔲 open · ✅ archive · ❌ blocked · 🔶 partial (gap) · ⏸ deferred (gap)

## Do now

### Sprint KMP leftovers

<!-- parallel_exception: human-only iOS signing leftover; no AGENT parallel rows -->

1. 🔲 [HUMAN] macOS: iOS framework link / signing when ready to ship CMP iOS

### Parallel

| ID | Owner | Scope | Status |
|----|-------|-------|--------|
| — | — | none | — |

## News inbox (synced)

> Synced daily by News Bot from [docs/NEWS_INBOX.md](docs/NEWS_INBOX.md) (P1/P2 only). Useful items are folded into the plan below; the inbox itself stays append-only.

## Security & Dependencies (P1)

> Critical security fixes and dependency updates requiring immediate attention. Do these first.

> ✅ Items 2-9 (CodeQL pin, Node 22.24.0 pin, Gradle 9.9.4, Vite 8.3.7, serde_json audit, cookie bump, Tauri 2.13.1, Go toolchain) archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md).

## Dependencies (P2)

> Important but non-critical dependency updates.

### Node.js Version Guardrail

3. ⏸ [AGENT] Smoke the Android app on Android 18 Beta 2 (API 38, build DP21.261204.009). Beta 2 is mostly fixes. Check background-service memory, main-thread MessageQueue assumptions, and share or capture intents that rely on an implicit URI grant — https://developer.android.com/about/versions/18/release-notes

### Node.js Version Guardrail

## Dependency Hygiene (P2)

> Agent-fixable Dependabot alerts; non-critical. Bump the lockfile locally, confirm the project test command passes, and the alert clears once the change merges.

## Feature Enhancements (P3)

> Nice-to-have features and improvements. Ship after P1/P2 work.

9. ✅ [AGENT] Add relative countdown indicators for upcoming events, one-tap open-location in preferred maps app, and a hide-weekends view toggle inspired by Proton Calendar's offline-first UX — https://proton.me/calendar
10. ✅ [AGENT] Evaluate exposing local read/create agenda intents via Android 17 `AppFunctions` so on-device assistants can query Continuum Calendar without cloud relays — https://android-developers.googleblog.com/
11. ✅ [AGENT] Add a temporary time-zone view that does not change the calendar's saved zone — https://workspaceupdates.googleblog.com/2026/12/

### News Bot To-Dos (folded from NEWS_INBOX.md)

12. 🔲 [AGENT] Offer a lock-screen shortcut for today's agenda (or add-event), now that Android 18 lets users pin any app shortcut to the lock screen — https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/
13. 🔲 [AGENT] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch release, no advisory; 8.3.8 already clears CVE-2026-140097) — https://github.com/vitejs/vite/releases/tag/v8.4.5
14. 🔲 [AGENT] Evaluate pnpm 13 Alpha migration path (global virtual store, v13 lockfile format) — https://github.com/pnpm/pnpm/releases/tag/v13.0.0-alpha.0
15. 🔲 [AGENT] Take Tauri `2.13.2` (not 2.13.1) when landing the pending Tauri pin — adds focused-window deadlock fix on top of 2.13.1 MSI/`IsMenuItem` fixes — https://v2.tauri.app/release/
16. 🔲 [HUMAN] Evaluate Thunderbird 162's Microsoft Graph support for calendar sync connector planning — https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/
17. 🔲 [AGENT] Do not move this repo to Node.js 26.15.0. CVE-2026-143945 is fixed in 26.15.1, and Node 22 and 24 are not affected. Keep the current 22/24 pin — https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability

## Human Actions Required

> Items requiring your review, merge decision, or GitHub configuration.

### GitHub PR Reviews (Dependabot)

14. 🔲 [HUMAN] Review, then merge or close PR #119 (`dependabot/npm_and_yarn/examples/web/multi-f72a9a7814`): chore(deps): Bump glob and @lhci/cli in /examples/web
15. 🔲 [HUMAN] Review, then merge or close PR #118 (`dependabot/gradle/examples/android/android-dependencies-177a83fcf5`): chore(deps): Bump the android-dependencies group across 1 directory with 4 updates
16. 🔲 [HUMAN] Review, then merge or close PR #117 (`dependabot/npm_and_yarn/examples/web/web-dependencies-da01b29a69`): chore(deps-dev): Bump the web-dependencies group across 1 directory with 7 updates
17. 🔲 [HUMAN] Review, then merge or close PR #116 (`dependabot/npm_and_yarn/examples/web/minimatch-11.0.10`): chore(deps): Bump minimatch from 11.0.8 to 11.0.10 in /examples/web
18. 🔲 [HUMAN] Review, then merge or close PR #115 (`dependabot/npm_and_yarn/examples/node/node-dependencies-c35592b96f`): chore(deps): Bump the node-dependencies group across 1 directory with 8 updates
19. 🔲 [HUMAN] Review, then merge or close PR #113 (`dependabot/github_actions/github-actions-bd4092012c`): chore(deps): Bump the github-actions group across 1 directory with 4 updates
20. 🔲 [HUMAN] Review, then merge or close PR #111 (`dependabot/bundler/apps/mobile/addressable-2.10.0`): chore(deps): Bump addressable from 2.9.1 to 2.10.0 in /apps/mobile
21. 🔲 [HUMAN] Review, then merge or close PR #110 (`dependabot/cargo/apps/desktop/src-tauri/cookie-0.18.3`): chore(deps): Bump cookie from 0.18.2 to 0.18.3 in /apps/desktop/src-tauri

### Google OAuth Verification

22. 🔲 [HUMAN] Complete Google OAuth CASA Tier 2 verification: fill in privacy policy URL and homepage URL in `docs/GOOGLE_VERIFICATION.md`, record a demo video covering calendar.events and drive.appdata scopes, and submit for review — see `docs/GOOGLE_VERIFICATION.md` for the checklist and BYO client ID instructions for testers

### Repository Maintenance

23. 🔲 [HUMAN] If this GitHub repository had no push, tag, or other activity in the past year, restore the archived Dependabot alerts or push so scanning stays on — https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/

### Repository Maintenance

24. 🔲 [HUMAN] If this GitHub repository had no push, tag, or other activity in the past year, restore the archived Dependabot alerts or push so scanning stays on — https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/

## AUTO

Monday crons + Dependabot. Deferred: glib in desktop Cargo.lock (stay off GTK4).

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