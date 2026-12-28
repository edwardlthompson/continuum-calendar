# News Inbox

Auto-collected inbox of news, upstream updates, security fixes, and ideas relevant to this repo, appended daily by News Bot.
A Cursor planning agent should review these items and fold the useful ones into BUILD_PLAN; entries are append-only, newest at the bottom.

## 2026-11-13

**News and updates**

- Rust 1.100.0: Cargo gains `cargo::unused_dependencies` lint and dependency cooldowns (minimum publish age); Windows `CommandExt::show_window` stabilized. [source](https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/)
- Kotlin 2.5.0-RC released (fixes a reified Enum<T> inference regression); Gradle 9.9.1 / 8.14.7 patch releases. [source](https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC)

**Tasks for the planning agent**

- [ ] Bump Tauri toolchain to Rust 1.100 and enable dependency cooldown — Supply-chain hardening for the desktop app. Label: `[AGENT]` · Priority: P3 · https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/ (triaged 2026-12-27: open, P3 backlog. rust-version is 1.92; no cargo cooldown configured yet)
- [x] Plan Kotlin upgrade path (2.3 -> 2.5) and Gradle 9.9.1 — Android side is two minors behind the incoming 2.5. Label: `[AGENT]` · Priority: P3 · https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC (triaged 2026-12-27: superseded. kmp/ is already on Kotlin 2.5.0-RC and apps/mobile on 2.4.20; remaining work is in the Kotlin 2.5 smoke-test and AGP items)

## 2026-11-14

**News and updates**

- wfx-loot campaign pushed a CI secret stealer into 17,000+ public repos using stolen GitHub credentials since Nov 10; an npm postinstall hook slipped past GitHub's workflow hold. IOCs: wfx-docs branch, .ci-xxxxxx.sh files, build-audit-*.yml workflows. [source](https://blog.gitguardian.com/wfx-loot-a-ci-secret-stealer-pushed-with-stolen-github-credentials/)

**Tasks for the planning agent**

- [x] Audit the repo for wfx-loot IOCs — Checks for the wfx-docs branch/PR, .ci-*.sh files, build-audit-*.yml workflows and new npm lifecycle hooks, since the campaign steals CI secrets and Cursor credentials. Label: `[AGENT]` · Priority: P1 · https://blog.gitguardian.com/wfx-loot-a-ci-secret-stealer-pushed-with-stolen-github-credentials/ (synced to BUILD_PLAN)

## 2026-11-18

Catch-up for Nov 17–18 (the daily brief did not run those mornings).

**News and updates**

- Compose Multiplatform 1.13.0-rc01 is out (font-cache leak, popup/tooltip crash, iOS per-frame bitmap cost). This repo's KMP track is still on 1.7.3. [source](https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.13.0-rc01)

**Tasks for the planning agent**

- [x] Plan a Compose Multiplatform upgrade from 1.7.3 toward 1.13.0-rc01 — The parallel kmp/ track is several minors behind, and rc01 fixes a font-state leak and a popup disposal crash. Label: `[AGENT]` · Priority: P2 · https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.13.0-rc01 (synced to BUILD_PLAN)

## 2026-11-20

**News and updates**

