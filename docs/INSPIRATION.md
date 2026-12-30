# Continuum Calendar — Feature Inventory & FOSS Inspiration Registry

> Steady reference file for **News Bot** release tracking and **Continuum Calendar** architecture/UX mining.
> Any `https://github.com/<owner>/<repo>` link below can be polled by News Bot via `releases.atom` or `gh release list -R <owner>/<repo>` to surface new upstream releases, sync improvements, and UI patterns into [`NEWS_INBOX.md`](NEWS_INBOX.md).

---

## Part 1: Continuum Calendar — Complete Function, Feature & Operation Inventory

### 1. Core Encrypted Sync & Storage (`packages/core`)
- **AES-256-GCM Encryption (`encryption.ts`, `crypto.ts`):** `deriveKey` (PBKDF2), `generateSalt`, `generateNonce`, `encryptPayload`, `decryptPayload`, `encryptRecord`, `decryptRecord`.
- **Conflict-Free Merging (`merge.ts`):** `mergeRecords()` pure LWW/deviceId tie-break over `EventRecord` (`id`, `rev`, `deviceId`, `deleted`/tombstone, `payload`, `conflict`).
- **Per-Event Drive Storage (`driveClient.ts`, `eventStore.ts`):** `DriveClient` (`DriveFileRef`, `DriveChangesResponse`), `eventFilePath`, `splitEvents`, `migrateToPerEvent`, `conflictSafeWrite`, `SyncLog`, and `migrateToEncrypted` (resumable unencrypted-to-encrypted migration).

### 2. Shared Calendar Domain & Scheduling (`packages/shared`)
- **Agenda & Rolling Week (`agenda.ts`, `agendaFold.ts`, `agendaHeaders.ts`):** `buildAgendaSections`, `splitDayEventsAtNow`, `todayAgendaPhase` (`active` → `open` → `empty`), `dayHasTimedEvents`, `dayShouldShowOpen`, `collapseEmptyAgendaSections` (max 7 explicit Open days), `formatAgendaSectionTitle` (`Today · Tuesday, August 11`).
- **Conflict Detection & Meeting Proposals (`conflicts.ts`, `proposeTimes.ts`):** `detectConflicts`, `conflictsForEvent`, `isTimedBusyEvent`, `isCrossSourceConflict`, `crossSourceConflicts`, `suggestConflictFreeTime`, `uniqueConflictDates`, `peekNextConflictDate`, `earliestConflictTimeOnDate`, `proposeMeetingTimes`.
- **Recurrence Engine (`recurrence.ts`, `recurrenceExpand.ts`):** `rruleFromFreq`, `rruleFromParts`, `freqFromRrule`, `monthlyModeFromRrule`, `untilFromRrule`, `seriesEventId`, `occurrenceDateKey`, `expandRecurringEvents`, `applyRecurrenceEdit` (`this` / `following` / `all`).
- **Local Events & Peer Sync (`localEvents.ts`, `settingsSync.ts`):** `emptyLocalEventsEnvelope`, `mergeLocalEventsPayload`, `filterContinuumOwnedCalendars`, `filterContinuumOwnedEvents`, `hashSettings`, `mergeSettings`, `prepareSettingsWrite`, `shouldApplyRemote`, `decidePeerReconcile`.
- **Birthdays & Today Badge (`birthdays.ts`, `todayBadge.ts`):** `isBirthdayCalendarLabel`, `isBirthdayCalendarEntry`, `isContactBirthdayEvent`, `remainingTodayCount`, `nextRemainingTickMs`.

### 3. Desktop App (`apps/desktop` — React + FullCalendar + Tauri)
- **Views & Navigation:** `AgendaView`, `RollingWeekView` (configurable `weeklyViewDays`, `rollingWeekFromToday`), FullCalendar Month/Week/Year grid (`gridMove.ts`, `weekNav.ts`, `lastMainView.ts`), `CommandPalette` (`/` search & hotkeys via `useDesktopHotkeys`), `CalendarSidebar` + `CalendarVisibilityList` + default write calendar (`★`).
- **Event Authoring & Viewing:** `EventDetailCard` (view-first), `EventEditor` (`EventDetailsFields`, `DateTimeLocalField`, `DateTimePopovers`, `RecurrenceScopeDialog`), `AttendeeField` (People API contacts autocomplete), `LocationField` + `LocationMapPreview` + `MapOpenChooser` (Photon geocoding + OSM static map preview), `countdown.ts` live countdowns, `LinkifiedText`.
- **Google, CalDAV & ICS Integration:** `googleAuth.ts` (PKCE S256 + `tokenStore.ts`), `googleCalendar.ts` (multi-calendar `calendarList` + `googleSeriesEdit.ts` + `googleCalendarSyncIds.ts`), `googleTasks.ts` (Tasks due-date all-day rows), `caldav.ts` / `caldavParse.ts` / `caldavSync.ts`, `ics.ts` / `icsImport.ts` / `icsSubscribe.ts` (`.ics` file & `webcal://` URL subscriptions), `holidayPacks.ts` (US/CA/GB/DE).
- **Peer Sync, Duplicates & Settings:** `localEventsSync.ts`, `settingsSync.ts`, `overlaySync.ts`, `peerSyncControl.ts`, `duplicateEvents.ts`, `duplicateCleanup.ts`, `duplicateSelection.ts`, `SettingsDuplicates.tsx` + `DuplicateEventList.tsx` (per-row review checkboxes, Select all / Unselect all, confirmed local delete with peer tombstones, imported Google birthday cleanup).
- **Desktop OS Shell (`apps/desktop/src-tauri/src/`):** `tray.rs` & `tray_promote.rs` (Windows taskbar badge + Linux/Windows tray tooltip), `updater.rs` (in-app update check), `autostart_guard.rs` / `loginAutostart.ts`, `window_behavior.rs`, `default_calendar.rs` (`claimDefaultCalendar.ts`), `location.rs` (`ureq` Photon proxy), `token_vault.rs`, `continuumLogger.ts`, `pendingCrash.ts`, `privacy-report/sanitize.ts`, `issueFormUrl.ts`.

### 4. Android App (`apps/mobile` — GPL-3.0 Fossify Fork + Continuum Modules)
- **Views & Widgets:** Fossify Day/Week/Month/Year/EventsList views + `RollingWeek.kt`, `AgendaEmptyDays.kt` (`Open` empty days), `TodayAgendaPhase.kt`, `RollingWeekWidgetProvider.kt`, `MyWidgetDateProvider.kt`, `MyWidgetListProvider.kt`, `WidgetMonthlyConfigureActivity.kt`, `EventTitleMarquee.kt`, `HighRefreshDisplay.kt`.
- **Sync, Auth & Peer Remote:** `ContinuumGoogleAuth.kt` + `ContinuumLoopbackOAuth.kt` + `ContinuumTokenStore.kt` + `ContinuumTokenExchangeWorker.kt`, `ContinuumSyncWorker.kt`, `ContinuumSettingsPoller.kt` + `ContinuumSettingsSync.kt`, `ContinuumLocalEventsSync.kt` + `ContinuumLocalEventTombstones.kt`, CalDAV via `CalendarContract`.
- **Scheduling, Filtering & Privacy:** `ContinuumConflict.kt`, `FreeSlots.kt`, `ProposeTimes.kt`, `ContinuumScheduling.kt`, `ContinuumBirthdayFilter.kt`, `ContinuumLocationSearch.kt`, `ContinuumNotify.kt`, `ContinuumPrivacy.kt`, `ContinuumDiagnostics.kt`, `ContinuumAppUpdates.kt` / `ContinuumGithubRelease.kt`.

