# keti tooling

Firebase-side tooling for the study prototype.

## Firestore rules tests (Emulator Suite)

Two suites, run one after the other:

- `rules_tests/closed.rules.test.js` checks the deployed `../firestore.rules`
  (study closed): nobody without the `admin` claim can read or write any path,
  and the researcher account still can.
- `rules_tests/study.rules.test.js` checks `../firestore.study.rules`, the set
  used while the study ran: participant vs admin access, activeDay gate,
  session/event field whitelists, catch-all.

Requirements: Java **21+** (firebase-tools emulators refuse older JDKs) and
`npm install` once.

```sh
npm install
# Homebrew JDK example — any JDK >= 21 works:
export JAVA_HOME=/opt/homebrew/opt/openjdk@26/libexec/openjdk.jdk/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"

npm run test:rules
```

`test:rules` wraps `firebase emulators:exec --only auth,firestore`, so the
emulators start and stop around the suite automatically.

## One-time Firebase console setup

- Create the Firestore database `(default)`, e.g.
  `firebase firestore:databases:create "(default)" --location europe-west3`.
- Deploy the rules: `firebase deploy --only firestore:rules` (deploys the
  closed, admin-only `firestore.rules`).
- Enable the Anonymous sign-in provider in the Firebase console
  (Authentication → Sign-in method → Anonymous → Enable). The CLI cannot
  toggle auth providers.

### Admin-claim setup (one-time)

After creating the researcher account in Firebase Auth (email/password),
grant the `admin` claim:

```sh
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
  node tooling/set_admin.js researcher@example.com
```

Run `npm install` in `tooling/` first.

