import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

/**
 * Unified single Firebase project configuration: tpn123-cb59c (asia-southeast1)
 * Note: Firebase web client identifiers are intentionally public; all data protection
 * is strictly enforced server-side via firestore.rules and database.rules.json.
 */
export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC8tvxuX0hGZBifaFzd4ZY2WhkI-R8wop4',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'tpn123-cb59c.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://tpn123-cb59c-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'tpn123-cb59c',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'tpn123-cb59c.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '445798785890',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:445798785890:web:219ad630f0bc341740823b',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NEZBPDTQ87',
} as const;

let appInstance: FirebaseApp | null = null;
let firestoreInstance: Firestore | null = null;
let authInstance: Auth | null = null;
let rtdbInstance: Database | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  }
  return appInstance;
}

export function getUnifiedFirestore(): Firestore {
  if (firestoreInstance) return firestoreInstance;
  const app = getFirebaseApp();
  try {
    if (typeof indexedDB !== 'undefined') {
      firestoreInstance = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
      return firestoreInstance;
    }
  } catch {
    // Fallback when IndexedDB is unavailable (private browsing / tests)
  }
  firestoreInstance = getFirestore(app);
  return firestoreInstance;
}

export function getUnifiedAuth(): Auth {
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  return authInstance;
}

export function getUnifiedRtdb(): Database {
  if (!rtdbInstance) {
    rtdbInstance = getDatabase(getFirebaseApp());
  }
  return rtdbInstance;
}
