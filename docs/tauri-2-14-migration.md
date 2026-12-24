# Tauri 2.11.3 to 2.14.x Migration Plan

## Overview
Tauri v2.14.0 introduces breaking changes to `tauri-runtime-wry`. It removes several public enums and variants used for dispatching messages to the webview, application, and event loop.

## Breaking Changes
The following types/variants are removed:
- `WebviewMessage`
- `ApplicationMessage`
- `EventLoopWindowTargetMessage`
- `Message::Webview`
- `Message::Application`
- `Message::EventLoopWindowTarget`

These are replaced by main-thread closures and `Message::TaskWithEventLoop`.

## Audit Results
A search across `apps/desktop/src-tauri` and the frontend for these terms returned **zero matches** in the actual source code (only matches in `BUILD_PLAN.md` and `NEWS_INBOX.md`). These names do exist in `tauri-runtime-wry` versions 2.11.4, 2.12.3 and 2.12.5 in the Cargo registry, which the build pulls in.

## Impact Assessment
- **App Code**: No impact. The application does not use these low-level runtime message types.
- **Plugins**: All used plugins are standard Tauri plugins. If any plugin depends on these types, they must be updated to their latest versions. Plugins are the remaining check.
- **Custom Runtime**: No custom runtime is implemented.

## Migration Steps
1. Update `tauri` and `tauri-build` versions in `apps/desktop/src-tauri/Cargo.toml` to `^2.14.0`.
2. Run `cargo update` to refresh the lockfile.
3. Run `cargo check` and `cargo test` to verify no regressions.
4. Perform a full build and smoke test of the desktop application.

## Conclusion
The migration is low-risk as the application does not directly utilize the removed runtime types.
