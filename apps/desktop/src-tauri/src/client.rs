//! Dual client identity: BYO (user-supplied) or official baked-in credentials.
//! Resolution order: 1) User-supplied client ID in keychain  2) Official client ID/secret.

use serde::{Deserialize, Serialize};

/// Official client credentials (baked in, safe to commit — not a secret).
const OFFICIAL_CLIENT_ID: &str = "YOUR_OFFICIAL_CLIENT_ID.apps.googleusercontent.com";
const OFFICIAL_CLIENT_SECRET: &str = "GOCSPX-your-official-secret";

#[derive(Clone, Serialize, Deserialize)]
pub struct ClientCredentials {
    pub client_id: String,
    pub client_secret: Option<String>,
}

/// Resolve credentials: BYO mode first, then official fallback.
pub fn resolve_credentials(byo_client_id: Option<String>, byo_client_secret: Option<String>) -> ClientCredentials {
    if let Some(id) = byo_client_id {
        // Validate shape: must end with .apps.googleusercontent.com
        if id.ends_with(".apps.googleusercontent.com") || id.starts_with("google-") {
            return ClientCredentials {
                client_id: id,
                client_secret: byo_client_secret,
            };
        }
    }
    ClientCredentials {
        client_id: OFFICIAL_CLIENT_ID.to_string(),
        client_secret: Some(OFFICIAL_CLIENT_SECRET.to_string()),
    }
}

/// Validate a user-supplied client ID shape before saving.
pub fn validate_client_id_shape(id: &str) -> Result<(), String> {
    if id.is_empty() {
        return Err("Client ID cannot be empty".into());
    }
    if !id.ends_with(".apps.googleusercontent.com") && !id.starts_with("google-") {
        return Err("Client ID must end with .apps.googleusercontent.com or start with google-".into());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn official_fallback_when_no_byo() {
        let creds = resolve_credentials(None, None);
        assert!(creds.client_id.ends_with(".apps.googleusercontent.com"));
        assert!(creds.client_secret.is_some());
    }

    #[test]
    fn byo_mode_with_valid_id() {
        let creds = resolve_credentials(
            Some("123456.apps.googleusercontent.com".into()),
            Some("secret".into()),
        );
        assert_eq!(creds.client_id, "123456.apps.googleusercontent.com");
        assert_eq!(creds.client_secret, Some("secret".into()));
    }

    #[test]
    fn byo_mode_ignores_invalid_id() {
        let creds = resolve_credentials(Some("invalid-id".into()), Some("secret".into()));
        assert!(creds.client_id.ends_with(".apps.googleusercontent.com"));
    }

    #[test]
    fn validate_shape_accepts_valid() {
        assert!(validate_client_id_shape("123.apps.googleusercontent.com").is_ok());
        assert!(validate_client_id_shape("google-abc123").is_ok());
    }

    #[test]
    fn validate_shape_rejects_invalid() {
        assert!(validate_client_id_shape("").is_err());
        assert!(validate_client_id_shape("not-valid").is_err());
    }
}
