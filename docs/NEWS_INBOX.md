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
- [ ] Decide whether to verify your identity and register this app with Google before January 2027 — if yes, create an Android Developer Console account and register the package name(s) with the SHA-256 of the GitHub Releases signing key (plus F-Droid's key if F-Droid re-signs it); if no, add an "advanced flow" install note to the README. The app is sideloaded (GitHub Releases/Obtainium/F-Droid), exactly the installs the rollout gates, and this is a personal identity/policy call. Label: `[HUMAN]` · Priority: P2 · https://developer.android.com/blog/posts/android-developer-verification-2027 (inbox only: no /build-parsed human group on this board)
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

- [ ] Smoke-test kmp/ on Kotlin 2.5.0-RC2 in a branch — The same K/N Compose fixes apply to the KMP track. Label: `[AGENT]` · Priority: P3 · https://github.com/JetBrains/kotlin/releases/tag/v2.5.0-RC2

## 2026-11-28

**News and updates**

- Gradle [9.9.3](https://github.com/gradle/gradle/releases/tag/v9.9.3) (Nov 27) is a regression-only patch: 9.9.2 failed to start on Windows when GRADLE_USER_HOME sits on an ImDisk RAM disk ([gradle#39909](https://github.com/gradle/gradle/issues/39909)). No new security fixes; 9.9.2's four High fixes are still why the open wrapper-bump row is P2, and Gradle now recommends 9.9.3, so landing on it avoids a second bump. The board row is unchanged. [Release notes](https://docs.gradle.org/9.9.3/release-notes.html)

**Tasks for the planning agent**

- [ ] Use Gradle 9.9.3 rather than 9.9.2 when doing the open wrapper bump — 9.9.3 has the same security fixes plus a Windows startup regression fix, so one bump covers both. Label: `[AGENT]` · Priority: P3 · https://github.com/gradle/gradle/releases/tag/v9.9.3 (BUILD_PLAN row left unchanged)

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

- [ ] If the Compose Multiplatform 1.13.0 upgrade goes to Kotlin 2.5.0, raise AGP from 8.7.3 to at least 8.8.2 in the same change and plan the later move to AGP 9 with Google's Android-KMP library plugin (`androidTarget` → `android`, deprecated pairing in 2.5.0) — AGP 8.7.3 is below Kotlin 2.5.0's minimum supported version, so a Kotlin-only bump would leave the build on an unsupported pairing. Label: `[AGENT]` · Priority: P3 · https://kotlinlang.org/docs/whatsnew25.html

## 2026-12-04

**News and updates**

- JetBrains published the first [Kotlin Ecosystem Security Digest](https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/) (Dec 4). Kotlin 2.5.0 fixes four CVEs (a high-severity path traversal in Kotlin Multiplatform dependency metadata, KAPT classpath snapshots, Kotlin/Native unpacking and Kotlin/JS package names); kotlinx.serialization before 1.12.0 can be knocked over by deeply nested JSON (CVE-2026-135271, low); Kotlin before 2.4.20 has a build-cache deserialization bug ([CVE-2026-53914](https://github.com/advisories/GHSA-r937-wjx7-w2jp)); Ktor 3.6.1/3.6.2 fix request smuggling and DoS in the CIO engine, session forgery, auth bypasses and client cookie/cache leaks. kmp/ is on Kotlin 2.1.21 with kotlinx-serialization 1.7.3 (kmp/gradle/libs.versions.toml) and the Android app in apps/mobile on Kotlin 2.3.10, so both are behind every fix listed; the open Compose Multiplatform 1.13.0 row already plans the kmp/ Kotlin bump. kotlinx.serialization [1.12.0](https://github.com/Kotlin/kotlinx.serialization/releases/tag/v1.12.0) had a breaking exception-propagation change that 1.13.0 rolled back, so 1.13.0 is the version to pick.

**Tasks for the planning agent**

- [ ] When the Compose Multiplatform 1.13.0 / Kotlin upgrade lands in kmp/, bump kotlinx-serialization 1.7.3 to 1.13.0 in the same change, and raise apps/mobile from Kotlin 2.3.10 to at least 2.4.20 — the Kotlin bump alone leaves the JSON nesting DoS, and apps/mobile is on its own catalog that the kmp/ row does not touch. Label: `[AGENT]` · Priority: P3 · https://blog.jetbrains.com/kotlin/2026/12/kotlin-ecosystem-security-digest-1-copy/

## 2026-12-11

**News and updates**

- Gradle [9.9.4](https://docs.gradle.org/9.9.4/release-notes.html) and [8.14.9](https://docs.gradle.org/8.14.9/release-notes.html) (Dec 10) fix a **Critical (9.3)** code-injection bug in Kotlin DSL plugin accessors and a High (8.9) bug where the repository content filter includeModule matched module names as regular expressions, so a filter could let in modules it was meant to exclude. Both also bump bundled Apache Commons Codec, Apache MINA SSHD (4 CVEs) and dd-plist. This repo's wrapper is on 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.1 (examples/android); the target is 9.9.4.

**Tasks for the planning agent**

- [x] Bump the Gradle wrapper 9.6.1 (apps/mobile), 9.7.1 (kmp), 9.9.1 (examples/android) → 9.9.4 and commit the regenerated wrapper jar and distributionSha256Sum (Critical Kotlin DSL plugin-accessor code injection, High includeModule regex filter; supersedes the open 9.9.2/8.14.8 wrapper row) — It closes a Critical build-time code-injection hole and a dependency-filter bypass in every Gradle build of this repo. Label: [AGENT] · Priority: P1 · https://docs.gradle.org/9.9.4/release-notes.html (synced to BUILD_PLAN)
