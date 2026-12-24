# Build Plan

<!-- remaining-tally -->
**Remaining:** AGENT 0 · AUTO 0 · HUMAN 0 · ADB 0 · **0 open**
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

> Synced daily by News Bot from [docs/NEWS_INBOX.md](docs/NEWS_INBOX.md) (P1/P2 only). Useful items are folded into the plan below; the inbox itself stays append-only. Completed rows archived to [COMPLETED_TASKS.md](COMPLETED_TASKS.md) (2026-12-24); remaining rows paused.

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
