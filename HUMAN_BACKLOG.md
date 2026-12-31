# Human Backlog

> Items automation attempted during autonomous `/build` but could not complete. BUILD_PLAN rows stay open until a human finishes them.

| Deferred | Sprint | Owner | Task | Reason |
|----------|--------|-------|------|--------|
| 2026-11-16 | Sprint KMP leftovers | HUMAN | macOS: iOS framework link / signing when ready to ship CMP iOS | No automation rule for HUMAN task in sprint Sprint KMP leftovers |
| 2026-12-30 (paused by owner) | Sprint KMP leftovers | HUMAN | Paused on request; stays in backlog until a Mac and signing credentials are available | Owner paused the iOS item 2026-12-30 |
| 2026-12-30 | Dependencies (P2) | HUMAN | Items 3 and 7: smoke the Android app on Android 18 Beta 2 (API 38, DP21.261204.009). Check background-service memory, main-thread MessageQueue assumptions, and share/capture intents that rely on implicit URI grants | Needs a Windows restart so the Hypervisor driver loads for the `android18-beta2` AVD (`HypervisorPresent=False`). Partial only: debug APK installed and launched on the Android 17 phone (CPH2655), which is not a Beta 2 run |
| 2026-12-30 | Staged work queue (News Bot inbox) | HUMAN | Item 12: evaluate Android 17 `AppFunctions` for on-device assistant read/create agenda intents | Decision needed to add `androidx.appfunctions`. Requires online Gradle resolution, then a device check on the Android 17 phone (CPH2655) |
| 2026-12-30 | News Bot To-Dos (P3) | HUMAN | Item 14: take Tauri `2.13.2` | Not on the crates.io index yet (latest reachable 2.11.3). Retry with `cargo info tauri@2.13.2`; do not take it from git |
| 2026-12-30 | Staged work queue (News Bot inbox) | HUMAN | Item 15: lock-screen shortcut for today's agenda / add-event on Android 18 | Needs Android 18 Beta 2 (lock-screen shortcut APIs not final). The `android18-beta2` AVD cannot boot until the PC restarts |
| 2026-12-30 | Desktop OAuth token vault (P1) | HUMAN | Linux (Secret Service) and macOS (Keychain) paths of `token_vault.rs`: run on native hosts | Code paths exist (`keychain1:` marker, `secret-tool` / `/usr/bin/security`), but they were only unit-tested on Windows. Needs a Linux desktop session with a running Secret Service and a Mac, then sign in and confirm tokens are sealed and migrate from plaintext |
| 2026-12-30 | Installer & Auto-Updater (P2) | HUMAN | Linux `.deb` and macOS `.app` updater bundles | Blocked on a real minisign signing key and a Tauri update manifest endpoint (GitHub releases API is not a manifest). Needs a Linux build host and a Mac to produce and verify the bundles |
| 2026-12-30 | Sprint KMP leftovers | HUMAN | macOS: iOS app signing and device run | Duplicate of the paused iOS row above; kept here so the Mac-only work stays together. Needs a Mac and signing credentials |
