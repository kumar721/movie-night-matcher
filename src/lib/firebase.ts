import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { getFirebaseConfig } from './env';

interface FirebaseHandles {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
}

let cachedHandles: FirebaseHandles | null = null;
let cachedConfigFingerprint = '';

export function getFirebaseHandles(): FirebaseHandles | null {
  const { config } = getFirebaseConfig();
  if (!config) return null;

  const fingerprint = `${config.apiKey}|${config.projectId}|${config.appId}`;
  if (cachedHandles && cachedConfigFingerprint === fingerprint) {
    return cachedHandles;
  }

  try {
    const appName = 'movie-night-matcher';
    const existing = getApps().find((a) => a.name === appName);
    const app = existing ?? initializeApp(config, appName);
    const db = getFirestore(app);
    const auth = getAuth(app);

    cachedHandles = { app, db, auth };
    cachedConfigFingerprint = fingerprint;
    return cachedHandles;
  } catch (err) {
    console.warn('Failed to initialize Firebase:', err);
    return null;
  }
}

export async function ensureFirebaseUserId(): Promise<string | null> {
  const handles = getFirebaseHandles();
  if (!handles) return null;

  if (handles.auth.currentUser?.uid) {
    return handles.auth.currentUser.uid;
  }

  try {
    const cred = await signInAnonymously(handles.auth);
    return cred.user.uid;
  } catch (err) {
    console.warn('Anonymous Firebase Auth unavailable (enable it in Firebase Console or check rules):', err);
    return null;
  }
}
