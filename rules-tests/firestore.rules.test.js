// Prüft firestore.rules gegen genau die Zugriffe, die Drill.html macht.
// Läuft im Firestore-Emulator: npm test
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

let env;
const items = (n) => Array.from({ length: n }, (_, i) => ({ id: `x${i}` }));

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-assistr',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/david/data/plans'), { plans: items(5), drillMins: {}, updatedAt: 1 });
    await setDoc(doc(db, 'users/david/data/drills'), { drills: items(1) });
    await setDoc(doc(db, 'users/david/data/profile'), { kuerzel: 'david', teams: ['wieselherren2'] });
    await setDoc(doc(db, 'teams/wieselherren2/data/drills'), { drills: items(10) });
    await setDoc(doc(db, 'teams/wieselherren2/data/sharedPlans'), { plans: items(5) });
    await setDoc(doc(db, 'teams/wieselherren2/data/seasons'), { phases: items(8) });
    await setDoc(doc(db, 'public/drills'), { drills: items(49) });
    await setDoc(doc(db, 'joinCodes/E2IV0L'), { teamId: 'wieselherren2' });
  });
});

// Drill.html meldet sich anonym an; manche Zugriffe laufen aber schon vorher.
const clients = {
  anonym: () => env.authenticatedContext('anon-uid', { firebase: { sign_in_provider: 'anonymous' } }).firestore(),
  'ohne Login': () => env.unauthenticatedContext().firestore(),
};

for (const [name, client] of Object.entries(clients)) {
  describe(`Live-App-Zugriffe (${name}) funktionieren weiter`, () => {
    it('liest alle Dokumente, die Drill.html liest', async () => {
      const db = client();
      for (const p of [
        'public/drills', 'public/plans', 'public/templates', 'joinCodes/E2IV0L',
        'teams/wieselherren2/data/drills', 'teams/wieselherren2/data/sharedPlans',
        'teams/wieselherren2/data/sharedTemplates', 'teams/wieselherren2/data/seasons',
        'teams/wieselherren2/data/meta', 'teams/wieselherren2/data/profile',
        'users/david/data/profile', 'users/david/data/drills', 'users/david/data/plans',
        'users/david/data/planTemplates', 'users/david/data/seasons',
        'users/neuerUser/data/profile',
      ]) await assertSucceeds(getDoc(doc(db, p)));
    });

    it('speichert Pläne, Drills, Templates, Saison, Profil und Join-Codes', async () => {
      const db = client();
      await assertSucceeds(setDoc(doc(db, 'users/david/data/plans'), { plans: items(6), drillMins: {}, updatedAt: 2 }));
      await assertSucceeds(setDoc(doc(db, 'users/david/data/drills'), { drills: [], updatedAt: 2 })); // letzten privaten Drill löschen
      await assertSucceeds(setDoc(doc(db, 'users/david/data/planTemplates'), { templates: items(2) }));
      await assertSucceeds(setDoc(doc(db, 'users/david/data/profile'), { lastSeen: 2 }, { merge: true }));
      await assertSucceeds(setDoc(doc(db, 'users/neu/data/profile'), { kuerzel: 'neu', teams: [] }));
      await assertSucceeds(setDoc(doc(db, 'users/neu/data/plans'), { plans: [], drillMins: {} }));
      await assertSucceeds(setDoc(doc(db, 'teams/wieselherren2/data/drills'), { drills: items(11) }));
      await assertSucceeds(setDoc(doc(db, 'teams/wieselherren2/data/sharedPlans'), { plans: items(4) }));
      await assertSucceeds(setDoc(doc(db, 'teams/wieselherren2/data/seasons'), { phases: items(7) }));
      await assertSucceeds(setDoc(doc(db, 'teams/wieselherren2/data/meta'), { drillsMigrated: true }, { merge: true }));
      await assertSucceeds(setDoc(doc(db, 'teams/neuesteam/data/profile'), { teamId: 'neuesteam', admins: ['neu'] }));
      await assertSucceeds(setDoc(doc(db, 'public/drills'), { drills: items(50) }));
      await assertSucceeds(setDoc(doc(db, 'joinCodes/ABC123'), { teamId: 'neuesteam', createdAt: 1 }));
      await assertSucceeds(setDoc(doc(db, 'joinCodes/E2IV0L'), { deleted: true }, { merge: true }));
    });
  });

  describe(`Gesperrt (${name})`, () => {
    it('kein Auflisten / Abfragen', async () => {
      const db = client();
      await assertFails(getDocs(collectionGroup(db, 'data')));
      await assertFails(getDocs(collection(db, 'public')));
      await assertFails(getDocs(collection(db, 'joinCodes')));
      await assertFails(getDocs(collection(db, 'users/david/data')));
      await assertFails(getDocs(collection(db, 'teams/wieselherren2/data')));
    });

    it('kein Leeren gefüllter Listen (Login-Race, fbSaveDrills)', async () => {
      const db = client();
      await assertFails(setDoc(doc(db, 'users/david/data/plans'), { plans: [], drillMins: {} }));
      await assertFails(setDoc(doc(db, 'users/david/data/plans'), { drillMins: {} }));
      await assertFails(setDoc(doc(db, 'teams/wieselherren2/data/drills'), { drills: [] }));
      await assertFails(setDoc(doc(db, 'teams/wieselherren2/data/sharedPlans'), { plans: [] }));
      await assertFails(setDoc(doc(db, 'teams/wieselherren2/data/seasons'), { phases: [] }));
      await assertFails(setDoc(doc(db, 'public/drills'), { drills: [] }));
    });

    it('kein Löschen von Dokumenten', async () => {
      const db = client();
      await assertFails(deleteDoc(doc(db, 'users/david/data/plans')));
      await assertFails(deleteDoc(doc(db, 'joinCodes/E2IV0L')));
    });

    it('keine unbekannten Pfade', async () => {
      const db = client();
      await assertFails(getDoc(doc(db, 'teams/wieselherren2/data/plans')));
      await assertFails(setDoc(doc(db, 'foo/bar'), { a: 1 }));
      await assertFails(setDoc(doc(db, 'users/david/data/geheim'), { a: 1 }));
      await assertFails(getDoc(doc(db, 'public/irgendwas')));
    });
  });
}
