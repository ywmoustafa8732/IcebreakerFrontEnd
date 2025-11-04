import type { FirebaseApp } from "firebase/app";
import { getApp, getApps, initializeApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import { browserLocalPersistence, connectAuthEmulator, getAuth, setPersistence } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import type { FirebaseStorage } from "firebase/storage";
import { connectStorageEmulator, getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

let firebaseApp: FirebaseApp | null = null;
let emulatorLinked = false;

function assertBrowser() {
  if (typeof window === "undefined") {
    throw new Error("Firebase client is only available in the browser");
  }
}

function assertConfig() {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new Error("Missing Firebase client configuration. Check NEXT_PUBLIC_FIREBASE_* env variables.");
  }
}

function linkEmulators(auth: Auth, db: Firestore, storage: FirebaseStorage) {
  if (emulatorLinked || typeof window === "undefined") {
    return;
  }

  const host = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST;
  const portsRaw = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_PORTS;

  if (!host || !portsRaw) {
    return;
  }

  try {
    const ports = JSON.parse(portsRaw) as { auth?: number; firestore?: number; storage?: number };

    if (ports.auth) {
      connectAuthEmulator(auth, `http://${host}:${ports.auth}`, { disableWarnings: true });
    }

    if (ports.firestore) {
      connectFirestoreEmulator(db, host, ports.firestore);
    }

    if (ports.storage) {
      connectStorageEmulator(storage, host, ports.storage);
    }

    emulatorLinked = true;
  } catch (error) {
    console.warn("Failed to connect Firebase emulators", error);
  }
}

function ensureFirebaseApp(): FirebaseApp {
  assertBrowser();
  
  if (firebaseApp) {
    return firebaseApp;
  }

  // Check config first
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    const error = new Error("Missing Firebase client configuration. Check NEXT_PUBLIC_FIREBASE_* env variables.");
    console.error("[firebase-client]", error.message);
    throw error;
  }

  try {
    firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  } catch (error) {
    console.error("[firebase-client] Failed to initialize Firebase app:", error);
    throw error;
  }

  return firebaseApp;
}

function getFirebaseServices() {
  const app = ensureFirebaseApp();
  const auth = getAuth(app);
  const db = getFirestore(app);
  const storage = getStorage(app);

  // Set auth persistence to local (persists across browser sessions)
  setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.error("Failed to set auth persistence:", error);
  });

  linkEmulators(auth, db, storage);

  return { app, auth, db, storage } as const;
}

export function getFirebaseApp(): FirebaseApp {
  return getFirebaseServices().app;
}

export function getFirebaseAuth(): Auth {
  return getFirebaseServices().auth;
}

export function getFirebaseDb(): Firestore {
  return getFirebaseServices().db;
}

export function getFirebaseStorage(): FirebaseStorage {
  return getFirebaseServices().storage;
}
