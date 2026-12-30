//! Google OAuth token file in the app config dir.
//!
//! - Windows: the JSON is sealed with DPAPI (`CryptProtectData`, current-user scope) and stored
//!   as `dpapi1:<base64>`. Plaintext files from older builds are migrated on first load.
//! - Other platforms: plaintext JSON with mode 0600 on Unix (keychain support pending; see BUILD_PLAN).

use std::fs;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};

use base64::{engine::general_purpose::STANDARD, Engine as _};
use tauri::{AppHandle, Manager};

const FILE: &str = "google-tokens.json";
const MAX_BYTES: usize = 16_384;
/// Stored size cap: sealed blobs carry DPAPI overhead plus base64 expansion.
const MAX_STORED_BYTES: usize = MAX_BYTES * 2 + 1024;
const SEALED_PREFIX: &str = "dpapi1:";

fn vault_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_config_dir()
        .map_err(|e| format!("config dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("create config dir: {e}"))?;
    Ok(dir.join(FILE))
}

fn lock_owner_rw(path: &Path) -> Result<(), String> {
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let mut perms = fs::metadata(path)
            .map_err(|e| format!("token perms: {e}"))?
            .permissions();
        perms.set_mode(0o600);
        fs::set_permissions(path, perms).map_err(|e| format!("token chmod: {e}"))?;
    }
    let _ = path;
    Ok(())
}

fn is_sealed(stored: &str) -> bool {
    stored.starts_with(SEALED_PREFIX)
}

fn encode_sealed(blob: &[u8]) -> String {
    format!("{SEALED_PREFIX}{}", STANDARD.encode(blob))
}

fn decode_sealed(stored: &str) -> Result<Vec<u8>, String> {
    let body = stored
        .strip_prefix(SEALED_PREFIX)
        .ok_or_else(|| "token file is not sealed".to_string())?;
    STANDARD
        .decode(body)
        .map_err(|_| "token file is corrupt".to_string())
}

/// Turns the in-memory JSON into the bytes written to disk.
fn seal_for_disk(json: &str) -> Result<String, String> {
    if cfg!(windows) {
        Ok(encode_sealed(&platform::protect(json.as_bytes())?))
    } else {
        Ok(json.to_string())
    }
}

/// Reads the on-disk text back to JSON. Returns `(json, needs_migration)`.
fn open_from_disk(stored: &str) -> Result<(String, bool), String> {
    if is_sealed(stored) {
        let plain = platform::unprotect(&decode_sealed(stored)?)?;
        let json = String::from_utf8(plain).map_err(|_| "token data is not UTF-8".to_string())?;
        return Ok((json, false));
    }
    // Legacy plaintext file: on Windows it must be re-sealed.
    Ok((stored.to_string(), cfg!(windows)))
}

fn write_atomic(path: &Path, contents: &str) -> Result<(), String> {
    let tmp = path.with_extension("json.tmp");
    {
        let mut file = fs::File::create(&tmp).map_err(|e| format!("write tokens: {e}"))?;
        file.write_all(contents.as_bytes())
            .map_err(|e| format!("write tokens: {e}"))?;
        file.sync_all().map_err(|e| format!("sync tokens: {e}"))?;
    }
    lock_owner_rw(&tmp)?;
    fs::rename(&tmp, path).map_err(|e| format!("commit tokens: {e}"))?;
    lock_owner_rw(path)
}

#[tauri::command]
pub fn save_google_tokens(app: AppHandle, json: Option<String>) -> Result<(), String> {
    let path = vault_path(&app)?;
    match json {
        None => {
            if let Err(e) = fs::remove_file(&path) {
                if e.kind() != ErrorKind::NotFound {
                    return Err(format!("clear tokens: {e}"));
                }
            }
            Ok(())
        }
        Some(body) => {
            if body.len() > MAX_BYTES {
                return Err("token blob too large".into());
            }
            serde_json::from_str::<serde_json::Value>(&body)
                .map_err(|_| "token blob is not JSON".to_string())?;
            let stored = seal_for_disk(&body)?;
            write_atomic(&path, &stored)
        }
    }
}

#[tauri::command]
pub fn load_google_tokens(app: AppHandle) -> Result<Option<String>, String> {
    let path = vault_path(&app)?;
    let raw = match fs::read_to_string(&path) {
        Ok(s) => s,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(format!("read tokens: {e}")),
    };
    if raw.len() > MAX_STORED_BYTES {
        return Err("token blob too large".into());
    }
    let (json, needs_migration) = open_from_disk(&raw)?;
    if json.len() > MAX_BYTES {
        return Err("token blob too large".into());
    }
    if needs_migration {
        write_atomic(&path, &seal_for_disk(&json)?)?;
    }
    Ok(Some(json))
}