### 5. Compose Multiplatform Track (`kmp/`)
- Shared Kotlin Multiplatform agenda + `Open` empty days (`kmp/shared`, `kmp/desktopApp`, `kmp/androidApp`), targeting parity with desktop/Android core agenda flows.

---

## Part 2: GitHub Inspiration & Code-Mining Registry (News Bot Watchlist)

> **Total verified repositories:** 256 across 6 focus areas. License compatibility note: `apps/mobile` is **GPL-3.0-only**; `packages/*`, `apps/desktop`, and `kmp/` are **MIT** (do not copy AGPL/GPL code directly into MIT packages — use MIT/Apache-2.0/BSD/ISC code or clean-room patterns).

### A. Full FOSS Calendar Apps (UX/UI & Architecture)
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [pbek/QOwnNotes](https://github.com/pbek/QOwnNotes) | 6022 | C++ | gpl-2.0 | QOwnNotes is a plain-text file notepad and todo-list manager with Markdown support and Nextcloud / ownCloud integration. |
| [pimutils/khal](https://github.com/pimutils/khal) | 3108 | Python | mit | :calendar: CLI calendar application |
| [postalsys/emailengine](https://github.com/postalsys/emailengine) | 2264 | JavaScript | other | Self-hosted API for the email, calendars and contacts in Gmail, Microsoft 365 and IMAP accounts |
| [Alinto/sogo](https://github.com/Alinto/sogo) | 2206 | Objective-C | gpl-2.0 | SOGo is a very fast and scalable modern collaboration suite (groupware). It offers calendaring, address book management, and a full-featured |
| [react-component/calendar](https://github.com/react-component/calendar) | 1702 | JavaScript | mit | React Calendar |
| [nextcloud/calendar](https://github.com/nextcloud/calendar) | 1211 | JavaScript | agpl-3.0 | 📆 Calendar app for Nextcloud |
| [kurrier-org/kurrier](https://github.com/kurrier-org/kurrier) | 1085 | TypeScript | other | Kurrier is a modern, self-hosted workspace for email, calendar, contacts and storage. |
| [community-archive/obsidian-full-calendar](https://github.com/community-archive/obsidian-full-calendar) | 985 | TypeScript | mit | Keep events and manage your calendar alongside all your other notes in your Obsidian Vault. |
| [thauber/django-schedule](https://github.com/thauber/django-schedule) | 845 | Python |  | A calendaring app for Django.  It is now stable, Please feel free to use it now. Active development has been taken over by bartekgorny. |
| [vinhnx/Clendar](https://github.com/vinhnx/Clendar) | 749 | Swift | mit | Clendar - Minimal Calendar app. Written in SwiftUI. |
| [Obiente/native](https://github.com/Obiente/native) | 748 | Kotlin | agpl-3.0 | Adaptive native Nextcloud client for mobile and desktop, with dynamic support for the wider Nextcloud app ecosystem. |
| [nextcloud/tasks](https://github.com/nextcloud/tasks) | 716 | JavaScript | agpl-3.0 | :white_check_mark: Tasks app for Nextcloud |
| [acro5piano/react-native-big-calendar](https://github.com/acro5piano/react-native-big-calendar) | 587 | TypeScript | mit | gcal/outlook like calendar component for React Native |
| [jason5ng32/OhEarningsCal](https://github.com/jason5ng32/OhEarningsCal) | 573 | JavaScript |  | Subscribe to US stock earnings dates from your calendar app |
| [williamtroup/Calendar.js](https://github.com/williamtroup/Calendar.js) | 566 | JavaScript | mit | 📅 A javascript drag & drop event calendar, that is fully responsive and compatible with all modern browsers. |
| [nateherkai/snagtime](https://github.com/nateherkai/snagtime) | 426 | TypeScript | mit | Free, self-hostable scheduling app with booking links, Google Calendar sync, SMTP notifications, and Stripe test payments. |
| [origin-space/event-calendar](https://github.com/origin-space/event-calendar) | 295 | TypeScript | mit | A flexible, interactive React calendar component. |
| [t4t5/rencal](https://github.com/t4t5/rencal) | 276 | TypeScript | mit | A modern desktop calendar. Built for Omarchy. |
| [list-jonas/shadcn-ui-big-calendar](https://github.com/list-jonas/shadcn-ui-big-calendar) | 275 | TypeScript | mit | Dynamic React Big Calendar styled with Shadcn’s CSS variables for seamless light/dark theme support. Pure CSS, Next.js compatible. Perfect f |
| [a11delavar/mitra](https://github.com/a11delavar/mitra) | 261 | TypeScript | agpl-3.0 | One calendar to plan your events and tasks |
| [tizisdeepan/EventsCalendar](https://github.com/tizisdeepan/EventsCalendar) | 231 | Kotlin | apache-2.0 | Events Calendar is a user-friendly library that helps you achieve a cool Calendar UI with events mapping. You can customise every pixel of t |
| [ericz1803/react-google-calendar](https://github.com/ericz1803/react-google-calendar) | 208 | TypeScript | mit | React Calendar Component that displays data from Google Calendar |
| [owncloud-archive/calendar](https://github.com/owncloud-archive/calendar) | 177 | PHP |  | The ownCloud calendar app |
| [snes19xx/EverCal](https://github.com/snes19xx/EverCal) | 171 | Dart | mit | Linux Calendar App that looks good |
| [PoskOfficial/Miti](https://github.com/PoskOfficial/Miti) | 144 | TypeScript |  | A monorepo for Nepali Calendar App for web, mobile, browsers, gnome, raycast |
| [elementary/calendar](https://github.com/elementary/calendar) | 135 | Vala | gpl-3.0 | Desktop calendar app designed for elementary OS |
| [dptoot/react-event-calendar](https://github.com/dptoot/react-event-calendar) | 131 | JavaScript |  | A React calendar component to display events |
| [appscape/ASDayPicker](https://github.com/appscape/ASDayPicker) | 130 | Objective-C | mit | iOS day picker that resembles Calendar.app's week view |
| [mifran/google-calendar-image-keyword](https://github.com/mifran/google-calendar-image-keyword) | 120 |  | other | Keywords for images within Google calendar app. This is intended to be a complete list and up-to-date list that can accept contributions fro |
| [owncloud/calendar](https://github.com/owncloud/calendar) | 118 | JavaScript | agpl-3.0 | Calendar app for ownCloud |
| [sandlbn/django-bootstrap-calendar](https://github.com/sandlbn/django-bootstrap-calendar) | 101 | JavaScript | bsd-3-clause | simple django calendar app based on the bootstrap calendar of http://bootstrap-calendar.azurewebsites.net/ |
| [farzany/continuous-calendar](https://github.com/farzany/continuous-calendar) | 97 | TypeScript | mit | A simple React calendar layout, styled with Tailwindcss |
| [othyn/go-calendar](https://github.com/othyn/go-calendar) | 77 | PHP | mit | A community driven auto-updating Pokémon GO events calendar that you can subscribe to in any calendar app on your phone/PC. Powered by Leek |
| [saschpe/BirthdayCalendar](https://github.com/saschpe/BirthdayCalendar) | 76 | HTML | gpl-3.0 | Get a birthday calendar for all your social networks right inside your calendar app (such as Google Calendar). Supports all apps which sync |
| [wreckage/django-happenings](https://github.com/wreckage/django-happenings) | 62 | Python | bsd-2-clause | A simple event calendar app for Django. |
| [bruceharrison1984/Schedulely](https://github.com/bruceharrison1984/Schedulely) | 62 | TypeScript | apache-2.0 | CSS-grid based React calendar with a focus on extensibility and small package size |
| [midnightmonster/icloud-calendar-urls](https://github.com/midnightmonster/icloud-calendar-urls) | 57 | Ruby |  | Instantly list the URLs of your iCloud calendars so you can add them to other calendar apps, like Thunderbird |
| [joelhooks/potion-calendar](https://github.com/joelhooks/potion-calendar) | 57 | TypeScript | mit | 🧪 Potion Calendar: a clean-room Google Calendar app. Effect 4, Alchemy and Foldkit on Cloudflare Workers. |
| [mikeham98/react-awesome-calendar](https://github.com/mikeham98/react-awesome-calendar) | 56 | JavaScript |  | An easy to use React Calendar Component |
| [fgnass/google-calendar-app](https://github.com/fgnass/google-calendar-app) | 50 | JavaScript | unlicense | Google Calendar packaged as electron app |
| [FamousCalendar/FamousCalendar](https://github.com/FamousCalendar/FamousCalendar) | 48 | JavaScript |  | Calendar App using Famo.us |
| [andmetoo/lightcal](https://github.com/andmetoo/lightcal) | 44 | Rust | gpl-3.0 | Leightweight windows/mac calendar app |
| [JohnMwendwa/calendar-app](https://github.com/JohnMwendwa/calendar-app) | 44 | TypeScript |  | Schedule your calendar events inside this beautifully crafted calendar app |
| [FSecureLABS/CalendarPersist](https://github.com/FSecureLABS/CalendarPersist) | 44 | JavaScript |  | JXA script to allow programmatic persistence via macOS Calendar.app alerts. |
| [digitalbuddha/ForBritishEyesOnly](https://github.com/digitalbuddha/ForBritishEyesOnly) | 38 | Kotlin |  | Early WIP Privacy Centric Calendar App |

### B. Sync Engines, CalDAV / CardDAV & E2EE / Local-First
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [Mintplex-Labs/anything-llm](https://github.com/Mintplex-Labs/anything-llm) | 69743 | JavaScript | mit | Stop renting your intelligence. Own it with AnythingLLM. Everything you need for a powerful local-first agent experience |
| [tirth8205/code-review-graph](https://github.com/tirth8205/code-review-graph) | 33326 | Python | mit | Local-first code intelligence graph for MCP and CLI. Builds a persistent map of your codebase so AI coding tools read only what matters, wit |
| [actualbudget/actual](https://github.com/actualbudget/actual) | 31098 | TypeScript | mit | A local-first personal finance app |
| [OtterMind/Chat2DB](https://github.com/OtterMind/Chat2DB) | 28401 | Java | other | Chat2DB is a free, cross-platform, local-first database client and SQL workspace for developers, DBAs, analysts, and data teams. Connect to |
| [AprilNEA/OpenLogi](https://github.com/AprilNEA/OpenLogi) | 27935 | Rust | apache-2.0 | ⚡️A native, local-first alternative to Logitech Options+, written in Rust 🦀 — remap buttons, DPI, and SmartShift over HID++. No account, no |
| [zhouxiaoka/autoclip](https://github.com/zhouxiaoka/autoclip) | 25552 | Python | mit | AutoClip｜The open-source OpusClip alternative — local-first AI clipping & MCP server, zero subscriptions. 一个链接，一键出片。开源 AI 视频剪辑桌面工具，将播客、访谈、课程 |
| [pubkey/rxdb](https://github.com/pubkey/rxdb) | 23473 | TypeScript | apache-2.0 | The local-first database that runs on every JS runtime and replicates with your existing backend - no vendor, no lock-in - https://rxdb.info |
| [openbot-hub/openbot](https://github.com/openbot-hub/openbot) | 20122 | TypeScript | other | OpenBot — Run a team of AI agents on your computer. Bring Codex, Claude Code, Gemini and Grok together in one local-first desktop workspace. |
| [stalwartlabs/stalwart](https://github.com/stalwartlabs/stalwart) | 17337 | Rust |  | All-in-one Mail & Collaboration server. Secure, scalable and fluent in every protocol (IMAP, JMAP, SMTP, CalDAV, CardDAV, WebDAV). |
| [peach-mitao/peach](https://github.com/peach-mitao/peach) | 16222 | Python | agpl-3.0 | Peach: Local-first video metadata scraper and media manager. |
| [NanmiCoder/cc-haha](https://github.com/NanmiCoder/cc-haha) | 15947 | TypeScript | other | 本地优先的跨平台 Claude Code / AI Agent 桌面工作台：多 Agent 协作、Git Worktree、代码 Diff、技能市场、多模型、Computer Use、桌面宠物；支持微信、飞书、钉钉及 H5 等远程访问。 \| Local-first Claude |
| [fastrepl/anarlog](https://github.com/fastrepl/anarlog) | 15182 | Rust | mit | Open-source, local-first AI notepad for private meetings. Bot-free, local SQLite, BYOK & native Rust/GPUI alternative to Granola. |
| [EverMind-AI/EverOS](https://github.com/EverMind-AI/EverOS) | 14224 | Python | apache-2.0 | Shared, local-first Markdown memory for every AI agent — Claude Code, Codex, OpenClaw, Hermes, and DeepSeek Harness. |
| [alainm23/planify](https://github.com/alainm23/planify) | 5875 | Vala | gpl-3.0 | Task manager with Todoist, Nextcloud & CalDAV support designed for GNOME |
| [Kozea/Radicale](https://github.com/Kozea/Radicale) | 5347 | Python | gpl-3.0 | A simple CalDAV (calendar) and CardDAV (contact) server. |
| [bitfireAT/davx5-ose](https://github.com/bitfireAT/davx5-ose) | 3134 | Kotlin | gpl-3.0 | DAVx⁵ is an open-source CalDAV/CardDAV suite and sync app for Android. You can also access your online files (WebDAV) with it. |
| [phw198/OutlookGoogleCalendarSync](https://github.com/phw198/OutlookGoogleCalendarSync) | 2167 | C# | mpl-2.0 | Sync your Outlook and Google calendars |
| [OpenTodoApp/OpenTodo](https://github.com/OpenTodoApp/OpenTodo) | 2140 | TypeScript | agpl-3.0 | Your tasks, your server. An open-source, local-first task manager you can host yourself. Everything you expect from a commercial task app, w |
| [pimutils/vdirsyncer](https://github.com/pimutils/vdirsyncer) | 1932 | Python | other | 📇 Synchronize calendars and contacts. |
| [etesync/server](https://github.com/etesync/server) | 1781 | Python | agpl-3.0 | The Etebase server (so you can run your own) |
| [sabre-io/dav](https://github.com/sabre-io/dav) | 1734 | PHP | bsd-3-clause | sabre/dav is a CalDAV, CardDAV and WebDAV framework for PHP |
| [ridafkih/keeper.sh](https://github.com/ridafkih/keeper.sh) | 1520 | TypeScript | agpl-3.0 | Calendar sync tool & universal calendar MCP server. Aggregate, sync and control calendars on Google, Outlook, Office 365, iCloud, CalDAV or |
| [tomsquest/docker-radicale](https://github.com/tomsquest/docker-radicale) | 1130 | Python | gpl-3.0 | Docker image for Radicale calendar and contact server :calendar: + security :closed_lock_with_key: + addons :rocket: |
| [aluxnimm/outlookcaldavsynchronizer](https://github.com/aluxnimm/outlookcaldavsynchronizer) | 1104 | C# | agpl-3.0 | Sync Outlook with Google, SOGo, Nextcloud or any other CalDAV/CardDAV server |
| [jobisoft/TbSync](https://github.com/jobisoft/TbSync) | 937 | JavaScript | mpl-2.0 | [Thunderbird Add-On] Central user interface to manage cloud accounts and to synchronize their contact, task and calendar information with Th |
| [agendav/agendav](https://github.com/agendav/agendav) | 845 | PHP | gpl-3.0 | A CalDAV web client similar to Google Calendar |
| [mguessan/davmail](https://github.com/mguessan/davmail) | 792 | Java | gpl-2.0 | DavMail POP/IMAP/SMTP/CalDAV/CardDAV/LDAP Exchange and Office 365 Gateway - Synced with main subversion repository at |
| [dengste/org-caldav](https://github.com/dengste/org-caldav) | 787 | Emacs Lisp | gpl-3.0 | Caldav sync for Emacs orgmode |
| [intri-in/manage-my-damn-life-nextjs](https://github.com/intri-in/manage-my-damn-life-nextjs) | 661 | JavaScript | gpl-3.0 | Manage My Damn Life (MMDL) is a self-hosted frontend for managing your CalDAV tasks and calendars. |
| [lennart-k/rustical](https://github.com/lennart-k/rustical) | 628 | Rust | agpl-3.0 | a calendar server aiming to be simple, fast and passwordless |
| [bergercookie/syncall](https://github.com/bergercookie/syncall) | 628 | Python | mit | Bi-directional synchronization between services such as Taskwarrior, Google Calendar, Notion, Asana, and more |
| [jelmer/xandikos](https://github.com/jelmer/xandikos) | 614 | Python | gpl-3.0 | A CalDAV/CardDAV server backed by Git |
| [KashCal/KashCal](https://github.com/KashCal/KashCal) | 556 | Kotlin | other | All your calendars in one Android app. Sync iCloud, Nextcloud, Fastmail, and more CalDAV servers, plus your device's Google and Outlook cale |
| [emersion/go-webdav](https://github.com/emersion/go-webdav) | 510 | Go | mit | A Go library for WebDAV, CalDAV and CardDAV |
| [saihgupr/GoogleDriveSync](https://github.com/saihgupr/GoogleDriveSync) | 449 | Swift | mit | A native macOS menu bar app for seamless Google Drive syncing |
| [Ivan-Malinovski/calino](https://github.com/Ivan-Malinovski/calino) | 440 | TypeScript | mit | A beautiful CalDAV client for the web |
| [chiriapp/chiri](https://github.com/chiriapp/chiri) | 434 | TypeScript | zlib | 🍃 Cross-platform CalDAV task management app. |
| [python-caldav/caldav](https://github.com/python-caldav/caldav) | 415 | Python | apache-2.0 |  |
| [etesync/android](https://github.com/etesync/android) | 369 | Kotlin | gpl-3.0 | EteSync - Secure, end-to-end encrypted, and privacy respecting sync for your contacts, calendars and tasks. |
| [natelindev/tsdav](https://github.com/natelindev/tsdav) | 367 | TypeScript | mit | WebDAV, CALDAV, and CARDDAV client for js runtimes and the Browser |
| [etesync/etesync-dav](https://github.com/etesync/etesync-dav) | 333 | Python | gpl-3.0 | This is a CalDAV and CardDAV adapter for EteSync |
| [lambdabaa/dav](https://github.com/lambdabaa/dav) | 314 | JavaScript | mpl-2.0 | WebDAV, CalDAV, and CardDAV client for nodejs and the browser. |
| [mailez-hq/mailez](https://github.com/mailez-hq/mailez) | 307 | Go | agpl-3.0 | Self-hosted mail server for your own domain: SMTP/IMAP/POP3, CardDAV/CalDAV, React webmail and admin console, one-command Docker Compose. |
| [lava/dockermail](https://github.com/lava/dockermail) | 306 | Makefile | mit | Ready-to-use email server + (optional) web mail + (optional) caldav, carddav and a kitchen sink  in a docker container |
| [PyCalendar/calendar-cli](https://github.com/PyCalendar/calendar-cli) | 270 | Python | gpl-3.0 | Simple command-line CalDav client, for adding and browsing calendar items, todo list items |
| [etesync/etesync-web](https://github.com/etesync/etesync-web) | 267 | TypeScript | agpl-3.0 | An EteSync web client |
| [DouglasdeMoura/chroncal](https://github.com/DouglasdeMoura/chroncal) | 259 | Go | mit | Terminal-first calendar, todo, and journal manager with iCalendar (RFC 5545) support and CalDAV sync — CLI + TUI, local SQLite storage |
| [gggard/AndroidCaldavSyncAdapater](https://github.com/gggard/AndroidCaldavSyncAdapater) | 250 | Java |  | Caldav synch adapter for Android |
| [binbinsh/slack2applecal](https://github.com/binbinsh/slack2applecal) | 230 | TypeScript | mit | Self-hosted two-way Notion and CalDAV sync on Cloudflare Workers + D1 or Node.js + PostgreSQL |
| [LordEidi/fennel.js](https://github.com/LordEidi/fennel.js) | 227 | JavaScript | agpl-3.0 | Fennel.js is a proof of concept CardDAV / CalDAV server written in JavaScript. |

### C. iCalendar (RFC 5545), ICS & RRULE Parsers / Generators
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [nexu-io/openmotion](https://github.com/nexu-io/openmotion) | 21293 | TypeScript | apache-2.0 | The open-source Claude Motion & CapCut alternative. Turn a reference video into editable motion graphics with your brand kit. Export MP4s fo |
| [jkbrzt/rrule](https://github.com/jkbrzt/rrule) | 3760 | TypeScript | other | JavaScript library for working with recurrence rules for calendar dates as defined in the iCalendar RFC and more. |
| [erichoracek/MSCollectionViewCalendarLayout](https://github.com/erichoracek/MSCollectionViewCalendarLayout) | 1940 | Objective-C | mit | UICollectionViewLayout for displaying cells chronologically. Similar to the iOS Calendar app. |
| [simshaun/recurr](https://github.com/simshaun/recurr) | 1600 | PHP | other | PHP library for working with recurrence rules (RRULE); meant to help with recurring calendar events. |
| [icalendar/icalendar](https://github.com/icalendar/icalendar) | 1203 | Ruby | other | icalendar.rb main repository |
| [PyCalendar/icalendar](https://github.com/PyCalendar/icalendar) | 1201 | Python | bsd-2-clause | icalendar parser library for Python |
| [kewisch/ical.js](https://github.com/kewisch/ical.js) | 1192 | JavaScript | mpl-2.0 | Javascript parser for ics (rfc5545) and vcard (rfc6350) data |
| [ical-org/ical.net](https://github.com/ical-org/ical.net) | 988 | C# | other | iCal.NET - iCalendar library for .Net |
| [ical4j/ical4j](https://github.com/ical4j/ical4j) | 846 | Java | bsd-3-clause | A Java library for parsing and building iCalendar data models |
| [adamgibbons/ics](https://github.com/adamgibbons/ics) | 790 | JavaScript | isc | iCalendar (ics) file generator for node.js |
| [ics-py/ics-py](https://github.com/ics-py/ics-py) | 722 | Python | other | Pythonic and easy iCalendar library (rfc5545) |
| [rlanvin/php-rrule](https://github.com/rlanvin/php-rrule) | 718 | PHP | other | Lightweight and fast recurring dates library for PHP (RFC 5545) |
| [TechbeeAT/jtxBoard](https://github.com/TechbeeAT/jtxBoard) | 718 | Kotlin | gpl-3.0 | jtx Board allows you to manage your Journals (like meeting minutes), Notes and Tasks in one Android app. The app is compatible with the iCal |
| [spatie/icalendar-generator](https://github.com/spatie/icalendar-generator) | 699 | PHP | mit | Generate calendars in the iCalendar format |
| [sabre-io/vobject](https://github.com/sabre-io/vobject) | 607 | PHP | bsd-3-clause | :date: The VObject library for PHP allows you to easily parse and manipulate iCalendar and vCard objects |
| [u01jmg3/ics-parser](https://github.com/u01jmg3/ics-parser) | 480 | PHP | mit | Parser for iCalendar Events • PHP 8+, 7 (≥ 7.4), 5 (≥ 5.6) |
| [rubyredrick/ri_cal](https://github.com/rubyredrick/ri_cal) | 475 | Ruby |  | New Rfc 2445 (iCalendar) gem for Ruby |
| [mobeigi/fb2cal](https://github.com/mobeigi/fb2cal) | 442 | Python | gpl-3.0 | Fetch Facebook Birthdays events and create an ICS file for use with calendar apps |
| [bitfireAT/icsx5](https://github.com/bitfireAT/icsx5) | 421 | Kotlin | gpl-3.0 | ICSx⁵ is an Android app to subscribe to remote or local iCalendar files (like time tables of your school/university or event files of your s |
| [teambition/rrule-go](https://github.com/teambition/rrule-go) | 387 | Go | mit | Go library for working with recurrence rules for calendar dates. |
| [libical/libical](https://github.com/libical/libical) | 373 | C | other | Libical is an Open Source implementation of the iCalendar protocols and protocol data units. |
| [kcsujeet/ilamy-calendar](https://github.com/kcsujeet/ilamy-calendar) | 356 | TypeScript | mit | A modern, open-source Full Calendar alternative for React. Month, week, day, and year views with drag-and-drop, horizontal and vertical reso |
| [mangstadt/biweekly](https://github.com/mangstadt/biweekly) | 348 | Java | bsd-2-clause | biweekly is an iCalendar library written in Java. |
| [jshor/datebook](https://github.com/jshor/datebook) | 340 | TypeScript | mit | 📅 Generates URLs and downloadable ICS files for adding events to popular calendar apps. |
| [niccokunzmann/open-web-calendar](https://github.com/niccokunzmann/open-web-calendar) | 338 | Python | gpl-2.0 | Embed a highly customizable web calendar into your website using ICal source links |
| [Omar-V2/mcp-ical](https://github.com/Omar-V2/mcp-ical) | 337 | Python | mit | A Model Context Protocol Server that allows you to interact with your MacOS Calendar through natural language. |
| [ineesdv/Tangled](https://github.com/ineesdv/Tangled) | 287 | JavaScript | apache-2.0 | Open-source offensive security platform for conducting phishing campaigns that weaponizes iCalendar automatic event processing. |
| [Kamyil/work-tuimer](https://github.com/Kamyil/work-tuimer) | 264 | Rust | mit | Simple, keyboard-driven TUI for time-tracking that allows you to quickly add time blocks and automatically group time if same task was done |
| [open-horizon-labs/obsidian-ics](https://github.com/open-horizon-labs/obsidian-ics) | 202 | TypeScript | mit | Generate Daily Planner from ical feeds |
| [square/ruby-rrule](https://github.com/square/ruby-rrule) | 186 | Ruby | apache-2.0 | RRULE expansion for Ruby |
| [petropavel13/pg_rrule](https://github.com/petropavel13/pg_rrule) | 177 | C | mit | RRULE data type for PostgreSQL |
| [jens-maus/node-ical](https://github.com/jens-maus/node-ical) | 175 | JavaScript | apache-2.0 | Feature-rich iCalendar/ICS (RFC 5545) parser for Node.js with  a robust recurrence rule (RRULE) environment |
| [SufficientlySecure/birthday-calendar](https://github.com/SufficientlySecure/birthday-calendar) | 160 | Kotlin | gpl-3.0 | Display all contact birthdays automatically in your standard Android calendar. |
| [volkanunsal/postgres-rrule](https://github.com/volkanunsal/postgres-rrule) | 132 | PLpgSQL | mit | Recurring dates in Postgres. |
| [TheImaginear/dynamiX](https://github.com/TheImaginear/dynamiX) | 132 | Python | mit | **DynamiX** is an automation tool for dynamically managing Plex collections. It pins and unpins library collections based on configurable ti |
| [ggaabe/rrule-temporal](https://github.com/ggaabe/rrule-temporal) | 130 | TypeScript | mit |  |
| [Fafruch/react-rrule-generator](https://github.com/Fafruch/react-rrule-generator) | 120 | JavaScript | mit | [NO LONGER MAINTAINED] Recurrence rules generator form built with React |
| [SufficientlySecure/calendar-import-export](https://github.com/SufficientlySecure/calendar-import-export) | 115 | Java | gpl-3.0 | Import/export your Android calendars as ics files without using the Google cloud |
| [teambition/RRuleSwift](https://github.com/teambition/RRuleSwift) | 105 | JavaScript | mit | Swift rrule library for working with recurrence rules of calendar dates. |
| [rrule-rs/rrule](https://github.com/rrule-rs/rrule) | 95 | Rust | apache-2.0 | Rust crate for working with recurrence rules for calendar dates as defined in the iCalendar RFC and more. |

### D. Calendar UI, Grids, Timelines & Schedulers (UX/UI)
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [fullcalendar/fullcalendar](https://github.com/fullcalendar/fullcalendar) | 20860 | TypeScript | mit | Full-sized drag & drop event calendar in JavaScript |
| [nhn/tui.calendar](https://github.com/nhn/tui.calendar) | 12665 | TypeScript | mit | 🍞📅A JavaScript calendar that has everything you need. |
| [bigcalendar/react-big-calendar](https://github.com/bigcalendar/react-big-calendar) | 8765 | JavaScript | mit | gcal/outlook like calendar component |
| [wojtekmaj/react-calendar](https://github.com/wojtekmaj/react-calendar) | 3788 | TypeScript | mit | Ultimate calendar for your React app. |
| [airbnb/HorizonCalendar](https://github.com/airbnb/HorizonCalendar) | 3171 | Swift | apache-2.0 | A declarative, performant, iOS calendar UI component that supports use cases ranging from simple date pickers all the way up to fully-featur |
| [schedule-x/schedule-x](https://github.com/schedule-x/schedule-x) | 2629 | TypeScript | mit | JavaScript event calendar. Modern alternative to fullcalendar and react-big-calendar. |
| [fullcalendar/fullcalendar-react](https://github.com/fullcalendar/fullcalendar-react) | 2483 | JavaScript | mit | The official React Component for FullCalendar |
| [namespace-ee/react-calendar-timeline](https://github.com/namespace-ee/react-calendar-timeline) | 2166 | TypeScript | mit | A modern and responsive react timeline component. |
| [fullcalendar/fullcalendar-vue](https://github.com/fullcalendar/fullcalendar-vue) | 1580 | JavaScript | mit | The official Vue 3 component for FullCalendar |
| [Wanderxx/vue-fullcalendar](https://github.com/Wanderxx/vue-fullcalendar) | 1501 | JavaScript |  | vue calendar fullCalendar. no jquery required. Schedule events management |
| [angular-ui/ui-calendar](https://github.com/angular-ui/ui-calendar) | 1470 | JavaScript | mit | A complete AngularJS directive for the Arshaw FullCalendar. |
| [llazzaro/django-scheduler](https://github.com/llazzaro/django-scheduler) | 1327 | Python | bsd-3-clause | A calendaring app for Django. |
| [kevinsqi/react-calendar-heatmap](https://github.com/kevinsqi/react-calendar-heatmap) | 1298 | JavaScript | mit | An svg calendar heatmap inspired by github's contribution graph |
| [fullcalendar/fullcalendar-angular](https://github.com/fullcalendar/fullcalendar-angular) | 1166 | TypeScript | mit | The official Angular component for FullCalendar |
| [dayflow-js/calendar](https://github.com/dayflow-js/calendar) | 821 | TypeScript | mit | A lightweight and elegant React/Vue/Angular/Svelte full calendar(big-calendar) component |
| [fullcalendar/fullcalendar-workspace](https://github.com/fullcalendar/fullcalendar-workspace) | 802 | TypeScript | other | Premium full-sized drag & drop calendar & scheduler in JavaScript |
| [fullcalendar/fullcalendar-examples](https://github.com/fullcalendar/fullcalendar-examples) | 700 | TypeScript |  | Simple example projects for FullCalendar |
| [maddhatter/laravel-fullcalendar](https://github.com/maddhatter/laravel-fullcalendar) | 626 | PHP |  | Laravel FullCalendar.io Helper |
| [fmeringdal/nettu-scheduler](https://github.com/fmeringdal/nettu-scheduler) | 562 | Rust | mit | A self-hosted calendar and scheduler server. |
| [MosheBerman/MBCalendarKit](https://github.com/MosheBerman/MBCalendarKit) | 551 | Objective-C | other | An open source calendar framework for iOS, with support for customization, IBDesignable, Autolayout, and more. |
| [CroudTech/vue-fullcalendar](https://github.com/CroudTech/vue-fullcalendar) | 472 | Vue | mit | FullCalendar Wrapper for vue |
| [bokmann/fullcalendar-rails](https://github.com/bokmann/fullcalendar-rails) | 459 | Ruby | mit | an asset gem containing Adam Shaw's excellent fullcalendar jquery plugin |
| [zhongzhong0505/CodeBe](https://github.com/zhongzhong0505/CodeBe) | 306 | HTML | mit | CodeBe(码币)是一个是使用angular2整合各种插件的项目，包括（layer，bootstrap-table，markdown编辑器，highcharts，ckeditor，高德地图,fullcalendar 等等）。如果你有什么想要集成的插件，请告诉我，我来加进去。(请 |
| [vinsol/fullcalendar_rails](https://github.com/vinsol/fullcalendar_rails) | 302 | JavaScript |  | Using FullCalendar jQuery plugin(http://arshaw.com/fullcalendar/) with Rails backend.  You can create, edit, delete, reschedule, resize even |
| [robskinney/shadcn-ui-fullcalendar-example](https://github.com/robskinney/shadcn-ui-fullcalendar-example) | 257 | TypeScript |  | A simple scheduling application built using FullCalendar, NextJS, and shadcn/ui components. |
| [freiksenet/react-calendar](https://github.com/freiksenet/react-calendar) | 246 | JavaScript | mit | A modular toolkit to build calendar-related things in React |
| [richardtop/CalendarApp](https://github.com/richardtop/CalendarApp) | 236 | Swift | mit | Reference implementation of a Calendar App with CalendarKit (template repository) |
| [jackyliang/Material-Design-For-Full-Calendar](https://github.com/jackyliang/Material-Design-For-Full-Calendar) | 234 | CSS |  | Material Design CSS theme for FullCalendar Weekly Agenda |
| [im-perativa/streamlit-calendar](https://github.com/im-perativa/streamlit-calendar) | 200 | Python | apache-2.0 | A Streamlit component to show calendar view using FullCalendar |
| [YogliB/svelte-fullcalendar](https://github.com/YogliB/svelte-fullcalendar) | 198 | JavaScript | mit | A Svelte component wrapper around FullCalendar |
| [neokoenig/RoomBooking](https://github.com/neokoenig/RoomBooking) | 192 | JavaScript |  | This is an open source application for booking rooms via a web based calendar, using cfWheels, Bootstrap3, jQuery, FullCalendar.js, and othe |
| [zackify/react-calendar](https://github.com/zackify/react-calendar) | 174 | TypeScript | mit | Simple and flexible events calendar written in React |
| [nhn/toast-ui.react-calendar](https://github.com/nhn/toast-ui.react-calendar) | 166 | JavaScript | mit | TOAST UI Calendar wrapper for React.js |
| [hjdev/vue-lunar-fullcalendar](https://github.com/hjdev/vue-lunar-fullcalendar) | 162 | JavaScript | mit | Chinese lunar calendar for Fullcalendar |
| [g1eb/reactjs-calendar-heatmap](https://github.com/g1eb/reactjs-calendar-heatmap) | 161 | JavaScript | mit | React component for d3.js calendar heatmap graph |
| [remotelock/react-week-scheduler](https://github.com/remotelock/react-week-scheduler) | 145 | TypeScript | mit | A time grid component for React with scheduling capabilities. |
| [hanse/react-calendar](https://github.com/hanse/react-calendar) | 143 | JavaScript | mit | React.js Calendar Component (npm install react-calendar-component) 📅 |
| [fullcalendar/fullcalendar-docs](https://github.com/fullcalendar/fullcalendar-docs) | 142 | HTML |  | Static content for fullcalendar.io |
| [philippfrenzel/yii2fullcalendar](https://github.com/philippfrenzel/yii2fullcalendar) | 129 | PHP | gpl-2.0 | JQuery Fullcalendar Yii2 Extension |
| [Hamad-Anwar/Task-Sync-Pro-V2](https://github.com/Hamad-Anwar/Task-Sync-Pro-V2) | 114 | Dart | mit | The Task Scheduler App is a powerful and elegant solution for managing your daily tasks and appointments. With a focus on user experience an |
| [Hamad-Anwar/Task-Sync-Pro-Flutter](https://github.com/Hamad-Anwar/Task-Sync-Pro-Flutter) | 113 | Dart | mit | Welcome to the Beautiful Task Scheduler App repository! This Flutter-based task management application combines elegant design with a robust |
| [toptal/simple-react-calendar](https://github.com/toptal/simple-react-calendar) | 112 | JavaScript | mit | A simple react based calendar component to be used for selecting dates and date ranges |
| [R8bert/busappschedule](https://github.com/R8bert/busappschedule) | 108 | Dart |  | Personal Project: Real-Time Bus Scheduler App |
| [adesigns/calendar-bundle](https://github.com/adesigns/calendar-bundle) | 95 | PHP | mit | This bundle allows you to integrate the jQuery FullCalendar plugin into your Symfony2 application. |
| [nekken/ng2-fullcalendar](https://github.com/nekken/ng2-fullcalendar) | 92 | TypeScript |  |  |

### E. Android Calendar Apps, Widgets & Planners
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [Etar-Group/Etar-Calendar](https://github.com/Etar-Group/Etar-Calendar) | 2654 | Java | gpl-3.0 | Android open source calendar |
| [liamcain/obsidian-calendar-plugin](https://github.com/liamcain/obsidian-calendar-plugin) | 2310 | TypeScript | mit | Simple calendar widget for Obsidian. |
| [aleksanderwozniak/table_calendar](https://github.com/aleksanderwozniak/table_calendar) | 1958 | Dart | apache-2.0 | Highly customizable, feature-packed calendar widget for Flutter |
| [Tibolte/AgendaCalendarView](https://github.com/Tibolte/AgendaCalendarView) | 1230 | Java |  | [DEPRECATED] An Android project providing easy navigation between a calendar and an agenda. This library replicates the basic features from |
| [romannurik/Android-MonthCalendarWidget](https://github.com/romannurik/Android-MonthCalendarWidget) | 1079 | Java | apache-2.0 | A simple example of a responsive Month Calendar app widget for Android |
| [yixiaolunhui/AndroidCalendar](https://github.com/yixiaolunhui/AndroidCalendar) | 979 |  |  | android日历收集demo |
| [wmcmahan/react-native-calendar-events](https://github.com/wmcmahan/react-native-calendar-events) | 927 | Java | mit | 📆 React Native Module for iOS and Android Calendar Events |
| [mattlewis92/angular-bootstrap-calendar](https://github.com/mattlewis92/angular-bootstrap-calendar) | 792 | JavaScript | mit | A port of the bootstrap calendar widget to AngularJS (no jQuery required!) |
| [blazsolar/android-collapse-calendar-view](https://github.com/blazsolar/android-collapse-calendar-view) | 625 | Java | mit | Android calendar view that can be toggled between week and month view. |
| [kenumir/android-calendar-card](https://github.com/kenumir/android-calendar-card) | 456 | Java |  | Android calendar view (like card) |
| [myjoybar/android-calendar-view](https://github.com/myjoybar/android-calendar-view) | 433 | Java |  | 显示阳历，农历，节假日和二十四节气 实现对某月日期的单选或者多选的andorid 日历控件库。Easy to use, powerful, easy to expand the android calendar view library. |
| [NLMartian/SilkCal](https://github.com/NLMartian/SilkCal) | 377 | Java |  | Android calendar view inspired by Sunrise calendar and iOS7 stock calendar |
| [plusonelabs/calendar-widget](https://github.com/plusonelabs/calendar-widget) | 373 | Java | apache-2.0 | An calender widget for your Android home screen. |
| [DanielRendox/RoutineTracker](https://github.com/DanielRendox/RoutineTracker) | 360 | Kotlin | gpl-3.0 | An Android planner calendar app and a habit tracker that aims to simplify scheduling consistent activities and tracking your progress. |
| [apptreesoftware/flutter_calendar](https://github.com/apptreesoftware/flutter_calendar) | 331 | Dart | bsd-2-clause | A calendar widget for Flutter. |
| [JonasWanke/timetable](https://github.com/JonasWanke/timetable) | 308 | Dart | apache-2.0 | 📅 Customizable flutter calendar widget including day and week views |
| [Paul-DS/bootstrap-year-calendar](https://github.com/Paul-DS/bootstrap-year-calendar) | 287 |  | apache-2.0 | [DEPRECATED] A fully customizable year calendar widget, for boostrap ! |
| [pinkfish/flutter_calendar](https://github.com/pinkfish/flutter_calendar) | 243 | Dart | bsd-2-clause | Calendar widget for flutter |
| [SpongeBobSun/mCalendarView](https://github.com/SpongeBobSun/mCalendarView) | 243 | Java | apache-2.0 | Customizable & Shrinkable Calendar Widget for Android |
| [dpreussler/clean-simple-calendar](https://github.com/dpreussler/clean-simple-calendar) | 209 | Java | other | Small simple android calendar implementation |
| [jignesh13/googlecalendar](https://github.com/jignesh13/googlecalendar) | 179 | Java | apache-2.0 | How make calendar like google calendar app in android using java and feature like Schedule, Day Views , Week Views, 3-Day Views, Year Views, |
| [p-v/FlexibleCalendar](https://github.com/p-v/FlexibleCalendar) | 172 | Java | mit | A flexible android calendar |
| [lvning/CalendarSelector](https://github.com/lvning/CalendarSelector) | 143 | Java |  | Android Calendar ListView 仿淘宝客户端预订日历列表 |
| [rudotriton/scriptable-calendar-widget](https://github.com/rudotriton/scriptable-calendar-widget) | 131 | TypeScript | mit | Customizable iOS Calendar widget for https://scriptable.app/ |
| [mvmike/min-cal-widget](https://github.com/mvmike/min-cal-widget) | 131 | Kotlin | bsd-3-clause | Minimal calendar widget |
| [mennorenkens/flutter_scrolling_calendar](https://github.com/mennorenkens/flutter_scrolling_calendar) | 110 | Dart | mit | A calendar widget to easily scroll through the years 🗓 |
| [stelford/Titanium-Calendar](https://github.com/stelford/Titanium-Calendar) | 106 | Objective-C | other | Providing a Calendar Widget and Event creation for iPhone |
| [j4321/tkcalendar](https://github.com/j4321/tkcalendar) | 104 | Python | gpl-3.0 | Calendar widget for Tkinter |
| [ced2711/life-assistant](https://github.com/ced2711/life-assistant) | 103 | Kotlin | agpl-3.0 | Life Assistant: offline-first tasks, ledger, calendar, notes and vault for Android and Windows, with optional encrypted Google Drive sync. |
| [wenzhihao123/Android-CalendarView-master](https://github.com/wenzhihao123/Android-CalendarView-master) | 99 | Java |  | Android开发实现自定义日历、日期选择控件 |
| [adamstyrc/calendarro](https://github.com/adamstyrc/calendarro) | 96 | Dart | mit | Calendar widget library for Flutter apps. |
| [ognev-zair/Kotlin-AgendaCalendarView](https://github.com/ognev-zair/Kotlin-AgendaCalendarView) | 93 | Kotlin | apache-2.0 | Android calendar library provides easy to use widget with events |
| [amirnajaffi/shamsi-calendar-plasmoid](https://github.com/amirnajaffi/shamsi-calendar-plasmoid) | 79 | JavaScript | mit | Persian Calendar widget for KDE/Plasma |
| [CyanogenMod/android_packages_apps_Calendar](https://github.com/CyanogenMod/android_packages_apps_Calendar) | 75 | Java | other | Android calendar application |
| [ahmed-alamir/CalendarView](https://github.com/ahmed-alamir/CalendarView) | 71 | Java |  | A completely-customizable Android calendar view to replace the stock one. |
| [jsmecham/CalendarView](https://github.com/jsmecham/CalendarView) | 69 | JavaScript |  | A lightweight calendar widget for the Prototype JavaScript framework. |
| [gregziegan/elm-calendar](https://github.com/gregziegan/elm-calendar) | 66 | Elm | bsd-3-clause | Reusable Calendar widget written in Elm |
| [svar-widgets/react-calendar](https://github.com/svar-widgets/react-calendar) | 54 | JavaScript | mit | A React event calendar component for creating scheduling UIs with drag-and-drop editing, multiple views, and TypeScript support. |
| [ProtonMail/android-calendar](https://github.com/ProtonMail/android-calendar) | 52 | Kotlin | gpl-3.0 |  |
| [vpalcar/calendar_appbar](https://github.com/vpalcar/calendar_appbar) | 51 | Dart | mit | Flutter package of custom AppBar widget with calendar |

### F. Desktop Shells, Time-Blocking & Daily Planners
| Repository | Stars | Lang | License | Notes |
|---|---:|---|---|---|
| [super-productivity/super-productivity](https://github.com/super-productivity/super-productivity) | 25002 | TypeScript | mit | A to-do list, time tracker and daily planner for focused personal work. Private, offline-first and open source. |
| [haydenull/logseq-plugin-agenda](https://github.com/haydenull/logseq-plugin-agenda) | 997 | TypeScript | mit | A calendar, task manager and daily planner plugin for logseq |
| [kaijiabo/open-sunsama](https://github.com/kaijiabo/open-sunsama) | 247 | TypeScript | other | Open-source daily planner & time-blocking alternative to Sunsama, Motion, and Akiflow. Kanban board, 2-way calendar sync, focus timer, 51-to |
| [drewish/planner](https://github.com/drewish/planner) | 103 | Ruby |  | Script to generate my version of Cal Newport's time-block planner pages. |
| [bmathews/menubar-calendar](https://github.com/bmathews/menubar-calendar) | 81 | JavaScript | mit | WIP electron google calendar app |
| [TheVicky1/Pact_OS](https://github.com/TheVicky1/Pact_OS) | 62 | TypeScript | mit | Personal Productivity & Accountability OS -Turn Intent Into Discipline with server-authoritative commitments, time-blocked planning, and pro |
| [Shpigford/timeslice](https://github.com/Shpigford/timeslice) | 58 | JavaScript | mit | Visual time-blocking calendar |
| [yibie/org-other-agenda](https://github.com/yibie/org-other-agenda) | 56 | Emacs Lisp | gpl-3.0 | A different view of your Org agenda: a clickable calendar, proportional time blocks, multi-day bars and full-text search, rendered with Text |
| [businessbarista/daily-planner-skill](https://github.com/businessbarista/daily-planner-skill) | 51 | Shell | mit |  |
| [kaboome-org/kaboome](https://github.com/kaboome-org/kaboome) | 28 | Rust | gpl-3.0 | Kaboome is a revolutionary new time blocking application that aims to improve the way people manage their time and increase productivity. Ou |
| [bvdr/daily-planner-skill-remarkable](https://github.com/bvdr/daily-planner-skill-remarkable) | 23 | Python | mit | Modular daily-planner Claude skill: builds an e-ink one-sheet and sends it to your reMarkable / Supernote / Kindle Scribe via Folio |
| [fatihguzeldev/nudge](https://github.com/fatihguzeldev/nudge) | 21 | TypeScript | other | lightweight self-motivation daemon that sends you randomized, time-blocked messages throughout the day. |
| [Niranjana1009/Daily-Planner](https://github.com/Niranjana1009/Daily-Planner) | 19 | JavaScript |  |  |
| [TJ-coding/life-console](https://github.com/TJ-coding/life-console) | 18 | JavaScript | agpl-3.0 | Open-source, self-hostable planner for time-blocking, deadlines and goals. Keyboard-first PWA. Free at life-console.dev. |
| [hantuzun/daily-planner](https://github.com/hantuzun/daily-planner) | 17 | TeX | mit | LaTeX and script files for creating my daily planner. |
| [caasion/kairos](https://github.com/caasion/kairos) | 17 | TypeScript | 0bsd | Time-blocked daily planning in your notes. An Obsidian plugin. |
| [xinsight/XINBlockTimer](https://github.com/xinsight/XINBlockTimer) | 16 | Objective-C | mit | Time blocks of code to identify performance bottlenecks |
| [irrationalpi2008-bot/momentum](https://github.com/irrationalpi2008-bot/momentum) | 15 | TypeScript | mit | A strict daily planner and Codeforces trainer that runs locally in your browser, with a Claude coach and day planner via Claude Code |
| [cbodden/dns-control](https://github.com/cbodden/dns-control) | 14 | Kotlin | mit | Android app for Technitium DNS Server control. Temporarily disable ad-blocking with one tap, view real-time blocking status, and see when pr |
| [cvburgess/dexter-app](https://github.com/cvburgess/dexter-app) | 13 | TypeScript | agpl-3.0 | An opinionated daily planner |
| [moekyawaung-tech/Daily-planner-app](https://github.com/moekyawaung-tech/Daily-planner-app) | 9 | TypeScript |  | Daily planner app |
| [amdadislam01/Daily-Planner-Task](https://github.com/amdadislam01/Daily-Planner-Task) | 9 | JavaScript |  | 📅 Daily Planner Task App A simple and responsive Daily Planner Task App built with HTML, CSS, and JavaScript. This app helps users manage th |
| [thomasqbrady/rmCalendarMacOS](https://github.com/thomasqbrady/rmCalendarMacOS) | 8 | Python |  | reMarkable Calendar sync tool with daily planner and per-meeting notes pages that syncs using EventKit on MacOS |
| [NATASHA-ct/Daily-planner](https://github.com/NATASHA-ct/Daily-planner) | 8 | JavaScript |  | A simple webapp( list of To Do tasks).  This simple web page was built using webpack and served by a webpack dev server. Html , JavaScript, |
| [woowacourse-study/2022-daily-planner](https://github.com/woowacourse-study/2022-daily-planner) | 7 | Java |  |  |
| [lqf0624/daily-planner](https://github.com/lqf0624/daily-planner) | 7 | TypeScript |  | A Tick-Tick（滴答清单） Like Daily Planner |
| [joseamijares/daybook](https://github.com/joseamijares/daybook) | 7 | TypeScript | mit | A super simple, agent-friendly daily planner. MCP for Claude, Cursor, Codex, ChatGPT, Grok. Linear + Frame Dashboard. |
| [evelion-apps/dawn](https://github.com/evelion-apps/dawn) | 7 | JavaScript | other | A daily planner optimized for e-ink displays |
| [Abolfazlrwm/growthplanner](https://github.com/Abolfazlrwm/growthplanner) | 7 | Python | mit | Persian-first daily planner: goals, tasks and habits on a Jalali calendar. Django + HTMX, strict CSP, REST API and an Expo app. |
| [richardguerre/flow](https://github.com/richardguerre/flow) | 6 | TypeScript | agpl-3.0 | A plugin-based daily planner to keep you in the flow. |
| [ahspadafora/dailyPlanner](https://github.com/ahspadafora/dailyPlanner) | 6 | Swift |  | a daily planner app written in Swift 4 |
| [Dudu7352/plans](https://github.com/Dudu7352/plans) | 1 | TypeScript | gpl-2.0 | Tauri calendar application |
| [tyc/Tauri_calendar_week](https://github.com/tyc/Tauri_calendar_week) | 0 | HTML |  | A calendar week implementation using Tauri and Rust |
| [santiagopedro1/tauri-calendar](https://github.com/santiagopedro1/tauri-calendar) | 0 | Svelte |  |  |
| [marsh31/tauri-calendar](https://github.com/marsh31/tauri-calendar) | 0 | TypeScript |  | calendar app using tauri |
| [auphong2707/tauri-calendar](https://github.com/auphong2707/tauri-calendar) | 0 | JavaScript | mit | This project aims to create a calendar desktop app which can run multi-platform by using Tauri |
