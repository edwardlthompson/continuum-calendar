# News Inbox

Auto-collected inbox of news, upstream updates, security fixes, and ideas relevant to this repo, appended daily by News Bot.
A Cursor planning agent should review these items and fold the useful ones into BUILD_PLAN; entries are append-only, newest at the bottom.


## 2026-11-13

**News and updates**

- Rust 1.100.0: Cargo gains `cargo::unused_dependencies` lint and dependency cooldowns (minimum publish age); Windows `CommandExt::show_window` stabilized. [source](https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/)
- Kotlin 2.5.0-RC released (fixes a reified Enum<T> inference regression); Gradle 9.9.1 / 8.14.7 patch releases. [source](https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC)

**Tasks for the planning agent**

- [ ] Bump Tauri toolchain to Rust 1.100 and enable dependency cooldown — Supply-chain hardening for the desktop app. Label: `[AGENT]` · Priority: P3 · https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/
- [ ] Plan Kotlin upgrade path (2.3 -> 2.5) and Gradle 9.9.1 — Android side is two minors behind the incoming 2.5. Label: `[AGENT]` · Priority: P3 · https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC

## 2026-11-14

**News and updates**

- wfx-loot campaign pushed a CI secret stealer into 17,000+ public repos using stolen GitHub credentials since Nov 10; an npm postinstall hook slipped past GitHub's workflow hold. IOCs: wfx-docs branch, .ci-xxxxxx.sh files, build-audit-*.yml workflows. [source](https://blog.gitguardian.com/wfx-loot-a-ci-secret-stealer-pushed-with-stolen-github-credentials/)

**Tasks for the planning agent**

- [x] Audit the repo for wfx-loot IOCs — Checks for the wfx-docs branch/PR, .ci-*.sh files, build-audit-*.yml workflows and new npm lifecycle hooks, since the campaign steals CI secrets and Cursor credentials. Label: `[AGENT]` · Priority: P1 · https://blog.gitguardian.com/wfx-loot-a-ci-secret-stealer-pushed-with-stolen-github-credentials/ (synced to BUILD_PLAN)

## 2026-12-09

**News and updates**

