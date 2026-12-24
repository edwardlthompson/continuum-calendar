use tauri::Emitter;
use tauri_plugin_updater::UpdaterExt;

#[tauri::command]
pub async fn check_for_updates(
    app: tauri::AppHandle,
) -> Result<serde_json::Value, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;

    let update = updater
        .check()
        .await
        .map_err(|e| e.to_string())?;

    if let Some(update) = update {
        let version = update.version.clone();
        let body = update.body.clone().unwrap_or_default();

        // Emit update-available with version info
        app.emit("update-available", serde_json::json!({
            "version": version,
            "body": body,
        }))
        .map_err(|e| e.to_string())?;

        return Ok(serde_json::json!({
            "status": "available",
            "version": version,
            "body": body,
        }));
    }

    // No update available
    app.emit("update-not-available", ()).map_err(|e| e.to_string())?;
    Ok(serde_json::json!({ "status": "up-to-date" }))
}

#[tauri::command]
pub async fn install_update(
    app: tauri::AppHandle,
) -> Result<(), String> {
    let updater = app.updater().map_err(|e| e.to_string())?;

    let update = updater
        .check()
        .await
        .map_err(|e| e.to_string())?;

    if let Some(update) = update {
        // Emit progress events
        let _ = app.emit("update-download-progress", ());

        update
            .download_and_install(
                |downloaded, total| {
                    let _ = app.emit("update-download-progress", serde_json::json!({
                        "downloaded": downloaded,
                        "total": total,
                    }));
                },
                || {
                    let _ = app.emit("update-restart-required", ());
                },
            )
            .await
            .map_err(|e| e.to_string())?;
    }

    Ok(())
}

/// Validates and records a dismissal. The frontend owns persistence (localStorage);
/// this command rejects malformed input so a bad value never reaches storage.
#[tauri::command]
pub fn dismiss_update(version: String) -> Result<(), String> {
    if !is_release_version(&version) {
        return Err(format!("invalid version to dismiss: {version:?}"));
    }
    log::info!("Update dismissed for version: {}", version);
    Ok(())
}

/// Accepts `MAJOR.MINOR.PATCH` with an optional `-prerelease` suffix of
/// ASCII alphanumerics, dots and hyphens.
fn is_release_version(v: &str) -> bool {
    let (core, pre) = match v.split_once('-') {
        Some((core, pre)) => (core, Some(pre)),
        None => (v, None),
    };
    let parts: Vec<&str> = core.split('.').collect();
    let core_ok = parts.len() == 3
        && parts
            .iter()
            .all(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit()));
    let pre_ok = match pre {
        None => true,
        Some(p) => {
            !p.is_empty()
                && p.bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'-')
        }
    };
    core_ok && pre_ok
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dismiss_rejects_blank_version() {
        assert!(dismiss_update("   ".to_string()).is_err());
        assert!(dismiss_update(String::new()).is_err());
    }

    #[test]
    fn dismiss_rejects_non_version_text() {
        assert!(dismiss_update("../../evil".to_string()).is_err());
        assert!(dismiss_update("1.0".to_string()).is_err());
        assert!(dismiss_update("1.0.1 extra".to_string()).is_err());
    }

    #[test]
    fn dismiss_accepts_release_versions() {
        assert!(dismiss_update("1.0.1".to_string()).is_ok());
        assert!(dismiss_update("2.0.0-beta.1".to_string()).is_ok());
    }
}
