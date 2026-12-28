# Continuum Calendar — HUMAN checklist (GitHub public)

> **Distribution target:** GitHub Releases only (Windows EXE + Linux `.deb` + FOSS Android APK).
> F-Droid, Winget, Flatpak, and Play Store are **out of scope** for this ship.
> Run commands from repo root: `cd "C:\Users\edwar\Continuum Calendar"` (Windows) or the Linux clone path.
> On Windows: `.\scripts\...` or `pwsh -File .\scripts\...` — not bare `pwsh scripts\...`.
> Brand: [`docs/BRAND.md`](BRAND.md) · OAuth: [`docs/GOOGLE_API_SETUP.md`](GOOGLE_API_SETUP.md) · Board: [`BUILD_PLAN.md`](../BUILD_PLAN.md)

**Do not commit** `.env`, `local.properties`, keystores, or client secrets.

**Product stance (2026-08-12):** Feature work is treated as complete for a first public cut. Remaining work is packaging, legal, OAuth for *end users*, and cutting the Release — not new features. Maintainer Android Sync / Custom URI setup is **done** (removed from this checklist).

---

## Already done (do not redo)

| Item | Status |
|------|--------|
| Package id `org.continuumcalendar.app` (+ `.debug`) | ✅ |
| Continuum ∞ brand (flat app icon + neon marketing/splash) | ✅ |
| Fastlane en-US + mobile README → Continuum | ✅ |
| Commons “fake version” gate patched for Continuum package | ✅ |
| Maintainer Google OAuth / Sync with desktop (debug) | ✅ |
| GitHub repo is **public** | ✅ (`edwardlthompson/continuum-calendar`) |
| LICENSE copyright Edward Thompson | ✅ |
| Consent privacy URL + Continuum `docs/PRIVACY.md` | ✅ (URL live; `main` text updates after push) |
| F-002 Desktop + Android debug + **release** Android client (`org.continuumcalendar.app`, custom URI) | ✅ (2026-09-11) |
| F-003 token vault + EncryptedSharedPreferences | ✅ (2026-09-11) |
| Quarterly ROADMAP review | ✅ (2026-09-11) |
| Linux `.deb` on GitHub Release `v1.1.0` | ✅ (2026-09-13; `continuum-calendar_1.0.0_amd64.deb`) |
| Windows EXE + FOSS APK on GitHub Release `v1.0.0` | ✅ (2026-09-11; copied 0.17.3 EXE + 1.10.7 APK) |
| Windows EXE + FOSS APK on GitHub Release `v1.1.1` | ✅ (2026-09-13; NSIS `Continuum-Calendar-1.0.0_x64-setup.exe` + signed FOSS APK) |
| Maintainer release keystore on this Linux host + GitHub `release-signing` | ✅ (2026-09-11; SHA-1 registered on Google Android OAuth 2026-09-13) |
| OP13 (`8bf09993`) signed release 1.0.0 / vc26 | ✅ (2026-09-13; uninstalled 1.10.7 first) |
---

## Priority for first public GitHub Release

| # | Item | Blocks ship? | Effort |
|---|------|--------------|--------|
| 1 | Public Desktop + Android clients in **release** builds (no secret) | **Yes** (Sign in for strangers) | ~30–60 min |
| 2 | Privacy Policy + LICENSE copyright | **Yes** (legal / consent URL) | ~20 min |
| 3 | Cut GitHub Release (desktop + FOSS APK) | **Yes** (distribution) | ~30–60 min |
| 4 | Upload GitHub **Social preview** neon image | Soft — do before sharing the repo link | ~2 min |
| 5 | Approve F-003 secure token storage (or accept risk for v1) | Soft — approve in chat | 2 min |
| 6 | Repo harden (Dependabot + branch protection) | Soft for v1 | ~10 min |
| 7 | Triage Dependabot mediums (F-009) | Soft for v1 | ~15–30 min |
Agent polish (not HUMAN, not required for GitHub-only v1): Commons About / Fossify suite CTAs — Sprint 6 `android-fossify-debrand`. Other-locale FAQ DAVx5 — Sprint 6 `android-faq-locales`.

