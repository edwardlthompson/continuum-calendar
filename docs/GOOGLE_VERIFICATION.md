# Google OAuth Verification Guide

## Scope Justification

### `https://www.googleapis.com/auth/calendar.events`
**Purpose:** Read and write calendar events for sync between Continuum Calendar and Google Calendar.
**Why needed:** This is the core functionality — users expect their events to appear in both places.
**What we access:** Event titles, times, locations, descriptions, attendees, recurrence rules.
**What we DON'T access:** Calendar settings, calendar lists (separate scope), or other Google services.

### `https://www.googleapis.com/auth/drive.appdata`
**Purpose:** Store encrypted event backups in the user's Google Drive App Data folder.
**Why needed:** Provides cross-device sync and disaster recovery without exposing the user's regular Drive files.
**What we access:** Only the hidden `appDataFolder` — users cannot see these files in the Drive UI.
**What we DON'T access:** Any other Drive files, folders, or user content.

## Privacy Policy & Homepage
- **Privacy Policy:** [TODO: Insert URL when published]
- **Homepage:** [TODO: Insert URL when published]

## Demo Video Shot List
1. **Consent screen** — Show the Google consent screen with the two scopes listed above
2. **Grant** — Click "Allow" and show the app receiving the callback
3. **Create event** — Create a test event in Continuum Calendar
4. **Sync** — Show the event appearing in Google Calendar (and vice versa)
5. **Revoke** — Go to Settings → Google → "Disconnect Google" and show the revocation

## CASA Tier 2 Self-Scan Checklist
- [ ] OAuth consent screen configured with accurate app name and logo
- [ ] Scopes are limited to what the app actually uses
- [ ] Privacy policy URL is accessible and describes data handling
- [ ] Homepage URL is accessible and describes the app
- [ ] Demo video covers all requested scopes
- [ ] No sensitive or restricted scopes are requested without justification
- [ ] App is not requesting scopes it doesn't use

## Brand Verification Notes
- App name must match across Google Cloud Console, privacy policy, and homepage
- Logo must be the same as the app's icon
- Support email must be monitored and respond to Google's verification team

## ⚠️ WARNING: Testing Status Limitations

**While the app is in "Testing" status:**
- Refresh tokens expire after **7 days**
- The app is capped at **100 test users**
- Every tester will be logged out weekly and must re-authenticate

**This will be mentioned in release notes until verification clears.**

## BYO Client ID Instructions (for non-developers)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Calendar API** and **Google Drive API**
4. Go to **APIs & Services → OAuth consent screen**
   - Choose **External** user type
   - Fill in app name, user support email, and developer contact info
5. Go to **APIs & Services → Credentials**
   - Click **Create Credentials → OAuth client ID**
   - Application type: **Desktop app**
   - Name: "Continuum Calendar (Personal)"
   - Click **Create**
6. Copy the **Client ID** (looks like `123456789-abc123.apps.googleusercontent.com`)
7. In Continuum Calendar: Settings → Google → "Use your own client ID"
   - Paste the Client ID
   - Click "Test connection" to verify it works

**Redirect URI:** `http://127.0.0.1` (the app handles this automatically)
