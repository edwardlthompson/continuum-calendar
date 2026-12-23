use std::io::{Read, Write};
use std::net::TcpListener;
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

/// PKCE S256 code verifier (64 random bytes, base64url).
pub fn generate_code_verifier() -> String {
    let bytes: Vec<u8> = (0..64).map(|_| rand::random::<u8>()).collect();
    base64url_encode(&bytes)
}

/// PKCE S256 code challenge = base64url(SHA256(verifier)).
pub fn code_challenge(verifier: &str) -> String {
    use sha2::{Digest, Sha256};
    let hash = Sha256::digest(verifier.as_bytes());
    base64url_encode(&hash)
}

/// State token (32 random bytes, base64url).
pub fn generate_state() -> String {
    let bytes: Vec<u8> = (0..32).map(|_| rand::random::<u8>()).collect();
    base64url_encode(&bytes)
}

fn base64url_encode(bytes: &[u8]) -> String {
    use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
    URL_SAFE_NO_PAD.encode(bytes)
}

/// Single-use state store to prevent replay attacks.
static USED_STATES: std::sync::LazyLock<Mutex<std::collections::HashSet<String>>> =
    std::sync::LazyLock::new(|| Mutex::new(std::collections::HashSet::new()));

fn mark_state_used(state: &str) -> bool {
    if let Ok(mut states) = USED_STATES.lock() {
        if states.contains(state) {
            return false; // replay detected
        }
        states.insert(state.to_string());
        // Prune old states to prevent unbounded growth
        if states.len() > 1000 {
            let to_remove: Vec<_> = states.iter().take(states.len() - 500).cloned().collect();
            for s in to_remove {
                states.remove(&s);
            }
        }
        true
    } else {
        true // fail open if lock fails
    }
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OAuthCallbackPayload {
    code: String,
    state: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct OAuthErrorPayload {
    error: String,
    error_description: String,
}

/// Bind a loopback listener. Google redirects here; we emit `oauth-callback` or `oauth-error`.
#[tauri::command]
pub fn start_oauth_loopback(app: AppHandle) -> Result<u16, String> {
    let listener = TcpListener::bind("127.0.0.1:0").map_err(|e| e.to_string())?;
    listener.set_nonblocking(false).map_err(|e| e.to_string())?;
    let port = listener.local_addr().map_err(|e| e.to_string())?.port();
    let _ = listener.set_nonblocking(true);

    thread::spawn(move || {
        let deadline = std::time::Instant::now() + Duration::from_secs(300);
        loop {
            if std::time::Instant::now() > deadline {
                log::warn!("oauth loopback timed out waiting for redirect");
                break;
            }
            match listener.accept() {
                Ok((mut stream, _)) => {
                    if handle_oauth_conn(&app, &mut stream) {
                        break;
                    }
                }
                Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    thread::sleep(Duration::from_millis(50));
                }
                Err(e) => {
                    log::error!("oauth loopback accept error: {e}");
                    break;
                }
            }
        }
    });

    Ok(port)
}

/// POST the token form from native code so WebView CORS cannot block Google.
#[tauri::command]
pub fn google_oauth_token(body: String) -> Result<String, String> {
    if body.is_empty() || body.len() > 16_384 {
        return Err("Token request is empty or too large".into());
    }
    let resp = ureq::post("https://oauth2.googleapis.com/token")
        .set("Content-Type", "application/x-www-form-urlencoded")
        .timeout(Duration::from_secs(30))
        .send_string(&body);
    match resp {
        Ok(r) => r.into_string().map_err(|e| format!("Token exchange failed: {e}")),
        Err(ureq::Error::Status(code, r)) => {
            let text = r.into_string().unwrap_or_default();
            Err(summarize_token_error(code, &text))
        }
        Err(e) => Err(format!("Token exchange failed: {e}")),
    }
}

/// Open http(s)/mailto in the system default browser (Linux/Windows/macOS).
#[tauri::command]
pub fn open_external_url(url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.len() > 16_384 {
        return Err("URL is empty or too large".into());
    }
    let ok = trimmed.starts_with("https://")
        || trimmed.starts_with("http://")
        || trimmed.starts_with("mailto:");
    if !ok {
        return Err("Only http(s) and mailto URLs can be opened".into());
    }
    open::that_detached(trimmed).map_err(|e| format!("Could not open browser: {e}"))
}

fn handle_oauth_conn(app: &AppHandle, stream: &mut std::net::TcpStream) -> bool {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let mut buf = [0u8; 8192];
    let n = stream.read(&mut buf).unwrap_or(0);
    let req = String::from_utf8_lossy(&buf[..n]);
    let path = req
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .unwrap_or("/");

    if path.starts_with("/favicon") || !path.contains('?') {
        let _ = write_http(stream, 204, "");
        return false;
    }
    if let Some(err) = parse_oauth_error(path) {
        let body = format!(
            "<!DOCTYPE html><html><body style=\"font-family:system-ui;padding:2rem\">\
            <p>Google sign-in did not finish ({}) — return to Continuum Calendar.</p>\
            </body></html>",
            html_escape(&err.error)
        );
        let _ = write_http(stream, 200, &body);
        write_last_oauth_error(app, &format!("{} — {}", err.error, err.error_description));
        if let Err(e) = app.emit("oauth-error", err) {
            log::error!("failed to emit oauth-error: {e}");
        }
        return true;
    }
    if let Some(payload) = parse_oauth_query(path) {
        // PKCE state validation: reject replayed or missing state tokens
        if !mark_state_used(&payload.state) {
            let body = "<!DOCTYPE html><html><body style=\"font-family:system-ui;padding:2rem\">\
                <p>Google sign-in rejected (replayed state) — return to Continuum Calendar and try again.</p>\
                </body></html>";
            let _ = write_http(stream, 400, body);
            write_last_oauth_error(app, "OAuth state replay detected");
            if let Err(e) = app.emit("oauth-error", OAuthErrorPayload {
                error: "state_replay".into(),
                error_description: "The OAuth state token was already used. This may indicate a replay attack.".into(),
            }) {
                log::error!("failed to emit oauth-error for state replay: {e}");
            }
            return true;
        }
        let body = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>Signed in</title></head>\
            <body style=\"font-family:system-ui,sans-serif;padding:2rem;line-height:1.5;max-width:28rem\">\
            <h1 style=\"font-size:1.25rem;margin:0 0 0.5rem\">You're signed in</h1>\
            <p style=\"margin:0;color:#444\">You can close this tab and return to Continuum.</p>\
            </body></html>";
        let _ = write_http(stream, 200, body);
        if let Err(e) = app.emit("oauth-callback", payload) {
            log::error!("failed to emit oauth-callback: {e}");
        }
        if let Some(win) = app.get_webview_window("main") {
            let _ = win.set_focus();
        }
        return true;
    }
    let _ = write_http(stream, 204, "");
    false
}

fn write_last_oauth_error(app: &AppHandle, msg: &str) {
    if let Ok(dir) = app.path().app_log_dir() {
        let _ = std::fs::create_dir_all(&dir);
        let _ = std::fs::write(dir.join("oauth-last-error.txt"), msg);
    }
}

fn summarize_token_error(code: u16, text: &str) -> String {
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(text) {
        let err = v.get("error").and_then(|x| x.as_str()).unwrap_or("");
        let desc = v
            .get("error_description")
            .and_then(|x| x.as_str())
            .unwrap_or("");
        let parts = [err, desc].into_iter().filter(|s| !s.is_empty());
        let joined = parts.collect::<Vec<_>>().join(" — ");
        if !joined.is_empty() {
            return format!("Token exchange failed ({code}): {joined}");
        }
    }
    format!("Token exchange failed ({code})")
}

fn write_http(stream: &mut std::net::TcpStream, status: u16, body: &str) -> std::io::Result<()> {
    let reason = match status {
        200 => "OK",
        204 => "No Content",
        _ => "OK",
    };
    let resp = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    stream.write_all(resp.as_bytes())?;
    stream.flush()
}

fn html_escape(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}

fn parse_oauth_error(path: &str) -> Option<OAuthErrorPayload> {
    let q = path.split('?').nth(1)?;
    let mut error: Option<String> = None;
    let mut desc = String::new();
    for pair in q.split('&') {
        let mut parts = pair.splitn(2, '=');
        let k = parts.next()?;
        let v = urlencoding_decode(parts.next().unwrap_or(""));
        match k {
            "error" => error = Some(v),
            "error_description" => desc = v,
            _ => {}
        }
    }
    Some(OAuthErrorPayload {
        error: error?,
        error_description: desc,
    })
}

fn parse_oauth_query(path: &str) -> Option<OAuthCallbackPayload> {
    let q = path.split('?').nth(1)?;
    let mut code: Option<String> = None;
    let mut state: Option<String> = None;
    for pair in q.split('&') {
        let mut parts = pair.splitn(2, '=');
        let k = parts.next()?;
        let v = urlencoding_decode(parts.next().unwrap_or(""));
        match k {
            "code" => code = Some(v),
            "state" => state = Some(v),
            _ => {}
        }
    }
    Some(OAuthCallbackPayload {
        code: code?,
        state: state?,
    })
}

fn urlencoding_decode(s: &str) -> String {
    let mut out = Vec::with_capacity(s.len());
    let b = s.as_bytes();
    let mut i = 0;
    while i < b.len() {
        match b[i] {
            b'%' if i + 2 < b.len() => {
                if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                    out.push(v);
                    i += 3;
                    continue;
                }
                out.push(b[i]);
                i += 1;
            }
            b'+' => {
                out.push(b' ');
                i += 1;
            }
            c => {
                out.push(c);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Build the Google OAuth authorization URL with PKCE S256 parameters.
#[tauri::command]
pub fn build_google_auth_url(
    client_id: String,
    redirect_uri: String,
    code_challenge: String,
    state: String,
    scopes: Vec<String>,
) -> Result<String, String> {
    if client_id.is_empty() || redirect_uri.is_empty() || code_challenge.is_empty() || state.is_empty() {
        return Err("Missing required OAuth parameters".into());
    }
    let scope_str = scopes.join(" ");
    Ok(format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={}&redirect_uri={}&response_type=code&scope={}&state={}&code_challenge={}&code_challenge_method=S256&access_type=offline&prompt=consent",
        url_encode(&client_id),
        url_encode(&redirect_uri),
        url_encode(&scope_str),
        url_encode(&state),
        url_encode(&code_challenge),
    ))
}

/// Revoke a Google OAuth token. Calls oauth2.googleapis.com/revoke.
#[tauri::command]
pub fn revoke_google_token(token: String) -> Result<(), String> {
    if token.is_empty() || token.len() > 16_384 {
        return Err("Token is empty or too large".into());
    }
    let url = "https://oauth2.googleapis.com/revoke";
    let body = format!("token={}", url_encode(&token));
    let response = ureq::post(url)
        .set("Content-Type", "application/x-www-form-urlencoded")
        .timeout(Duration::from_secs(30))
        .send_string(&body)
        .map_err(|e| format!("revoke request failed: {e}"))?;
    if response.status() == 200 {
        Ok(())
    } else {
        Err(format!("revoke returned status {}", response.status()))
    }
}

fn url_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 3);
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            other => {
                out.push('%');
                let hi = (other >> 4) as u32;
                let lo = (other & 0xF) as u32;
                out.push(char::from_digit(hi, 16).unwrap().to_ascii_uppercase());
                out.push(char::from_digit(lo, 16).unwrap().to_ascii_uppercase());
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn url_encode_handles_special_chars() {
        assert_eq!(url_encode("hello world"), "hello%20world");
        assert_eq!(url_encode("a=b&c=d"), "a%3Db%26c%3Dd");
    }

    #[test]
    fn url_encode_passes_through_safe_chars() {
        assert_eq!(url_encode("abc-123_xyz.test~ok"), "abc-123_xyz.test~ok");
    }

    #[test]
    fn build_auth_url_contains_pkce_params() {
        let url = build_google_auth_url(
            "test.apps.googleusercontent.com".into(),
            "http://127.0.0.1:12345".into(),
            "challenge123".into(),
            "state456".into(),
            vec![
                "https://www.googleapis.com/auth/calendar.events".into(),
                "https://www.googleapis.com/auth/drive.appdata".into(),
            ],
        ).expect("valid params");
        assert!(url.contains("code_challenge=challenge123"));
        assert!(url.contains("code_challenge_method=S256"));
        assert!(url.contains("state=state456"));
        assert!(url.contains("access_type=offline"));
        assert!(url.contains("prompt=consent"));
        assert!(url.contains("client_id=test.apps.googleusercontent.com"));
    }

    #[test]
    fn build_auth_url_rejects_empty_params() {
        assert!(build_google_auth_url(
            "".into(),
            "http://127.0.0.1".into(),
            "challenge".into(),
            "state".into(),
            vec![],
        ).is_err());
    }

    #[test]
    fn mark_state_used_rejects_replay() {
        // Clear the static store first by using a fresh test
        let state = "unique_test_state_abc123";
        assert!(mark_state_used(state));
        assert!(!mark_state_used(state)); // replay should be rejected
    }
}