---

## Resolved human decisions (2026-12-27)

All 4 decisions resolved: **D1 B**, **D2 A**, **D3 B**, **D4 A**. See [`BUILD_PLAN.md`](../BUILD_PLAN.md) for the ✅ status updates. Archived below for reference.

### D1 — Android developer verification (BUILD_PLAN row 2)

Deadline: **January 2027**. Google will refuse to install unverified sideloaded APKs on certified Android devices unless the package name + signing-key SHA-256 are registered.

| Option | What it means | Cost | Trade-off |
|--------|---------------|------|-----------|
| **A — Register** the package name `org.continuumcalendar.app` + release-keystore SHA-256 in an Android Developer Console | Keeps plain-APK sideloading working for all users past Jan 2027 | One-time console step + account fee; SHA-256 must match `docs/HUMAN_REMAINING.md` §1.3 (`4A:93:68:…:82`) | Ties the release key to a Google account; a keystore rotation means re-registering |
| **B — Document the "advanced flow"** sideload escape hatch in the README (user confirms a warning screen, or installs before the deadline) | Zero account, zero fee, zero Google dependency | ~20 min doc edit | Every future install becomes a multi-tap warning flow; some users just give up |
| **C — Do both**: register now, ship the README note as fallback | Maximum install success rate | A + B | Slightly redundant |

**Recommended: B.** This is a FOSS, GitHub-Releases-only project with no Play Store presence; adding a Google account dependency to the release path for a warning-screen bypass is a poor trade. Register (A/C) only if download numbers show real sideload volume.

### D2 — Dependabot alerts on inactive repos (BUILD_PLAN row 10)

GitHub moves Dependabot alerts to cold storage when a repo has no push/tag for a year, which silently turns off vulnerability scanning.

| Option | What it means | Cost | Trade-off |
|--------|---------------|------|-----------|
| **A — Land any real commit** (or tag the next release) within the window | Keeps the repo "active", alerts stay live, no settings change | Free; you already have uncommitted work | Needs an actual push decision from you |
| **B — Restore alerts after they archive** via the repo's Dependabot settings | Manual, repeatable recovery | A few clicks each time it happens | You find out about CVEs only after the fact; easy to forget |
| **C — Do nothing**, accept cold storage | Zero effort | Free | No vulnerability scanning on a repo that ships binaries to users |

**Recommended: A.** This repo actively ships desktop and Android binaries, so silent loss of CVE scanning is the real risk. Landing the pending commit/tag costs nothing and solves it permanently.

### D3 — Thunderbird 162 Microsoft Graph support (BUILD_PLAN row 13)

Thunderbird 162 added Microsoft Graph as a calendar/contacts backend. This is an evaluation row for a future Outlook / Microsoft 365 connector.

| Option | What it means | Cost | Trade-off |
|--------|---------------|------|-----------|
| **A — Commit to a Graph connector now** | Second major provider next to Google | Multi-sprint: OAuth app registration, Graph calendar + contacts scopes, sync mapping, tests | Large scope while the Google path still has open verification work |
| **B — Record the finding and close the row** as research-complete | Keeps the option on record without committing | A few minutes | Nothing ships; revisit when a user actually asks |
| **C — Skip Microsoft entirely** | Stay Google-only | Free | Closes the door deliberately |

**Recommended: B.** Microsoft Graph auth for a device-local FOSS app means another tenant/app registration and consent flow — disproportionate while `Google OAuth CASA Tier 2` is still paused. B preserves the research without spending a sprint.

### D4 — Blocked `❌` Android release row (Sprint 55, `BUILD_PLAN.md`)

`assembleRelease` / `packageRelease` report BUILD SUCCESSFUL but emit no `.apk`/`.aab`; `lintRelease` finds 74 `NewApi` errors needing core-library desugaring; signing needs `GOLDENPATH_UPLOAD_STORE_FILE` which is not set locally.

