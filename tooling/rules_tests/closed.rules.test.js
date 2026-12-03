/**
 * Deployed Firestore rules suite: firestore.rules (study closed, admin-only).
 *
 * Run with:  npm run test:rules   (from tooling/)
 *
 * Checks that:
 *  - nobody without the admin claim can read or write anything, signed in or not
 *  - the researcher account (admin claim) can still read and write the data
 */
const { describe, it, before, after, beforeEach } = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, deleteDoc } = require('firebase/firestore');

const RULES = readFileSync(join(__dirname, '..', '..', 'firestore.rules'), 'utf8');

// Every path the participant app or the researcher console used.
const PATHS = [
  'config/study',
  'links/questionnaires',
  'participants/P001',
  'participants/P001/schedules/day1',
  'participants/P001/studySessions/day1',
  'participants/P001/studySessions/day1/reminderEvents/e1',
  'anything/else',
];

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'keti-rules-test',
    firestore: { rules: RULES },
  });
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  // Existing study data, written past the rules.
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    for (const path of PATHS) {
      await setDoc(doc(ctx.firestore(), path), { seeded: true, activeDay: 1 });
    }
  });
});

const contexts = {
  unauthenticated: () => testEnv.unauthenticatedContext().firestore(),
  'signed in without admin claim': () =>
    testEnv.authenticatedContext('participant-1').firestore(),
  'signed in with admin: false': () =>
    testEnv.authenticatedContext('someone', { admin: false }).firestore(),
};

for (const [name, db] of Object.entries(contexts)) {
  describe(`closed rules: ${name}`, () => {
    for (const path of PATHS) {
      it(`cannot read ${path}`, async () => {
        await assertFails(getDoc(doc(db(), path)));
      });
      it(`cannot write ${path}`, async () => {
        await assertFails(setDoc(doc(db(), path), { x: 1 }));
      });
      it(`cannot delete ${path}`, async () => {
        await assertFails(deleteDoc(doc(db(), path)));
      });
    }
  });
}

describe('closed rules: researcher (admin claim)', () => {
  const adminDb = () =>
    testEnv.authenticatedContext('researcher-1', { admin: true }).firestore();

  for (const path of PATHS) {
    it(`can read ${path}`, async () => {
      await assertSucceeds(getDoc(doc(adminDb(), path)));
    });
    it(`can write ${path}`, async () => {
      await assertSucceeds(setDoc(doc(adminDb(), path), { x: 1 }, { merge: true }));
    });
  }
});