- Node.js security releases on 9 December 2026: [22.24.0](https://nodejs.org/en/blog/release/v22.24.0), [24.24.0](https://nodejs.org/en/blog/release/v24.24.0), and [26.15.0](https://nodejs.org/en/blog/release/v26.15.0). Advisory: [December 9, 2026 Security Releases](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases). High: HTTP/2 `respondWithFD` use-after-free (CVE-2026-143941), TLS client-certificate `authorized` left true after renegotiation (CVE-2026-143942), bracketed IPv6 literals skipping IP SANs (CVE-2026-143943), and a PEM public-key parse that can block the event loop (CVE-2026-143948). Lines 22, 24, and 26 are affected. Node 20 is not in this advisory.
- Vite [8.4.2](https://github.com/vitejs/vite/releases/tag/v8.4.2) (8 December 2026) is a patch in the 8.4 line: devtools 0.9 is an allowed peer, dependency bumps, and a Svelte `#snippet` scan fix. Not a security advisory. Repos on `^8.3` can take it without a major bump.

**Tasks for the planning agent**

- [ ] Pin CI Node (node-version "22") to 22.24.0 for the 9 December 2026 Node.js security release (high: CVE-2026-143941, CVE-2026-143942, CVE-2026-143943, CVE-2026-143948). — Label: [AGENT][LOCAL] · Priority: P1 · https://nodejs.org/en/blog/vulnerability/december-2026-security-releases
- [ ] Refresh the lockfile so Vite resolves 8.4.2 inside the existing ^8.3 range. — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/vitejs/vite/releases/tag/v8.4.2

## 2026-12-10

**News and updates**

- GitHub secret scanning for Actions workflow logs became generally available on 8 December 2026 ([changelog](https://github.blog/changelog/2026-12-08-secret-scanning-alerts-for-github-actions-workflow-logs/)). It is off by default, only for GitHub Enterprise Cloud with Secret Protection or Advanced Security, and free scanning on public repositories does not include workflow logs. No task: these public repos are outside that product.
- GitHub turned the inactive-repository Dependabot pause on for real on 8 December 2026 ([changelog](https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/)). Alerts are archived, not deleted, after a year without a push, tag, or similar activity. A new push or a manual restore turns them back on.

**Tasks for the planning agent**

- [ ] If this GitHub repository had no push, tag, or other activity in the past year, restore the archived Dependabot alerts or push so scanning stays on. — Label: [HUMAN] · Priority: P3 · https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/

## 2026-12-11

**News and updates**

- The Android Security Bulletin for December 2026 was published 7 December and updated 9 December ([bulletin](https://source.android.com/docs/security/bulletin/2026/2026-12-01)). Patch level 2026-12-05 covers it. The most severe issue is a critical paired-device elevation of privilege in System (CVE-2026-55268) on Android 16 and 17. This is a device image, not a library in the app, so there is no dependency version to bump.

**Tasks for the planning agent**

- None.

## 2026-12-11

**News and updates**

- Gradle [9.9.4](https://docs.gradle.org/9.9.4/release-notes.html) and [8.14.9](https://docs.gradle.org/8.14.9/release-notes.html) (10 December 2026) fix a Critical (9.3) code-injection bug in Kotlin DSL plugin accessors and a High (8.9) bug where `includeModule` treated module names as regular expressions. Both also update bundled Apache Commons Codec, Apache MINA SSHD, and dd-plist. This repo's wrapper is 9.7.1 in kmp, 9.9.0 in examples/android, and 9.6.1 in apps/mobile. The target on this line is 9.9.4 for kmp, examples/android, and apps/mobile. ([notes](https://docs.gradle.org/9.9.4/release-notes.html))

**Tasks for the planning agent**

- [ ] Bump the Gradle wrapper from 9.7.1, 9.9.0, and 9.6.1 to 9.9.4 (kmp, examples/android, and apps/mobile). 9.9.4 fixes the Critical Kotlin DSL plugin-accessor code injection and the High includeModule regex filter. — Label: [AGENT][LOCAL] · Priority: P1 · https://docs.gradle.org/9.9.4/release-notes.html

## 2026-12-12

**News and updates**

- Vite [CVE-2026-140097](https://www.cve.org/CVERecord?id=CVE-2026-140097) ([GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)) was added to the CISA known-exploited list on 11 December 2026. A dev server that is exposed with `--host` or `server.host` can be made to read local files and run code. Production builds that are not that dev server are outside the advisory. The fix shipped earlier: 6.4.6 on 9 November, and 7.3.8, 8.1.7, 8.2.5, and 8.3.7 on the other lines. The CVE record is dated 30 November. 8.4.x is not in the affected ranges. examples/node is locked at 8.3.6 and apps/desktop at 8.3.3. The root lock and examples/web are already 8.3.8. The patch on the 8.3 line is 8.3.7.

**Tasks for the planning agent**

- [ ] Raise locked vite from 8.3.6 and 8.3.3 to 8.3.7 (examples/node at 8.3.6 and apps/desktop at 8.3.3). 8.3.7 is the patched release for CVE-2026-140097 on that line. The bug is the dev server only, and only when it is exposed with --host or server.host. — Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7


## 2026-12-13

**News and updates**

- RustSec published `serde_json` advisories ([RUSTSEC-2026-0649 / 0650 / 0659](https://rustsec.org/advisories/), 7–8 December 2026) covering untrusted-input stack overflow and deserialization edge cases. `apps/desktop/src-tauri/Cargo.toml` depends on `serde_json = "1.0"`; audit `apps/desktop/src-tauri/Cargo.lock` and update to a patched `serde_json` release if affected.

**Product, competitor & hardware inspiration**

- Proton Calendar's next-gen offline-first rebuild (Nov–Dec 2026, [Proton](https://proton.me/calendar)) added relative countdown indicators ("starts in 22m"), one-tap open event location in preferred maps apps (e.g., Organic Maps / OsmAnd), and a hide-weekends toggle on wide views.
- Android 17 `AppFunctions` ([Android Developers](https://android-developers.googleblog.com/)) lets apps expose local on-device MCP actions to assistants without cloud relays — strong fit for local agenda queries and quick event creation.

**Tasks for the planning agent**

- [ ] Audit `apps/desktop/src-tauri/Cargo.lock` against `RUSTSEC-2026-0649` / `0650` / `0659` (`serde_json`) and update to a patched `serde_json` release if affected. — Label: [AGENT][LOCAL] · Priority: P1 · https://rustsec.org/advisories/
- [ ] Add relative countdown indicators for upcoming events, one-tap open-location in preferred maps app, and a hide-weekends view toggle inspired by Proton Calendar's offline-first UX. — Label: [AGENT][LOCAL] · Priority: P3 · https://proton.me/calendar
- [ ] Evaluate exposing local read/create agenda intents via Android 17 `AppFunctions` so on-device assistants can query Continuum Calendar without cloud relays. — Label: [AGENT][LOCAL] · Priority: P3 · https://android-developers.googleblog.com/

## 2026-12-14

**News and updates**

- Proton Calendar's next-gen offline-first rebuild added relative countdown indicators ("starts in 22m"), one-tap open event location in preferred maps apps (e.g., Organic Maps / OsmAnd), and a hide-weekends toggle on wide views ([Proton](https://proton.me/calendar)). Event invitations now support up to 100 participants with E2E encryption.
- Android 17 `AppFunctions` ([Android Developers](https://android-developers.googleblog.com/)) lets apps expose local on-device MCP actions to assistants without cloud relays — strong fit for local agenda queries and quick event creation.
- Android 18 Beta 1 ([release notes](https://developer.android.com/about/versions/18/release-notes), 3 December 2026) expands lock-screen app shortcuts beyond two slots and adds unified lock-screen wallpaper editor.
- pnpm 13 Alpha 0 ([release](https://github.com/pnpm/pnpm/releases/tag/v13.0.0-alpha.0), 11 December 2026) introduces global virtual store and `v13` lockfile format.
- Tauri [v2.13.1](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.1) (12 December 2026) fixes MSI installer registry writes and seals `IsMenuItem`. MSRV raised to 1.92.
- Thunderbird 162.0 ([release notes](https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/), 8 December 2026) adds Microsoft Graph account support and delegated shared mailboxes. Team designing new Android calendar for 2027.

**Tasks for the planning agent**

- [ ] Add relative countdown indicators for upcoming events, one-tap open-location in preferred maps app, and a hide-weekends view toggle inspired by Proton Calendar's offline-first UX. — Label: [AGENT][LOCAL] · Priority: P3 · https://proton.me/calendar
- [ ] Evaluate exposing local read/create agenda intents via Android 17 `AppFunctions` so on-device assistants can query Continuum Calendar without cloud relays. — Label: [AGENT][LOCAL] · Priority: P3 · https://android-developers.googleblog.com/
- [ ] Pin Tauri to `2.13.1` in desktop Tauri configs and rebuild. — Label: [AGENT][LOCAL] · Priority: P2 · https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.1
- [ ] Evaluate pnpm 13 Alpha migration path. — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/pnpm/pnpm/releases/tag/v13.0.0-alpha.0
- [ ] Evaluate Thunderbird 162's Microsoft Graph support for calendar sync connector planning. — Label: [HUMAN] · Priority: P3 · https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/

## 2026-12-15

**Security & stack updates**

- **P1 (carry-over, released 9 Dec — just outside the 3-day window):** Node.js security release fixes 17 CVEs, including CVE-2026-143941 (HTTP/2 use-after-free; one reset frame can crash `respondWithFD()` servers). Upgrade to **26.15.0 / 24.24.0 / 22.24.0** ([advisory](https://nodejs.org/blog/vulnerability/december-2026-security-releases)).
- **P2:** Go 1.27.5 / 1.26.12 (8 Dec) ship 6 security fixes, incl. CVE-2026-97044 and CVE-2026-97049. `examples/go/go.mod` still declares `go 1.22`. Move the toolchain to go1.27.5 (or the 1.26.12 line) ([release notes](https://go.dev/doc/devel/release#go1.27.5)).

**Tasks for the planning agent**

- [ ] Upgrade Node.js runtime and CI images to 26.15.0 / 24.24.0 / 22.24.0 (Dec 9 security release, incl. CVE-2026-143941 HTTP/2 UAF) — Label: [AGENT][LOCAL] · Priority: P1 · https://nodejs.org/blog/vulnerability/december-2026-security-releases
- [ ] Bump Go toolchain in examples/go/go.mod to go1.27.5 (or 1.26.12 line) per Dec 8 security release — Label: [AGENT][LOCAL] · Priority: P2 · https://go.dev/doc/devel/release#go1.27.5


## 2026-12-16

**Security & stack updates**

- Sweep window 13–16 Dec: no new CVEs or advisories found for the repo's declared stack beyond items already tracked (Node.js 26.15.0 / 24.24.0 / 22.24.0 from Dec 9; Gradle 9.9.4 / Kotlin DSL accessor advisory GRADLE-2026-0014; Vite CVE-2026-140097 patch lines).
- Tauri 2.13.1 (Dec 12) is a Windows release-build fix. Relevant only to repos using Tauri; see below.

**Product, competitor & hardware inspiration**

- No new competitor items this window that were verified by search. Undated Start11 / Fences updates were not added.

**Tasks for the planning agent**

- No new actionable items from this sweep beyond the carry-over rows already in BUILD_PLAN.

## 2026-12-20

**Security & stack updates**
- Node.js [26.15.1](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability) (17 December 2026) fixes critical CVE-2026-143945, a V8 JSON.parse memory corruption that affects every Node 26 release through 26.15.0. Catching the SyntaxError does not help. The project reproduced a crash and remote code execution against 26.15.0. Node 22 and Node 24 are not affected. This repo is pinned to 22 or 24, so leave that pin. Do not move it to 26.15.0.

- Android 18 Beta 2 ([release notes](https://developer.android.com/about/versions/18/release-notes), 17 December 2026, build DP21.261204.009, API 38, security patch 2026-12-05) is a bug-fix beta. It fixes a Pixel Launcher crash when moving a newly installed icon, notification-shade reply truncation while media controls are showing, a lock-screen crash, and app-bubble taps that froze the device. The behavior changes to watch are still the Beta 1 items from 3 December: soft memory limits for background services, a lock-free MessageQueue, and implicit URI grants that stop being added automatically once an app targets API 38. The notes page was updated 18 December and still says Beta 1 in the body text; the table at the top is the Beta 2 release.

**Product, competitor & hardware inspiration**

- Google Calendar on the web can temporarily show another time zone without changing the primary zone ([Workspace recap](https://workspaceupdates.googleblog.com/2026/12/), 18 December 2026).
- The Android 18 Beta lock screen can now host **any app or app shortcut** (long-press lock screen → Customize lock screen → Shortcuts → Add new), not just the stock two slots ([Droid Life, 18 December 2026](https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/)). Relevant to the Android calendar if a "today's agenda" or "add event" lock-screen shortcut is wanted.

**Tasks for the planning agent**
- [ ] Do not move this repo to Node.js 26.15.0. CVE-2026-143945 is fixed in 26.15.1, and Node 22 and 24 are not affected. Keep the current 22/24 pin. — Label: [AGENT][LOCAL] · Priority: P2 · https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability

- [ ] Add a temporary time-zone view that does not change the calendar's saved zone. — Label: [AGENT][LOCAL] · Priority: P3 · https://workspaceupdates.googleblog.com/2026/12/
- [ ] Offer a lock-screen shortcut for today's agenda (or add-event), now that Android 18 lets users pin any app shortcut to the lock screen. — Label: [AGENT][LOCAL] · Priority: P3 · https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/
- [ ] Smoke the Android app on Android 18 Beta 2 (API 38, build DP21.261204.009). Beta 2 is mostly fixes. Check background-service memory, main-thread MessageQueue assumptions, and share or capture intents that rely on an implicit URI grant. — Label: [AGENT][LOCAL] · Priority: P2 · https://developer.android.com/about/versions/18/release-notes


## 2026-12-21

**Security & stack updates**
- GitHub Actions advisory [GHSA-r4rr-x8p7-qv2x](https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x) (14 December 2026, High): vulnerable `github/codeql-action` releases expose registry and external-repository tokens through later job steps, debug artifacts, and the Actions cache. Affected `>= 4.0.0 < 4.39.7` and `< 3.39.7`; patched `4.39.7` / `3.39.7`. This repo keeps `github/codeql-action@v4` pins (`.github/workflows/codeql.yml`); a floating `@v4` resolves to the newest v4, so it picks up 4.39.7, but pinning `@v4.39.7` (or a SHA) is deterministic. Do not chase the `vcodeql-bundle-*` mis-tag.
- Tauri [2.13.2](https://v2.tauri.app/release/) (December 2026): fixes a deadlock when a background thread calls `Manager::get_focused_window` while the main thread reads the window list, a custom-NSIS compile error, and Windows-sidecar name checking; delivers JSON channel messages < 64 KiB via `eval`. Patch-level follow-up to the 2.13.1 pin already tracked here.

**Tasks for the planning agent**
- [ ] Pin `github/codeql-action` `@v4` → `@v4.39.7` across `.github/workflows/` to close GHSA-r4rr-x8p7-qv2x (High). — Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x
- [ ] Take Tauri `2.13.2` (not 2.13.1) when landing the pending Tauri pin — it adds the focused-window deadlock fix on top of the 2.13.1 MSI/`IsMenuItem` fixes. — Label: [AGENT][LOCAL] · Priority: P2 · https://v2.tauri.app/release/

## 2026-12-22

**Security & stack updates**
- Vite [8.4.5](https://github.com/vitejs/vite/releases/tag/v8.4.5) (21 December 2026) is a patch release (rolldown/dependency bumps; watch-error and licence-lookup fixes). It carries no new advisory — the CVE-2026-140097 dev-server RCE was already patched on the 8.3 line at 8.3.7, so the `^8.3.8` pins in `apps/desktop` and `examples/web` are already clear. Optional patch bump only.

**Product, competitor & hardware inspiration**
- Obsidian [1.16.2 Desktop](https://obsidian.md/changelog/2026-12-21-desktop-v1.16.2/) (21 December 2026) lets you pin commands and jump to their hotkeys straight from the Command palette, and opens/edits large Markdown tables much faster. Outside the calendar domain, but a clean reference for a keyboard-first command palette if one is ever added.

**Tasks for the planning agent**
- [ ] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch release, no advisory; 8.3.8 already clears CVE-2026-140097). — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/vitejs/vite/releases/tag/v8.4.5
