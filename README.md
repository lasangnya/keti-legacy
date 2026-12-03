<p align="center">
  <img src="assets/images/logo.png" alt="keti" width="220">
</p>

<p align="center">
  <b>Short, calm health reminders for people who work at a computer.</b><br>
  A research prototype for macOS and Windows, built with Flutter.
</p>

<p align="center">
  <a href="https://github.com/lasangnya/keti-legacy/actions/workflows/ci.yml"><img src="https://github.com/lasangnya/keti-legacy/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey" alt="Platforms: macOS and Windows">
  <img src="https://img.shields.io/badge/Flutter-stable-02569B?logo=flutter" alt="Flutter">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="License: MIT"></a>
</p>

<p align="center">
  <img src="docs/images/reminder-character.gif" alt="Character reminder: Keti the capybara drinking water" height="150">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/images/reminder-ambient.gif" alt="Ambient reminder: a water drop" height="150">
</p>

---

keti reminds you to drink water and take short breaks while you work, and records
how you respond. It was built as the study instrument for a master's thesis in
Digital Media at the University of Bremen: **Where Should It Live? The Impact of
Screen Placement and Presentation Style on Health Reminders**.

*Keti* (කෙටි) means "short" in Sinhala.

> **Status:** the study is finished and this repository is kept as a record of
> the study app ("legacy"). A general-purpose successor is in progress
> separately.

## The study in one picture

Health reminders are easy to ignore, and an annoying one gets switched off. The
thesis asks whether it matters **where** a reminder appears and **how** it looks.
In a field study, 35 people used keti on their own computers during a normal
workday, and each of them saw all four combinations:

|                     | **Ambient**: a calm coloured shape | **Character**: Keti, an animated capybara |
|---------------------|:---:|:---:|
| **Next to the cursor**  | <img src="docs/images/cursor-ambient.png" alt="Ambient water drop next to the cursor" height="120"> | <img src="docs/images/cursor-character.png" alt="Keti drinking next to the cursor" height="120"> |
| **Under the menu bar**  | <img src="docs/images/tray-ambient.png" alt="Ambient pill under the menu bar" height="120"> | <img src="docs/images/tray-character.png" alt="Keti in a pill under the menu bar" height="120"> |

About 45 seconds after each reminder, a small card asks whether the person did
it (**Done** / **Not now**, or *Ignored* if it times out). keti logs when each
reminder appeared, how long it stayed and how people answered. It never records
screen contents or keystrokes.

<p align="center">
  <img src="docs/images/legacy-guidelines.png" alt="Onboarding step 1 of 7: Welcome to Keti" width="49%">
  <img src="docs/images/legacy-prestudy.png" alt="Onboarding step 3 of 7: pre-study questionnaire" width="49%">
</p>
<p align="center"><sub>The seven-step onboarding participants go through before the study day starts.</sub></p>

## Features

- **One codebase, two modes.**
  - **Participant app:** enter a participant code (no account) and follow the day
    protocol: reminders, then compliance cards, then an end-of-day questionnaire.
  - **Researcher console:** a password-gated admin view to create participants,
    assign the order of reminder styles, activate Day 2, manage questionnaire
    links and fire test reminders.
- **Reminders above everything.** Overlays appear on top of other apps, including
  full-screen ones. On macOS they are native Swift windows
  ([`macos/Runner/`](macos/Runner)); on Windows they are native Win32 windows
  ([`windows/runner/`](windows/runner)).
- **Data you can trust.** Every event is written to a local CSV and to Cloud
  Firestore, and stamped with the app and protocol versions. Node.js scripts
  export or delete a participant's data.
- **Locked-down backend.** Firestore security rules separate participants from
  researchers (`admin` custom claim), and an emulator test suite covers them.
- **CI.** GitHub Actions runs `flutter analyze` and the Flutter test suite on
  every push and pull request.

## Tech stack

Flutter · Dart · Riverpod · Firebase Auth · Cloud Firestore · Swift (AppKit) ·
C++ (Win32) · Node.js · GitHub Actions

## Repository layout

```
lib/
  domain/         study protocol, schedules and reminder content (pure Dart)
  application/    Riverpod state: study flow, reminders, admin
  core/           services (Firestore, local CSV store, platform channels), theme, config
  presentation/   pages and widgets: participant flow, admin console, test mode
macos/Runner/     native macOS overlays (cursor pill, dynamic island, tray pill, compliance card)
windows/runner/   native Win32 overlays
assets/           fonts, logo and the reminder animation frames
test/             unit and widget tests
tooling/          Firestore rules tests, admin-claim setup, export/delete scripts, macOS packaging
docs/             participant install guide, onboarding script, README images
```

## Getting started

### Prerequisites

| | macOS | Windows |
|---|---|---|
| Flutter SDK | stable channel (`flutter doctor` clean) | stable channel (`flutter doctor` clean) |
| Toolchain | Xcode + CocoaPods | Visual Studio 2022 with **Desktop development with C++** |
| Firebase | your own Firebase project | the same project, with a Windows (web-style) app added |