#[cfg(windows)]
mod platform {
    use std::ffi::c_void;
    use std::ptr::{null, null_mut};

    #[repr(C)]
    struct DataBlob {
        cb_data: u32,
        pb_data: *mut u8,
    }

    const CRYPTPROTECT_UI_FORBIDDEN: u32 = 0x1;

    #[link(name = "crypt32")]
    unsafe extern "system" {
        fn CryptProtectData(
            data_in: *const DataBlob,
            descr: *const u16,
            entropy: *const DataBlob,
            reserved: *mut c_void,
            prompt: *mut c_void,
            flags: u32,
            data_out: *mut DataBlob,
        ) -> i32;
        fn CryptUnprotectData(
            data_in: *const DataBlob,
            descr: *mut *mut u16,
            entropy: *const DataBlob,
            reserved: *mut c_void,
            prompt: *mut c_void,
            flags: u32,
            data_out: *mut DataBlob,
        ) -> i32;
    }

    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn LocalFree(mem: *mut c_void) -> *mut c_void;
    }

    fn take_blob(blob: DataBlob) -> Vec<u8> {
        if blob.pb_data.is_null() {
            return Vec::new();
        }
        // SAFETY: DPAPI allocates `cb_data` bytes at `pb_data` with LocalAlloc; we copy then free.
        unsafe {
            let bytes = std::slice::from_raw_parts(blob.pb_data, blob.cb_data as usize).to_vec();
            LocalFree(blob.pb_data as *mut c_void);
            bytes
        }
    }

    pub fn protect(plain: &[u8]) -> Result<Vec<u8>, String> {
        let input = DataBlob {
            cb_data: plain.len() as u32,
            pb_data: plain.as_ptr() as *mut u8,
        };
        let mut output = DataBlob { cb_data: 0, pb_data: null_mut() };
        // SAFETY: `input` borrows `plain` for the duration of the call; `output` is written by DPAPI.
        let ok = unsafe {
            CryptProtectData(
                &input,
                null(),
                null(),
                null_mut(),
                null_mut(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut output,
            )
        };
        if ok == 0 {
            return Err("token encryption failed (DPAPI)".into());
        }
        Ok(take_blob(output))
    }

    pub fn unprotect(sealed: &[u8]) -> Result<Vec<u8>, String> {
        let input = DataBlob {
            cb_data: sealed.len() as u32,
            pb_data: sealed.as_ptr() as *mut u8,
        };
        let mut output = DataBlob { cb_data: 0, pb_data: null_mut() };
        // SAFETY: as in `protect`; no description or prompt is requested.
        let ok = unsafe {
            CryptUnprotectData(
                &input,
                null_mut(),
                null(),
                null_mut(),
                null_mut(),
                CRYPTPROTECT_UI_FORBIDDEN,
                &mut output,
            )
        };
        if ok == 0 {
            return Err("token decryption failed (DPAPI)".into());
        }
        Ok(take_blob(output))
    }
}

#[cfg(not(windows))]
mod platform {
    pub fn protect(plain: &[u8]) -> Result<Vec<u8>, String> {
        Ok(plain.to_vec())
    }

    pub fn unprotect(sealed: &[u8]) -> Result<Vec<u8>, String> {
        Ok(sealed.to_vec())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sealed_prefix_round_trips() {
        let blob = b"\x01\x02sealed-bytes";
        let stored = encode_sealed(blob);
        assert!(is_sealed(&stored));
        assert_eq!(decode_sealed(&stored).unwrap(), blob);
    }

    #[test]
    fn plaintext_json_is_not_treated_as_sealed() {
        let json = r#"{"access_token":"x"}"#;
        assert!(!is_sealed(json));
        let (opened, _) = open_from_disk(json).unwrap();
        assert_eq!(opened, json);
    }

    #[test]
    fn corrupt_sealed_body_is_rejected() {
        assert!(decode_sealed("dpapi1:%%%not-base64").is_err());
    }

    #[test]
    fn dpapi_or_identity_round_trip() {
        let json = r#"{"refresh_token":"abc"}"#;
        let stored = seal_for_disk(json).unwrap();
        let (opened, needs_migration) = open_from_disk(&stored).unwrap();
        assert_eq!(opened, json);
        assert!(!needs_migration);
    }

    #[cfg(windows)]
    #[test]
    fn dpapi_output_is_not_plaintext() {
        let json = r#"{"refresh_token":"very-secret-value"}"#;
        let stored = seal_for_disk(json).unwrap();
        assert!(is_sealed(&stored));
        assert!(!stored.contains("very-secret-value"));
    }
}
