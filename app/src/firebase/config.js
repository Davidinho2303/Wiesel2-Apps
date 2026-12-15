// Firebase-Web-Config aus Vite-Env (VITE_FIREBASE_*). Siehe .env.example.
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const LIVE_PROJECT_ID = 'wiesel2app';

export function isConfigured(cfg = firebaseConfig) {
  return Boolean(cfg.apiKey && cfg.projectId && cfg.appId);
}