### 1. Configure Firebase (local only)

Firebase config is **not** committed. Copy the templates and fill them in from
the Firebase console (Project settings → Your apps):

| Template | Copy to |
|---|---|
| `.firebaserc.example` | `.firebaserc` (set `projects.default`, or run `firebase use --add`) |
| `lib/firebase_options.dart.example` | `lib/firebase_options.dart` (fill in both the `macos` and `windows` blocks) |
| `macos/Runner/GoogleService-Info.plist.example` | `macos/Runner/GoogleService-Info.plist` |
| `.env.local.example` | `.env.local` (optional: your own record of the values) |

All of these targets are gitignored.

Then, once, in the Firebase console:

1. Enable **Anonymous** sign-in (Authentication → Sign-in method).
2. Add a researcher account (Authentication → Users → Add user, email/password).
3. Give that account the `admin` claim:

   ```sh
   cd tooling && npm install
   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
     node set_admin.js researcher@example.com
   ```

4. Deploy the rules. There are two sets:
   - [`firestore.rules`](firestore.rules) is what `firebase deploy --only firestore:rules`
     deploys. It is the **closed** set: only the researcher account can read or
     write, and the participant app has no access.
   - [`firestore.study.rules`](firestore.study.rules) is the set used while the
     study ran. It lets the unauthenticated participant app reach its paths, which
     also means **anyone who knows the project ID can read participant data**.
     To run a study, point `firebase.json` at a reviewed copy of it, and switch
     back to `firestore.rules` as soon as data collection ends.

### 2. Run

```sh
flutter pub get

flutter run -d macos          # participant app (or -d windows)
flutter run -d macos --dart-define=KETI_ADMIN=true   # researcher console
```

From the participant app you can also open the researcher console with
**Researcher Access** (top right). It starts a second window, so both run side by
side against the same project.

To develop against the Firebase Emulator Suite instead of a real project:

```sh
firebase emulators:start --only auth,firestore
flutter run -d macos --dart-define=USE_FIRESTORE_EMULATOR=true
```

Other build flags (`APP_ENV`, `KETI_PARTICIPANT_AUTH`) are documented in
[`lib/core/constants/app_config.dart`](lib/core/constants/app_config.dart).

### 3. Test

```sh
flutter analyze
flutter test                        # Dart unit and widget tests
cd tooling && npm run test:rules    # both rule sets (needs Java 21+)
```

## Running a study day

1. **Researcher:** set the questionnaire links on the **Links** tab (they support
   `{participantId}` and `{day}` placeholders). Create participants on the
   **Participants** tab: odd serial numbers start with Ambient, even ones with
   Character, and you can override this.
2. **Participant:** launch keti, enter the code (e.g. `P014`) and tap
   **Start Day N**, then keep working normally for about two hours.
3. Eight reminders appear during that time. They can't be dismissed. Each one is
   followed by the compliance card, which closes itself after 15 seconds.
4. After the last reminder, keti shows "Day N complete" and opens the end-of-day
   questionnaire.
5. **Researcher:** before Day 2, open the participant and tap **Activate Day 2**.

## Where data lives

| Source | Location |
|---|---|
| Device CSVs | `~/Documents/keti_data/{code}/{dayId}/events.csv` (Windows: `%USERPROFILE%\Documents\…`) |
| Firestore (authoritative) | `participants/{code}/studySessions/{dayId}/reminderEvents/{eventId}` |
| Admin in-app export | `~/Documents/keti_exports/{code}_events.csv` |
| Script export | `node tooling/export.js` |

Sandboxed macOS release builds resolve `~/Documents` inside the app container
(`~/Library/Containers/app.keti.keti/Data/Documents/`).

**Withdrawal:** `node tooling/delete_participant.js P014` removes a participant's
Firestore data. Delete the matching `keti_data/P014/` folder on their machine as
well.

## Packaging

- **macOS:** `tooling/package_macos.sh` builds `dist/keti-<version>.dmg`. Without
  a Developer ID it signs ad-hoc, and participants clear the quarantine flag
  once, as described in [`docs/participant-install.md`](docs/participant-install.md).
  To produce a signed, notarized DMG, set `MACOS_SIGN_IDENTITY` and
  `MACOS_NOTARY_PROFILE` (see the header of the script).
- **Windows:** `flutter build windows --release`, then compile
  [`keti.iss`](keti.iss) with Inno Setup.

## More docs

- [`tooling/README.md`](tooling/README.md): rules tests and admin scripts
- [`docs/participant-install.md`](docs/participant-install.md): install guide sent to participants
- [`docs/participant-tutorial-script.md`](docs/participant-tutorial-script.md): wording of the in-app onboarding

## License

The code is released under the [MIT License](LICENSE). The bundled Geist fonts
in `assets/fonts/` are by Vercel and are licensed separately under the SIL Open
Font License 1.1 ([`assets/fonts/OFL.txt`](assets/fonts/OFL.txt)).