| Option | What it means | Cost | Trade-off |
|--------|---------------|------|-----------|
| **A — Add core-library desugaring + `androidx.core` bump, fix the 74 `NewApi` errors, then release-sign** | Proper fix; unblocks future releases too | Largest: build-file edits, retest, keystore env var | Touches the Android build config — needs a real device/emulator smoke |
| **B — Ship a debug-signed FOSS APK** on the release as an interim asset | Gets a real binary onto the release today | Small | Debug keys are not for distribution; users must uninstall to upgrade later |
| **C — Ship desktop-only this release** and defer the Android asset | Honest, zero risk | Small | Leaves the `❌` row and the Argus chore open |

**Recommended: A.** The 74 `NewApi` errors will block *every* future release, not just this one, so a workaround (B) or a deferral (C) only postpones the same wall. A also clears the `[HUMAN][PC]` Argus chore once `GOLDENPATH_UPLOAD_STORE_FILE` is set.

---

## 1) Public OAuth for end users (F-002)

Strangers must only tap **Sign in** — they must not create a Cloud project. Ship Continuum’s OAuth clients baked into release binaries (end users never open Google Cloud). **Desktop** Release EXEs must bake both Client ID and the installed-app Client Secret (Google’s token endpoint rejects Desktop clients without it; see DECISION_LOG 2026-08-15). **Android** Release APKs ship Client ID only — never bake `client_secret` into the APK.

### 1.1 Consent screen