- Gradle 9.9.2 and 8.14.8 (Nov 19) fix four High-severity build-tool bugs: SFTP repositories didn't verify host keys, transitive snapshot dependencies skipped dependency verification, TestKit used a predictable temp directory, and the daemon registry was briefly readable by other local users. 9.9.2 also fixes a 9.9.0 plugin-resolution regression with registries that answer 401. Wrappers older than 9.9.1/8.14.7 also miss the earlier Critical fix (version-catalog values run as code). [9.9.2 notes](https://docs.gradle.org/9.9.2/release-notes.html) · [8.14.8 notes](https://docs.gradle.org/8.14.8/release-notes.html)
- Android developer verification goes global from January 2027 and will cover all install sources on certified devices: it starts with Play and six other distributors, then expands country by country over several months. Developers who ship only outside Play are told to create an Android Developer Console account and register package names plus signing-key SHA-256 fingerprints (a new open-source guide covers re-signing repos such as F-Droid). Unregistered apps stay installable only through a one-time "advanced flow" on each device; hobbyist accounts now allow 50 devices. F-Droid publicly opposes the scheme. [Android blog](https://developer.android.com/blog/posts/android-developer-verification-2027) · [open-source registration guide](https://developer.android.com/developer-verification/guides/open-source-app-registration) · [F-Droid open letter](https://f-droid.org/2026/02/24/open-letter-opposing-developer-verification.html)
- Tauri GHSA-w28w-mhc8-qvjv (High, Sep 26): in tauri ≤2.11.5 the internal channel-fetch IPC command skips the ACL check and serves queued large channel responses by a sequential id, so any WebView that can call invoke can read (and drain) payloads meant for another WebView. Fixed in 2.11.6 (latest 2.12.7). It's a repository-only advisory missing from the Global Advisory DB, so Dependabot raises no alert. This repo's Cargo.lock resolves tauri 2.11.5; exposure is low because the app loads only its own local UI in one webview. [advisory](https://github.com/tauri-apps/tauri/security/advisories/GHSA-w28w-mhc8-qvjv) This repo's dependabot.yml also has no cargo entry for apps/desktop/src-tauri.

**Tasks for the planning agent**

- [x] Bump the Gradle wrapper 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.0 (examples/android) to 9.9.2 and commit the regenerated wrapper jar and distributionSha256Sum — the patch fixes four High build-tool vulnerabilities (SFTP host keys, snapshot dependency verification, TestKit temp dir, daemon registry). It also picks up the 9.3 Critical version-catalog code-execution fix this wrapper lacks. Run ./gradlew wrapper --gradle-version=<ver> in each wrapper (apps/mobile/gradle/wrapper/, kmp/gradle/wrapper/, examples/android/gradle/wrapper/). Label: `[AGENT]` · Priority: P2 · https://docs.gradle.org/9.9.2/release-notes.html (synced to BUILD_PLAN)
- [ ] Decide whether to verify your identity and register this app with Google before January 2027 — if yes, create an Android Developer Console account and register the package name(s) with the SHA-256 of the GitHub Releases signing key (plus F-Droid's key if F-Droid re-signs it); if no, add an "advanced flow" install note to the README. The app is sideloaded (GitHub Releases/Obtainium/F-Droid), exactly the installs the rollout gates, and this is a personal identity/policy call. Label: `[HUMAN]` · Priority: P2 · https://developer.android.com/blog/posts/android-developer-verification-2027 (inbox only: no /build-parsed human group on this board) (triaged 2026-12-27: [HUMAN] decision, awaiting Edward)
- [x] Bump tauri to 2.11.6 or later (latest 2.12.7) in apps/desktop/src-tauri Cargo.toml/Cargo.lock, smoke the desktop app, and add a cargo entry for apps/desktop/src-tauri to .github/dependabot.yml — the High-severity IPC ACL bypass affects the locked 2.11.5, and Dependabot can't see it (or any other Rust update here). Label: `[AGENT]` · Priority: P2 · https://github.com/tauri-apps/tauri/security/advisories/GHSA-w28w-mhc8-qvjv (synced to BUILD_PLAN)

## 2026-11-25

**News and updates**

- Better Stack compared the same desktop chat app built in GPUI (the Rust, GPU-drawn UI framework Discord is moving its desktop app to), Tauri, and Electron, looking at memory, app size, frame rate and CPU. Useful background if this repo is choosing or revisiting a desktop shell; I did not run their comparison. [GPUI](https://gpui.rs) · [Better Stack](https://www.youtube.com/shorts/PbNB0MHO0eA)

## 2026-11-26

**News and updates**

- Kotlin 2.5.0-RC2 (Nov 25) fixes Compose issues: a Kotlin/Native crash where a lambda SAM-converted to a `@Composable` fun interface got no restart group (KT-91414), a cross-module `@JvmField` composable-lambda NoSuchFieldError (KT-91591), and a `Float.fromBits` slowdown (KT-91549). Stable is still 2.4.21 and 2.5.0 final looks close, so this is a heads-up to test on a branch, not to ship. [2.5.0-RC2](https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC2) The kmp/ track pins Kotlin 2.1.21.
- Vite 8.4.0 (Nov 26) adds an opt-in `server.fs.strict: 'extended'` for wider dev-server file-access checks, plugin names in hook errors, worker chunks in the manifest, CSS preload retries and compressed wasm in preview. This repo is on `^8.3.x`, so Dependabot will bring it in; no action needed. [v8.4.0](https://github.com/vitejs/vite/releases/tag/v8.4.0) · [support policy](https://vite.dev/releases)
- Conductor moved its agent-workspace desktop app from Tauri to Electron (0.95.0, Nov 16; numbers posted Nov 24), keeping its Rust local server: workspaces open 71% faster, startup-to-render is 4.6x faster and RAM is 35% lower, while the download grew from about 200 MB to about 500 MB. A real-world counterpoint to "Tauri is always lighter": measure cold start and RAM on the real WebView (WebKitGTK on Linux, WebView2 on Windows) rather than assume. [Conductor 0.95.0](https://www.conductor.build/changelog/0.95.0-agents-that-manage-your-local-workspaces) · [X post](https://x.com/charlieholtz/status/2125351294965805147)

**Tasks for the planning agent**

- [ ] Smoke-test kmp/ on Kotlin 2.5.0-RC2 in a branch — The same K/N Compose fixes apply to the KMP track. Label: `[AGENT]` · Priority: P3 · https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC2 (triaged 2026-12-27: open, P3. kmp/ is on 2.5.0-RC, not RC2)

## 2026-11-28

**News and updates**

- Gradle [9.9.3](https://github.com/gradle/gradle/releases/tag/v9.9.3) (Nov 27) is a regression-only patch: 9.9.2 failed to start on Windows when GRADLE_USER_HOME sits on an ImDisk RAM disk ([gradle#39909](https://github.com/gradle/gradle/issues/39909)). No new security fixes; 9.9.2's four High fixes are still why the open wrapper-bump row is P2, and Gradle now recommends 9.9.3, so landing on it avoids a second bump. The board row is unchanged. [Release notes](https://docs.gradle.org/9.9.3/release-notes.html)

**Tasks for the planning agent**

- [x] Use Gradle 9.9.3 rather than 9.9.2 when doing the open wrapper bump — 9.9.3 has the same security fixes plus a Windows startup regression fix, so one bump covers both. Label: `[AGENT]` · Priority: P3 · https://github.com/gradle/gradle/releases/tag/v9.9.3 (BUILD_PLAN row left unchanged) (triaged 2026-12-27: superseded. All wrappers are on 9.9.4, which includes the 9.9.3 fixes)

## 2026-11-29

**News and updates**

- Tauri [2.13.0](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0) (Nov 28) adds an opt-in `linux-ksni` Cargo feature that moves the Linux tray from libappindicator to StatusNotifierItem over D-Bus, so left/middle-click events and tooltips finally work on Linux ([tray platform notes](https://github.com/tauri-apps/tauri/blob/dev/crates/tauri/src/tray/mod.rs)); it also raises the MSRV to Rust 1.92 and moves to wry 0.58 / gtk 0.19 (breaking only for direct GTK-crate users, which this repo is not). continuum-calendar's tray.rs opens the main window on `TrayIconEvent::Click { button: Left }` and sets a remaining-today tooltip that docs/PARITY_MATRIX.md promises on Linux, but on the .deb neither works today. The open lane row 4 (tauri 2.11.5 → 2.11.6+, GHSA-w28w-mhc8-qvjv) is retargeted to 2.13.0, which also includes that fix. [CLI 2.13.0](https://github.com/tauri-apps/tauri/releases/tag/tauri-cli-v2.13.0)

**Tasks for the planning agent**

- [x] Do the open tauri bump to 2.13.0 (crate plus @tauri-apps/api/cli), enable the `linux-ksni` feature, raise rust-version 1.77.2 → 1.92, and check tray left-click, tooltip and right-click menu on Mint Cinnamon — The tray code and PARITY_MATRIX assume Linux click and tooltip support that libappindicator never delivered, 2.13 is the first release where it can work, and it also covers GHSA-w28w-mhc8-qvjv. Label: `[AGENT]` · Priority: P2 · https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0 (synced to BUILD_PLAN: lane row 4 retargeted)

## 2026-12-02

**News and updates**

- Compose Multiplatform [1.13.0](https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.13.0) is stable (Dec 1, [Kotlin blog](https://blog.jetbrains.com/kotlin/2026/12/compose-multiplatform-1-13-0/)). It is built on Kotlin 2.4.20 (minimum 2.4.0 for Kotlin/Native and 2.4.20 for JS/Wasm), adds AppCDS/AOT for faster desktop startup, deletes the deprecated `compose.web.targets(...)` Gradle API, moves Skottie out of the core Skiko binary, and strips JRE fonts from desktop distributables by default. The kmp/ track is still on Compose Multiplatform 1.7.3 with Kotlin 2.1.21 (kmp/gradle/libs.versions.toml), so the upgrade also needs a Kotlin jump of three minors. The open 11-18 board row still points at 1.13.0-rc01, so it is retargeted in place to the stable release rather than duplicated.

**Tasks for the planning agent**

- [x] Retarget the open Compose Multiplatform row to 1.13.0 stable and plan it together with Kotlin 2.1.21 → 2.4.20+ for kmp/ (check JRE font stripping in the desktop distributable) — the board row points at a superseded RC, and 1.13 cannot be built with the current Kotlin. Label: `[AGENT]` · Priority: P2 · https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.13.0 (synced to BUILD_PLAN: lane row 2 retargeted)

## 2026-12-03

**News and updates**

- Kotlin [2.5.0](https://blog.jetbrains.com/kotlin/2026/12/kotlin-2-5-0-released/) is stable (Dec 2, [release](https://github.com/JetBrains/kotlin/releases/tag/v2.5.0)): Kotlin/Wasm goes Stable, Swift export is Beta, the JVM backend supports Java 28 and multiplatform libraries get a new publication format. Per [What's new in 2.5.0](https://kotlinlang.org/docs/whatsnew25.html), the minimum Android Gradle plugin is now 8.8.2, and using the Android Gradle plugin's Kotlin integration directly (kotlin-android, or `androidTarget` with `com.android.application`/`com.android.library` in KMP) is deprecated: KMP projects should move to AGP 9+, and library modules to Google's Android-KMP library plugin with `androidTarget` renamed to `android`. kmp/ is on Kotlin 2.1.21, AGP 8.7.3 and Compose Multiplatform 1.7.3 (kmp/gradle/libs.versions.toml), and continuum-ui, continuum-domain and continuum-platform all use `androidTarget()`. The latest Compose Multiplatform is always compatible with the latest Kotlin ([compatibility](https://kotlinlang.org/docs/multiplatform/compose-compatibility-and-versioning.html)), so the open Compose Multiplatform 1.13.0 row can go to 2.5.0 instead of 2.4.20 once AGP is raised; the earlier 2.5.0-RC2 trial-build task can now use the stable release.

**Tasks for the planning agent**

- [ ] If the Compose Multiplatform 1.13.0 upgrade goes to Kotlin 2.5.0, raise AGP from 8.7.3 to at least 8.8.2 in the same change and plan the later move to AGP 9 with Google's Android-KMP library plugin (`androidTarget` → `android`, deprecated pairing in 2.5.0) — AGP 8.7.3 is below Kotlin 2.5.0's minimum supported version, so a Kotlin-only bump would leave the build on an unsupported pairing. Label: `[AGENT]` · Priority: P3 · https://kotlinlang.org/docs/whatsnew25.html (triaged 2026-12-27: partly done. kmp/ AGP is 8.8.2; the AGP 9 / android-KMP plugin move is still open)

## 2026-12-04

**News and updates**

- JetBrains published the first [Kotlin Ecosystem Security Digest](https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/) (Dec 4). Kotlin 2.5.0 fixes four CVEs (a high-severity path traversal in Kotlin Multiplatform dependency metadata, KAPT classpath snapshots, Kotlin/Native unpacking and Kotlin/JS package names); kotlinx.serialization before 1.12.0 can be knocked over by deeply nested JSON (CVE-2026-135271, low); Kotlin before 2.4.20 has a build-cache deserialization bug ([CVE-2026-53914](https://github.com/advisories/GHSA-r937-wjx7-w2jp)); Ktor 3.6.1/3.6.2 fix request smuggling and DoS in the CIO engine, session forgery, auth bypasses and client cookie/cache leaks. kmp/ is on Kotlin 2.1.21 with kotlinx-serialization 1.7.3 (kmp/gradle/libs.versions.toml) and the Android app in apps/mobile on Kotlin 2.3.10, so both are behind every fix listed; the open Compose Multiplatform 1.13.0 row already plans the kmp/ Kotlin bump. kotlinx.serialization [1.12.0](https://github.com/Kotlin/kotlinx.serialization/releases/tag/v1.12.0) had a breaking exception-propagation change that 1.13.0 rolled back, so 1.13.0 is the version to pick.

**Tasks for the planning agent**

- [x] When the Compose Multiplatform 1.13.0 / Kotlin upgrade lands in kmp/, bump kotlinx-serialization 1.7.3 to 1.13.0 in the same change, and raise apps/mobile from Kotlin 2.3.10 to at least 2.4.20 — the Kotlin bump alone leaves the JSON nesting DoS, and apps/mobile is on its own catalog that the kmp/ row does not touch. Label: `[AGENT]` · Priority: P3 · https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/ (triaged 2026-12-27: done. kmp/ kotlinx-serialization is 1.13.0; apps/mobile Kotlin is 2.4.20)

## 2026-12-09

**News and updates**

- Node.js security releases on 9 December 2026: [22.24.0](https://nodejs.org/en/blog/release/v22.24.0), [24.24.0](https://nodejs.org/en/blog/release/v24.24.0), and [26.15.0](https://nodejs.org/en/blog/release/v26.15.0). Advisory: [December 9, 2026 Security Releases](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases). High: HTTP/2 `respondWithFD` use-after-free (CVE-2026-143941), TLS client-certificate `authorized` left true after renegotiation (CVE-2026-143942), bracketed IPv6 literals skipping IP SANs (CVE-2026-143943), and a PEM public-key parse that can block the event loop (CVE-2026-143948). Lines 22, 24, and 26 are affected. Node 20 is not in this advisory.
- Vite [8.4.2](https://github.com/vitejs/vite/releases/tag/v8.4.2) (8 December 2026) is a patch in the 8.4 line: devtools 0.9 is an allowed peer, dependency bumps, and a Svelte `#snippet` scan fix. Not a security advisory. Repos on `^8.3` can take it without a major bump.

**Tasks for the planning agent**

- [x] Pin CI Node (node-version "22") to 22.24.0 for the 9 December 2026 Node.js security release (high: CVE-2026-143941, CVE-2026-143942, CVE-2026-143943, CVE-2026-143948). — Label: [AGENT][LOCAL] · Priority: P1 · https://nodejs.org/en/blog/vulnerability/december-2026-security-releases (triaged 2026-12-27: done. ci.yml and verify.yml pinned to 22.24.0; desktop-deb, desktop-nsis, pages and weekly-health-check pinned in the same change)
- [x] Refresh the lockfile so Vite resolves 8.4.2 inside the existing ^8.3 range. — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/vitejs/vite/releases/tag/v8.4.2 (triaged 2026-12-27: superseded. examples/node and examples/web lock vite 8.4.5; apps/desktop is still at 8.3.3, tracked under the vite 8.3.7 item)

## 2026-12-10

**News and updates**

- GitHub secret scanning for Actions workflow logs became generally available on 8 December 2026 ([changelog](https://github.blog/changelog/2026-12-08-secret-scanning-alerts-for-github-actions-workflow-logs/)). It is off by default, only for GitHub Enterprise Cloud with Secret Protection or Advanced Security, and free scanning on public repositories does not include workflow logs. No task: these public repos are outside that product.
- GitHub turned the inactive-repository Dependabot pause on for real on 8 December 2026 ([changelog](https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/)). Alerts are archived, not deleted, after a year without a push, tag, or similar activity. A new push or a manual restore turns them back on.

**Tasks for the planning agent**

- [ ] If this GitHub repository had no push, tag, or other activity in the past year, restore the archived Dependabot alerts or push so scanning stays on. — Label: [HUMAN] · Priority: P3 · https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/ (triaged 2026-12-27: [HUMAN] repo setting, awaiting Edward)

## 2026-12-11

**News and updates**

- The Android Security Bulletin for December 2026 was published 7 December and updated 9 December ([bulletin](https://source.android.com/docs/security/bulletin/2026/2026-12-01)). Patch level 2026-12-05 covers it. The most severe issue is a critical paired-device elevation of privilege in System (CVE-2026-55268) on Android 16 and 17. This is a device image, not a library in the app, so there is no dependency version to bump.
- Gradle [9.9.4](https://docs.gradle.org/9.9.4/release-notes.html) and [8.14.9](https://docs.gradle.org/8.14.9/release-notes.html) (10 December 2026) fix a Critical (9.3) code-injection bug in Kotlin DSL plugin accessors and a High (8.9) bug where `includeModule` treated module names as regular expressions. Both also update bundled Apache Commons Codec, Apache MINA SSHD, and dd-plist. This repo's wrapper is 9.7.1 in kmp, 9.9.0 in examples/android, and 9.6.1 in apps/mobile. The target on this line is 9.9.4 for kmp, examples/android, and apps/mobile. ([notes](https://docs.gradle.org/9.9.4/release-notes.html))

**Tasks for the planning agent**

- [x] Bump the Gradle wrapper from 9.7.1, 9.9.0, and 9.6.1 to 9.9.4 (kmp, examples/android, and apps/mobile). 9.9.4 fixes the Critical Kotlin DSL plugin-accessor code injection and the High includeModule regex filter. — Label: [AGENT][LOCAL] · Priority: P1 · https://docs.gradle.org/9.9.4/release-notes.html (triaged 2026-12-27: done. All three wrappers are on 9.9.4)
- Gradle [9.9.4](https://docs.gradle.org/9.9.4/release-notes.html) and [8.14.9](https://docs.gradle.org/8.14.9/release-notes.html) (Dec 10) fix a **Critical (9.3)** code-injection bug in Kotlin DSL plugin accessors and a High (8.9) bug where the repository content filter includeModule matched module names as regular expressions, so a filter could let in modules it was meant to exclude. Both also bump bundled Apache Commons Codec, Apache MINA SSHD (4 CVEs) and dd-plist. This repo's wrapper is on 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.1 (examples/android); the target is 9.9.4.
- [x] Bump the Gradle wrapper 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.1 (examples/android) → 9.9.4 and commit the regenerated wrapper jar and distributionSha256Sum (Critical Kotlin DSL plugin-accessor code injection, High includeModule regex filter; supersedes the open 9.9.2/8.14.8 wrapper row) — It closes a Critical build-time code-injection hole and a dependency-filter bypass in every Gradle build of this repo. Label: [AGENT] · Priority: P1 · https://docs.gradle.org/9.9.4/release-notes.html (synced to BUILD_PLAN)

## 2026-12-12

**News and updates**

- Vite [CVE-2026-140097](https://www.cve.org/CVERecord?id=CVE-2026-140097) ([GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)) was added to the CISA known-exploited list on 11 December 2026. A dev server that is exposed with `--host` or `server.host` can be made to read local files and run code. Production builds that are not that dev server are outside the advisory. The fix shipped earlier: 6.4.6 on 9 November, and 7.3.8, 8.1.7, 8.2.5, and 8.3.7 on the other lines. The CVE record is dated 30 November. 8.4.x is not in the affected ranges. examples/node is locked at 8.3.6 and apps/desktop at 8.3.3. The root lock and examples/web are already 8.3.8. The patch on the 8.3 line is 8.3.7.

**Tasks for the planning agent**

- [ ] Raise locked vite from 8.3.6 and 8.3.3 to 8.3.7 (examples/node at 8.3.6 and apps/desktop at 8.3.3). 8.3.7 is the patched release for CVE-2026-140097 on that line. The bug is the dev server only, and only when it is exposed with --host or server.host. — Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7 (triaged 2026-12-27: open, P1. examples/node and examples/web are at 8.4.5; apps/desktop is still at 8.3.3. Dependabot PR #120 bumps it to 8.4.6)

## 2026-12-13

**News and updates**

- RustSec published `serde_json` advisories ([RUSTSEC-2026-0649 / 0650 / 0659](https://rustsec.org/advisories/), 7–8 December 2026) covering untrusted-input stack overflow and deserialization edge cases. `apps/desktop/src-tauri/Cargo.toml` depends on `serde_json = "1.0"`; audit `apps/desktop/src-tauri/Cargo.lock` and update to a patched `serde_json` release if affected.

**Product, competitor & hardware inspiration**

- Proton Calendar's next-gen offline-first rebuild (Nov–Dec 2026, [Proton](https://proton.me/calendar)) added relative countdown indicators ("starts in 22m"), one-tap open event location in preferred maps apps (e.g., Organic Maps / OsmAnd), and a hide-weekends toggle on wide views.
- Android 17 `AppFunctions` ([Android Developers](https://android-developers.googleblog.com/)) lets apps expose local on-device MCP actions to assistants without cloud relays — strong fit for local agenda queries and quick event creation.

**Tasks for the planning agent**

- [x] Audit `apps/desktop/src-tauri/Cargo.lock` against `RUSTSEC-2026-0649` / `0650` / `0659` (`serde_json`) and update to a patched `serde_json` release if affected. — Label: [AGENT][LOCAL] · Priority: P1 · https://rustsec.org/advisories/ (triaged 2026-12-27: done. apps/desktop/src-tauri/Cargo.lock has serde_json 1.0.157; cargo audit not re-run in this triage)
- [ ] Add relative countdown indicators for upcoming events, one-tap open-location in preferred maps app, and a hide-weekends view toggle inspired by Proton Calendar's offline-first UX. — Label: [AGENT][LOCAL] · Priority: P3 · https://proton.me/calendar (triaged 2026-12-27: open, P3 idea backlog)
- [ ] Evaluate exposing local read/create agenda intents via Android 17 `AppFunctions` so on-device assistants can query Continuum Calendar without cloud relays. — Label: [AGENT][LOCAL] · Priority: P3 · https://android-developers.googleblog.com/ (triaged 2026-12-27: open, P3. An earlier AppFunctions prototype was removed in d5ddd32 because it broke the build)

## 2026-12-14

**News and updates**

- Proton Calendar's next-gen offline-first rebuild added relative countdown indicators ("starts in 22m"), one-tap open event location in preferred maps apps (e.g., Organic Maps / OsmAnd), and a hide-weekends toggle on wide views ([Proton](https://proton.me/calendar)). Event invitations now support up to 100 participants with E2E encryption.
- Android 17 `AppFunctions` ([Android Developers](https://android-developers.googleblog.com/)) lets apps expose local on-device MCP actions to assistants without cloud relays — strong fit for local agenda queries and quick event creation.
- Android 18 Beta 1 ([release notes](https://developer.android.com/about/versions/18/release-notes), 3 December 2026) expands lock-screen app shortcuts beyond two slots and adds unified lock-screen wallpaper editor.
- pnpm 13 Alpha 0 ([release](https://github.com/pnpm/pnpm/releases/tag/v13.0.0-alpha.0), 11 December 2026) introduces global virtual store and `v13` lockfile format.
- Tauri [v2.13.1](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.1) (12 December 2026) fixes MSI installer registry writes and seals `IsMenuItem`. MSRV raised to 1.92.
- Thunderbird 162.0 ([release notes](https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/), 8 December 2026) adds Microsoft Graph account support and delegated shared mailboxes. Team designing new Android calendar for 2027.

**Tasks for the planning agent**

- [x] Pin Tauri to `2.13.1` in desktop Tauri configs and rebuild. — Label: [AGENT][LOCAL] · Priority: P2 · https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.1 (triaged 2026-12-27: superseded by the 2.13.2 item. The crate is locked at 2.13.1)
- [x] Evaluate pnpm 13 Alpha migration path. — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/pnpm/pnpm/releases/tag/v13.0.0-alpha.0 (triaged 2026-12-27: dismissed. The repo is npm-only, so pnpm is not needed)
- [ ] Evaluate Thunderbird 162's Microsoft Graph support for calendar sync connector planning. — Label: [HUMAN] · Priority: P3 · https://www.thunderbird.net/en-US/thunderbird/162.0/releasenotes/ (triaged 2026-12-27: [HUMAN] evaluation, awaiting Edward)

## 2026-12-15

**Security & stack updates**

- **P1 (carry-over, released 9 Dec — just outside the 3-day window):** Node.js security release fixes 17 CVEs, including CVE-2026-143941 (HTTP/2 use-after-free; one reset frame can crash `respondWithFD()` servers). Upgrade to **26.15.0 / 24.24.0 / 22.24.0** ([advisory](https://nodejs.org/blog/vulnerability/december-2026-security-releases)).
- **P2:** Go 1.27.5 / 1.26.12 (8 Dec) ship 6 security fixes, incl. CVE-2026-97044 and CVE-2026-97049. `examples/go/go.mod` still declares `go 1.22`. Move the toolchain to go1.27.5 (or the 1.26.12 line) ([release notes](https://go.dev/doc/devel/release#go1.27.5)).

**Tasks for the planning agent**

- [x] Upgrade Node.js runtime and CI images to 26.15.0 / 24.24.0 / 22.24.0 (Dec 9 security release, incl. CVE-2026-143941 HTTP/2 UAF) — Label: [AGENT][LOCAL] · Priority: P1 · https://nodejs.org/blog/vulnerability/december-2026-security-releases (triaged 2026-12-27: superseded. CI is pinned to 22.24.0; the move to Node 26 is declined by the later Node 26 item)
- [x] Bump Go toolchain in examples/go/go.mod to go1.27.5 (or 1.26.12 line) per Dec 8 security release — Label: [AGENT][LOCAL] · Priority: P2 · https://go.dev/doc/devel/release#go1.27.5 (triaged 2026-12-27: done. examples/go/go.mod is go 1.27.5)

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

- [x] Do not move this repo to Node.js 26.15.0. CVE-2026-143945 is fixed in 26.15.1, and Node 22 and 24 are not affected. Keep the current 22/24 pin. — Label: [AGENT][LOCAL] · Priority: P2 · https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability (triaged 2026-12-27: decision recorded. Node pin stays on 22/24)
- [ ] Add a temporary time-zone view that does not change the calendar's saved zone. — Label: [AGENT][LOCAL] · Priority: P3 · https://workspaceupdates.googleblog.com/2026/12/ (triaged 2026-12-27: open, P3 idea backlog)
- [ ] Offer a lock-screen shortcut for today's agenda (or add-event), now that Android 18 lets users pin any app shortcut to the lock screen. — Label: [AGENT][LOCAL] · Priority: P3 · https://www.droid-life.com/2026/12/18/android-18-lets-your-lock-screen-become-an-app-machine/ (triaged 2026-12-27: open, P3 idea backlog)
- [ ] Smoke the Android app on Android 18 Beta 2 (API 38, build DP21.261204.009). Beta 2 is mostly fixes. Check background-service memory, main-thread MessageQueue assumptions, and share or capture intents that rely on an implicit URI grant. — Label: [AGENT][LOCAL] · Priority: P2 · https://developer.android.com/about/versions/18/release-notes (triaged 2026-12-27: open, needs a device on Android 18 Beta 2)

## 2026-12-21

**Security & stack updates**

- GitHub Actions advisory [GHSA-r4rr-x8p7-qv2x](https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x) (14 December 2026, High): vulnerable `github/codeql-action` releases expose registry and external-repository tokens through later job steps, debug artifacts, and the Actions cache. Affected `>= 4.0.0 < 4.39.7` and `< 3.39.7`; patched `4.39.7` / `3.39.7`. This repo keeps `github/codeql-action@v4` pins (`.github/workflows/codeql.yml`); a floating `@v4` resolves to the newest v4, so it picks up 4.39.7, but pinning `@v4.39.7` (or a SHA) is deterministic. Do not chase the `vcodeql-bundle-*` mis-tag.
- Tauri [2.13.2](https://v2.tauri.app/release/) (December 2026): fixes a deadlock when a background thread calls `Manager::get_focused_window` while the main thread reads the window list, a custom-NSIS compile error, and Windows-sidecar name checking; delivers JSON channel messages < 64 KiB via `eval`. Patch-level follow-up to the 2.13.1 pin already tracked here.

**Tasks for the planning agent**

- [x] Pin `github/codeql-action` `@v4` → `@v4.39.7` across `.github/workflows/` to close GHSA-r4rr-x8p7-qv2x (High). — Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x (triaged 2026-12-27: done. codeql.yml and scorecard.yml use github/codeql-action@v4.39.7)
- [ ] Take Tauri `2.13.2` (not 2.13.1) when landing the pending Tauri pin — it adds the focused-window deadlock fix on top of the 2.13.1 MSI/`IsMenuItem` fixes. — Label: [AGENT][LOCAL] · Priority: P2 · https://v2.tauri.app/release/ (triaged 2026-12-27: open, P2. The crate is still on 2.13.1)

## 2026-12-22

**Security & stack updates**

- Vite [8.4.5](https://github.com/vitejs/vite/releases/tag/v8.4.5) (21 December 2026) is a patch release (rolldown/dependency bumps; watch-error and licence-lookup fixes). It carries no new advisory — the CVE-2026-140097 dev-server RCE was already patched on the 8.3 line at 8.3.7, so the `^8.3.8` pins in `apps/desktop` and `examples/web` are already clear. Optional patch bump only.

**Product, competitor & hardware inspiration**

- Obsidian [1.16.2 Desktop](https://obsidian.md/changelog/2026-12-21-desktop-v1.16.2/) (21 December 2026) lets you pin commands and jump to their hotkeys straight from the Command palette, and opens/edits large Markdown tables much faster. Outside the calendar domain, but a clean reference for a keyboard-first command palette if one is ever added.

**Tasks for the planning agent**

- [x] Optional: bump vite `^8.3.8` → `^8.4.5` in `apps/desktop` and `examples/web` (patch release, no advisory; 8.3.8 already clears CVE-2026-140097). — Label: [AGENT][LOCAL] · Priority: P3 · https://github.com/vitejs/vite/releases/tag/v8.4.5 (triaged 2026-12-27: done. apps/desktop has vite ^8.4.5; examples/web is pinned at 8.4.5)

## 2026-12-23

**Security & stack updates**

- Tauri [v2.14.0](https://v2.tauri.app/release/tauri-runtime-wry/) (12 December 2026) is a breaking minor for anything touching `tauri-runtime-wry`. The Wry runtime now dispatches webview, application, and event-loop-target operations through main-thread closures, which removes the public `WebviewMessage`, `ApplicationMessage`, and `EventLoopWindowTargetMessage` enums plus the `Message::Webview`, `Message::Application`, and `Message::EventLoopWindowTarget` variants, and adds `Message::TaskWithEventLoop`. `apps/desktop/src-tauri/Cargo.toml` pins `tauri = "2.11.3"` and `tauri-build = "2.6.3"`. Plain app code that never constructs those enums compiles unchanged, but any plugin or custom-runtime code that pattern-matches on them will not. Treat this as a planned migration, not a patch bump.
- Gradle 9.9.5 is not released. Snapshot artifacts (`gradle-9.9.5-20261223060207`) exist on the nightly server and the 9.9.5 pull requests are still queued, so the released target on this line stays 9.9.4 (10 December 2026, fixes the Critical Kotlin DSL plugin-accessor injection). No action beyond the existing 9.9.4 row.
- `@vitejs/plugin-legacy` [GHSA-5wmx-27c](https://github.com/vitejs/vite/security/advisories/) (moderate, CVSS 6.1): DOM clobbering of the injected loader enables XSS or blocks the app from loading. Affects `<= 8.2.6`; fixed in `8.2.7`. Clearance: this repo does not use `@vitejs/plugin-legacy` anywhere, so it is not exposed.
- pnpm [GHSA-288g-9q44-phgg](https://github.com/advisories/GHSA-288g-9q44-phgg) (high, CVSS 7.4, 22 December 2026): environment secrets can be exfiltrated through env-placeholder expansion in the `userAgent` setting read from an untrusted `pnpm-workspace.yaml`. Affects `>= 10.7.0 < 10.34.10` and `>= 11.0.0 < 11.28.0`; fixed in `10.34.10`, `11.28.0`, and `12.7.0`. Clearance: this repo has no `pnpm-lock.yaml` and no `packageManager` pin, so it is not exposed.
- GitHub Actions supply-chain advisory [GHSA-r4rr-x8p7-qv2x](https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x) (14 December 2026, High): vulnerable `github/codeql-action` releases (< 3.39.7 / < 4.39.7) can leak `registries` and `external-repository-token` credentials into later job steps, debug artifacts, and the Actions cache (restorable by fork PRs). Fixed in CodeQL Action `4.39.7` / `3.39.7` with CodeQL CLI `2.27.7`. Floating `@v3` / `@v4` tags resolve to the patched release, but SHA pinning is the deterministic fix. Also on the same theme: the [Miasma campaign](https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html) (21 December 2026) ran attacker code in unmerged fork PRs of Gemini CLI, tRPC, and others via `pull_request_target` builds and exfiltrated secrets as public workflow artifacts — treat any repo secrets that could have been read by CI builds as potentially exposed and rotate them.
- Node.js [26.15.1](https://nodejs.org/en/blog/release) LTS (17 December 2026) fixes the critical V8 `JSON.parse` corruption CVE-2026-143945 that affects every Node 26 release through 26.15.0; Node 22 and 24 lines are not affected, so repos pinned there are clear.
- Vite [8.4.5](https://github.com/vitejs/vite/releases/tag/v8.4.5) (21 December 2026) is a routine patch in the 8.4 line — no new advisory; the CVE-2026-140097 dev-server RCE remains patched on the 8.3 line at 8.3.7, so `^8.3.8` pins are already clear.
- Obsidian released [1.16.2](https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/) for desktop and mobile on 22 December 2026 — a feature release, no security flag, noted for inspiration below.

**Product, competitor & hardware inspiration**

- Android 18 Beta 2 ([release notes](https://developer.android.com/about/versions/18/release-notes), 17 December 2026) adds an inline camera tile to the Photo Picker and full on-the-fly HEIF to JPEG conversion that preserves key EXIF metadata. Two borrowable moves for the Android side: let event-attachment photo picking capture a shot in place instead of forcing a full camera round trip, and stop hand-rolling HEIF decoding for attachment previews now that the picker can hand back a standard JPEG URI with EXIF intact.
- Obsidian 1.16.2 desktop/mobile (22 December 2026, [changelog](https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/)): searchable file menus, command pinning with hotkey jump, and a much faster find-and-replace in large notes. The tag rename/nesting and "Merge N notes" flows are worth borrowing in any list-heavy or note-adjacent app here.
- Android 18 Beta 2 ([release notes](https://developer.android.com/about/versions/18/release-notes), 17 December 2026) continues the biweekly beta cadence toward platform stability. The beta 2 items to watch are per-process soft memory limits for background services, the lock-free `MessageQueue`, and the Photo Picker inline camera tile plus HEIF-to-JPEG conversion with EXIF preserved — a concrete borrow for any photo-attachment flow.
- Obsidian's new [Android widgets](https://obsidian.md/changelog/2026-12-22-mobile-v1.16.2/) (December 2026) let users pick a note from a list, start a blank note in one tap, and read a note without opening the app — a clean one-tap-capture pattern for note-taking repos.

**Tasks for the planning agent**

- [ ] Plan the Tauri `2.11.3` to `2.14.x` migration and confirm no plugin or custom-runtime code pattern-matches the removed `WebviewMessage` / `ApplicationMessage` / `EventLoopWindowTargetMessage` enums before bumping. Label: [AGENT][LOCAL] Priority: P2 https://v2.tauri.app/release/tauri-runtime-wry/ (triaged 2026-12-27: open, P2 planning, not started)
- [ ] Use the Android 18 Photo Picker inline camera tile (`onCameraButtonClicked`) for event-photo attachments, and accept the picker's native HEIF to JPEG conversion instead of decoding HEIF in-app. Label: [AGENT][LOCAL] Priority: P3 https://developer.android.com/about/versions/18/release-notes (triaged 2026-12-27: open, P3 idea backlog)
- [x] Pin `github/codeql-action` to a specific patched release (`@4.39.7` or a commit SHA) instead of the floating `@v3`/`@v4` tag, to close GHSA-r4rr-x8p7-qv2x deterministically. Label: [AGENT][LOCAL] · Priority: P1 · https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x (triaged 2026-12-27: duplicate of the codeql-action pin item, which is done)
- [x] Audit CI workflows for `pull_request_target` usage that runs unmerged fork-PR code (the Miasma pattern) and convert to `pull_request` + explicit approval gates where found. Label: [AGENT][LOCAL] · Priority: P1 · https://thehackernews.com/2026/12/attackers-run-malicious-code-in-gemini.html (triaged 2026-12-27: done. No workflow in .github uses pull_request_target)
- [ ] Borrow Obsidian 1.16.2's searchable file menu / command-pin UX in any command palette or list-heavy UI, and its one-tap Android widget capture pattern for new-item flows. Label: [AGENT][LOCAL] · Priority: P3 · https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/ (triaged 2026-12-27: open, P3 idea backlog)
## 2026-12-26

**Security & stack updates**

- axios [GHSA-6746-99mh-37fc](https://osv.dev/vulnerability/GHSA-6746-99mh-37fc) (high, published in the last 7 days per [depweather 2026-12-25](https://depweather.com/today.md)): prototype-polluted `unsubscribe` causes an uncaught exception in fetch signal cleanup — a fetch-based app can crash mid-request if a caller unsubscribes from a signal while a request is in flight. Fixed in axios `1.21.0`. Clearance: grep for `axios` across this repo finds no dependency or import, so this repo is not exposed — but any Node/TS repo that does use axios should bump to `1.21.0+`.
- Microsoft guidance on [Node.js CVE-2026-143945](https://robottoday.com/industry-briefing/microsoft-warns-of-critical-node-js-26-json-parse-vulnerability-and-required-process-restarts/21261) (guidance published 22 December 2026): updating Node alone does not fully clear the issue — running processes keep the vulnerable V8 state, so **a process restart after the upgrade is required**. Any Node 26 process must be restarted post-upgrade to be protected, not just patched on disk.
- Node.js [26.15.1](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) (17 December 2026) fixes critical CVE-2026-143945 (V8 `JSON.parse` memory corruption); Node 22 and 24 lines are not affected. Microsoft's [22 December guidance](https://robottoday.com/industry-briefing/microsoft-warns-of-critical-node-js-26-json-parse-vulnerability-and-required-process-restarts/21261) adds that a process restart is required after upgrading — patching on disk is not enough.

**Product, competitor & hardware inspiration**

- Calendula: Calendar [2.27.0](https://f-droid.org/packages/de.jeanlucmakiola.calendula/) (F-Droid, 23 December 2026) — a Material 3 Expressive calendar with no network access. New in 2.27.0: tasks from Agendula/OpenTasks/tasks.org alongside events, a quick-add bar for events and tasks, and event actions. Direct competitor signal for Continuum Calendar: the unified event+task quick-add bar is a concrete UX pattern worth borrowing for the rolling week view.
- KashCal [2026.12.19](https://f-droid.org/packages/org.onekash.kashcal/) (F-Droid, 19 December 2026) — multi-provider calendar (iCloud + Google + CalDAV) that fixed widget refresh and repeating-event-from-file bugs this week. Its optional grid lines in the full-height Month view is a cheap, borrowable toggle for Continuum's month widget.

**Tasks for the planning agent**

- [x] If any repo here adopts axios, pin it to `1.21.0` or later (GHSA-6746-99mh-37fc, high: prototype-polluted unsubscribe crashes fetch signal cleanup). Label: [AGENT][LOCAL] · Priority: P2 · https://osv.dev/vulnerability/GHSA-6746-99mh-37fc (triaged 2026-12-27: not applicable. axios is not a dependency in any repo package.json or lockfile)
- [ ] Borrow Calendula's unified event+task quick-add bar pattern for the rolling week view. Label: [AGENT][LOCAL] · Priority: P3 · https://f-droid.org/packages/de.jeanlucmakiola.calendula/ (triaged 2026-12-27: open, P3 idea backlog)
## 2026-12-27

**Security & stack updates**

- `serde_json` has three December advisories: [RUSTSEC-2026-0650](https://rustsec.org/advisories/RUSTSEC-2026-0650) (parsing `Value` from untrusted input can overflow the stack — a ~127 KB payload can crash a service), [RUSTSEC-2026-0649](https://rustsec.org/advisories/RUSTSEC-2026-0649.html) (deserializing `RawValue` from a map skips JSON validation, allowing field injection), and [RUSTSEC-2026-0659](https://rustsec.org/advisories/RUSTSEC-2026-0659) (non-UTF-8 error message on bool map key). All fixed in **serde_json 1.0.157+**. This repo declares `serde_json` in `apps/desktop/src-tauri/Cargo.toml`; run `cargo audit` and bump the lockfile.
- [node-tar](https://github.com/isaacs/node-tar/security/advisories/GHSA-q375-c72j-q2hj) GHSA-q375-c72j-q2hj (Low, published 25 December 2026): on Windows, `platform:'win32'` packing can bypass `preservePaths:false` via drive-root paths — fixed in **tar 8.2.1**. `tar` appears only as a transitive lockfile entry here; a fresh npm install to 8.2.1+ is the clean fix if it remains reachable.
- GitHub Actions supply chain: a single account opened [138 workflow-weakening PRs against ~70 repos](https://corgea.com/research/github-actions-workflow-weakening-pull-requests-leoone18-december-2026) (8–18 December 2026) trying to remove protections that block untrusted-code execution, on top of the [HashiCorp bot compromise](https://www.stepsecurity.io/blog/hashicorp-ci-bot-compromise-timeline). Keep actions pinned to SHAs and require approval for all external-contributor workflows.

**Product, competitor & hardware inspiration**

- Calendar competitors on F-Droid keep shipping polished offline experiences with no network access (Calendula/KashCal tracked 26 December); the differentiator remains a unified quick-add and reliable widgets rather than cloud features.

**Tasks for the planning agent**

- [x] Bump `serde_json` to `1.0.157+` in `Cargo.lock` and run `cargo audit` to clear RUSTSEC-2026-0650/0649/0659. Label: [AGENT][LOCAL] · Priority: P1 · https://rustsec.org/advisories/RUSTSEC-2026-0650 (triaged 2026-12-27: duplicate of the serde_json item, which is done)
- [x] Ensure transitive `tar` resolves to `8.2.1+` on the next npm install (GHSA-q375-c72j-q2hj Windows path bypass). Label: [AGENT][LOCAL] · Priority: P2 · https://github.com/isaacs/node-tar/security/advisories/GHSA-q375-c72j-q2hj (triaged 2026-12-27: not applicable. The node-tar `tar` package is not in any lockfile; examples/web has modern-tar, a different package)
