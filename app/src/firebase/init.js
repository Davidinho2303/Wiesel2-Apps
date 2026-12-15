import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { firebaseConfig, isConfigured } from './config.js';

let services = null;

/** Initialisiert Firebase genau einmal. Gibt null zurück, wenn keine Config gesetzt ist. */
export function getFirebase() {
  if (services) return services;
  if (!isConfigured()) return null;
  const app = initializeApp(firebaseConfig);
  services = {
    app,
    auth: getAuth(app),
    db: initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    }),
    storage: getStorage(app),
  };
  return services;
}