1. [OAuth consent screen](https://console.cloud.google.com/apis/credentials/consent) → **External**.
2. App name: `Continuum Calendar`.
3. Scopes:

```
https://www.googleapis.com/auth/calendar
https://www.googleapis.com/auth/contacts.readonly
https://www.googleapis.com/auth/drive.appdata
https://www.googleapis.com/auth/tasks

```

4. While **Testing**: add every GitHub downloader’s Google account as a test user, **or** start verification for wide use.
5. Privacy Policy URL → set after §2 (GitHub Pages or stable repo URL).

### 1.2 Desktop client

1. Credentials → **OAuth client ID → Desktop app**.
2. Local maintainer machine only (gitignored):

```powershell
python scripts/set-desktop-google-client-id.py PASTE_DESKTOP_CLIENT_ID.apps.googleusercontent.com PASTE_DESKTOP_CLIENT_SECRET
# Creates/updates apps/desktop/.env — do not commit
# Linux one-click Sign-in (bake into release install):
cd apps/desktop; npm run install:local
# Or overnight iterate without install:
npm run tauri:dev -w @continuum/desktop

```

3. For **public Release builds**: add GitHub Actions secrets `VITE_GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_SECRET` (Desktop OAuth client). Desktop NSIS/Deb workflows run `scripts/ci-write-desktop-oauth-env.py` before `tauri:build` and **fail** if either secret is empty. Never commit `.env`.

### 1.3 Android client in ship APK

Release `applicationId`: `org.continuumcalendar.app` + **release** keystore SHA-1. On that Android client, enable **Custom URI scheme** (Advanced settings). Bake the client id into release builds (CI secret — never commit).

**Current maintainer key (2026-09-11, this Linux host):** `$HOME/keys/continuum-release.jks`, alias `continuum`. SHA-1 `4A:93:68:05:E1:8F:43:28:E0:31:33:B2:CD:8B:E4:AF:71:70:E2:82`. GitHub Environment `release-signing` holds the same material (not default CI). SHA-1 registered on the Google Android OAuth client **Continuum Calendar Android** (2026-09-13). Off-box copies: GitHub `release-signing` secrets + private Google Drive folder `Continuum Calendar release-keystore backup`. Gitignored local wiring: `apps/mobile/keystore.properties`.

**Lost v0.16.2 key** (still on some sideloaded `org.continuumcalendar.app` installs): SHA-1 `72:40:1C:C3:82:8B:26:80:6A:D2:C1:F3:B9:97:52:76:13:C0:7F:4F`. A new key **cannot** update those APKs — uninstall the release app first, or keep using `org.continuumcalendar.app.debug`.

**Done 2026-09-13:** Android client **Continuum Calendar Android** (`org.continuumcalendar.app`) SHA-1 updated to the current maintainer key. Custom URI scheme stays on. Bake with `python scripts/set-android-google-client-id.py --release <ID>` (gitignored `continuum.google.android.release.client.id`). Debug APKs keep using a debug Android client or the Desktop fallback.

```text
[HUMAN] F-002 done: Desktop Release bakes ID+secret via CI secrets; Android APK bakes ID only. Consent screen scopes set.

```

---

## 2) Privacy Policy + LICENSE

### 2.1 LICENSE (root MIT)

Edit [`LICENSE`](../LICENSE) — replace template line:

```text
Copyright (c) 2026 agent-project-bootstrap contributors

```

with your copyright, e.g. `Copyright (c) 2026 Edward Thompson` (or your org).
Keep `apps/mobile/` as **GPL-3** (Fossify fork); do not relicense the Android tree as MIT.

### 2.2 Privacy Policy

Rewrite [`docs/PRIVACY.md`](PRIVACY.md) from the template into Continuum product language. Minimum:

| Data | Purpose | Where |
|------|---------|--------|
| Google OAuth tokens | Calendar / Contacts / Drive App Data / Tasks | Device (harden after F-003) |
| Calendar events | Sync & display | Device + user’s Google account |
| Continuum settings JSON | Peer sync | Google Drive **App Data** (app-private) |
| Update check metadata | Optional update check | GitHub Releases API — no PII |
Publish a stable HTTPS URL (e.g. GitHub Pages `…/PRIVACY` or `docs/PRIVACY.md` on default branch) and paste it into the OAuth consent screen.

```text
[HUMAN] Privacy + LICENSE updated for Continuum; consent screen privacy URL set to <URL>.

```

---

## 3) Cut the first GitHub Release

**Channel:** GitHub Releases only — attach:

- Windows desktop installer / bundle (Tauri NSIS EXE)
- Linux `.deb` (`continuum-calendar_{version}_amd64.deb` via `npm run tauri:build` + `npm run rename:deb`)
- FOSS Android APK (`org.continuumcalendar.app`, signed with your release keystore)
- Optional: SBOM if CI already produces one

### 3.1 Optional but recommended — rename the repo

Current remote: `edwardlthompson/agent-project-bootstrap`. For a public Continuum product, rename to something like `Continuum-Calendar` (GitHub → Settings → General → Repository name) and update clone URLs / About ([`docs/GITHUB_ABOUT.md`](GITHUB_ABOUT.md)).

### 3.2 Preflight

```powershell
python scripts/agent-run.py check-repo-hygiene
# Local gates you normally trust before ship — e.g.:
# python scripts/agent-run.py validate-bootstrap -- --quick

```

Confirm Release artifacts were built **with** public Client IDs and **without** secrets (§1).

### 3.3 Publish

Use your usual Release Please / `gh release create` / Actions release workflow. Tag e.g. `v1.0.0` (or `v0.9.0` if you want a soft launch). Release notes should mention:

- GitHub-only distribution
- Google Sign-in requires the Continuum OAuth consent (Testing vs verified)
- Android is GPL-3 (Fossify lineage); desktop/docs MIT
- How to install APK (sideload) and desktop

```text
[HUMAN] First GitHub Release published: v0.16.2 with desktop + FOSS APK.
https://github.com/edwardlthompson/continuum-calendar/releases/tag/v0.16.2

```

---

## 4) GitHub Social preview (neon marketing image)

GitHub **does not expose an API** to set the repo Social preview image — it must be uploaded in the UI. Image is already in the repo; use the helper to open Settings + the file:

```powershell
cd "C:\Users\edwar\Continuum Calendar"
.\scripts\open-github-social-preview.ps1
# optional: .\scripts\open-github-social-preview.ps1 -Repo YOUR_USER/Continuum-Calendar

```

Manual path if you skip the script:

1. Open `https://github.com/<owner>/<repo>/settings` → scroll to **Social preview** → **Edit** → **Upload an image…**
2. Upload [`docs/brand/github-social-neon-upload.jpg`](brand/github-social-neon-upload.jpg) (1280×640, under 1 MB — GitHub’s limit).
   Full-res master remains [`docs/brand/github-social-neon.png`](brand/github-social-neon.png).

```text
[HUMAN] GitHub social preview set to docs/brand/github-social-neon-upload.jpg

```

---

## 5) Secure token storage (F-003) — approve or defer

Today tokens may live in less-hardened stores. For a cautious public v1, approve so the agent can implement next:

| Platform | Approach |
|----------|----------|
| Desktop (Tauri) | OS keychain / encrypted plugin store |
| Android | `EncryptedSharedPreferences` (or equivalent) for Continuum OAuth tokens |

```text
[HUMAN] F-003 approved: encrypted OS-backed storage on desktop + EncryptedSharedPreferences on Android. Agent may implement after Release if deferred.

```

Or explicitly defer:

```text
[HUMAN] F-003 deferred for v1 GitHub ship; tracked as follow-up. Accepting higher token-storage risk until implemented.

```

---

## 6) GitHub security (soft for v1)

```powershell
gh auth status
.\scripts\setup-github-repo.ps1
# optional: .\scripts\setup-github-repo.ps1 -Repo YOUR_USER/Continuum-Calendar

```

Enable Dependabot alerts, private vulnerability reporting, and `main` branch protection (required checks as the script / UI lists). About blurb: [`docs/GITHUB_ABOUT.md`](GITHUB_ABOUT.md).

```text
[HUMAN] Dependabot alerts + private vulnerability reporting + branch protection enabled on main.

```

---

## 7) Dependabot triage (F-009) — soft for v1

Playbook: [`docs/SECURITY_TRIAGE.md`](SECURITY_TRIAGE.md).

```powershell
gh browse --settings
# or open …/security/dependabot on the Continuum repo

```

```text
[HUMAN] F-009: Dependabot mediums triaged (fixed or deferred with DECISION_LOG rationale).

```

---

## Explicitly deferred (not part of this ship)

| Item | Why deferred |
|------|----------------|
| F-Droid submission | GitHub-only distribution |
| Winget / Flatpak / other package indexes | GitHub-only distribution |
| Google Play | FOSS / sideload path |
| Commons About full debrand | Agent follow-up; does not block install from Releases |
| Non-en Fastlane locale polish | No store listing this ship |
| Weekly / quarterly maintenance | After v1 is live |
---

## Quick reference

| What | URL / path |
|------|------------|
| Credentials | https://console.cloud.google.com/apis/credentials |
| Consent screen | https://console.cloud.google.com/apis/credentials/consent |
| Set desktop client | `python scripts/set-desktop-google-client-id.py <id> [secret]` |
| Set Android client | `python scripts/set-android-google-client-id.py <id>` |
| Release keystore SHA-1 | `4A:93:68:05:E1:8F:43:28:E0:31:33:B2:CD:8B:E4:AF:71:70:E2:82` (`$HOME/keys/continuum-release.jks`) |
| GitHub harden | `.\scripts\setup-github-repo.ps1` |
| GitHub social preview helper | `.\scripts\open-github-social-preview.ps1` |
| Social upload (≤1 MB) | [`docs/brand/github-social-neon-upload.jpg`](brand/github-social-neon-upload.jpg) |
| Privacy draft | [`docs/PRIVACY.md`](PRIVACY.md) |
| Security triage | [`docs/SECURITY_TRIAGE.md`](SECURITY_TRIAGE.md) |
---

## After you finish a block

Paste the matching `[HUMAN] …` line in chat (or mark ✅ in `BUILD_PLAN.md`). The agent can then bake release Client IDs, implement F-003, finish About debrand, and help draft the Release — without re-asking for Cloud Console clicks you already did.
