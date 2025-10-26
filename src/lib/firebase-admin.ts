import { AppOptions, cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : undefined;

const options: AppOptions = {};

if (serviceAccountKey) {
  options.credential = cert(serviceAccountKey);
} else {
  console.warn("FIREBASE_SERVICE_ACCOUNT_KEY is not set. Firebase Admin will use default credentials if available.");
}

if (process.env.FIREBASE_STORAGE_BUCKET) {
  options.storageBucket = process.env.FIREBASE_STORAGE_BUCKET;
}

const adminApp = getApps().length ? getApp() : initializeApp(options);

export const adminAuth = getAuth(adminApp);

// IMPORTANT: Specify the "icebreaker" database (not the default database)
// If you have multiple Firestore databases, you must specify the database ID
export const adminDb = getFirestore(adminApp, "icebreaker");

export const adminStorage = getStorage(adminApp);

// Initialize Firestore settings
if (adminDb && serviceAccountKey) {
  console.log("✅ Firebase Admin initialized for project:", serviceAccountKey.project_id);
  console.log("✅ Using Firestore database: icebreaker");
}