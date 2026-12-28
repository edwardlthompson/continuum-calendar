# KMP: AGP 9 Android-KMP Migration Plan

Status: planned 2026-12-28. Not executed. Tracked in [BUILD_PLAN.md](../BUILD_PLAN.md) → archived in [COMPLETED_TASKS.md](../COMPLETED_TASKS.md).

## Current state (verified 2026-12-28)

- `kmp/gradle/libs.versions.toml`: `agp = "8.8.2"`, `kotlin = "2.5.0-RC2"`.
- Five modules call the legacy `androidTarget()` DSL:
  - `kmp/androidApp/build.gradle.kts`
  - `kmp/continuum-data/build.gradle.kts`
  - `kmp/continuum-domain/build.gradle.kts`
  - `kmp/continuum-platform/build.gradle.kts`
  - `kmp/continuum-ui/build.gradle.kts`
- `androidApp` is an Android application module, so it keeps `com.android.application`. The four library modules are the ones that would move.

## Steps

1. **Bump AGP to 9.x** in `kmp/gradle/libs.versions.toml`. Confirm the Gradle wrapper (9.9.4) meets AGP 9's minimum.
2. **Library modules:** replace the `com.android.library` plugin with Google's Android-KMP library plugin (`com.android.kotlin.multiplatform.library`, per AGP 9 release notes). Replace `androidTarget()` with the `android { }` block inside `kotlin { }`, moving `namespace`, `compileSdk`, and `minSdk` into it. Verify the plugin ID against the AGP version you pin.
3. **Application module:** keep `com.android.application`. Only update the `androidTarget` references if they are present after step 2.
4. **Verify on desktop first** (the Android target needs an SDK, which this machine lacks): `./gradlew :continuum-domain:desktopTest :continuum-ui:compileKotlinDesktop`.
5. **Verify Android** on a machine with `ANDROID_HOME` set: `./gradlew :androidApp:assembleDebug`.

## Risks

- The Android-KMP plugin renames the Android source sets. Check any `androidMain` path assumptions.
- AGP 9 removes APIs deprecated in 8.x. Run a full build before committing.

## Out of scope

- Compose Multiplatform 1.13.0 (already on main).
- The iOS target (paused under the KMP leftovers row in BUILD_PLAN).
