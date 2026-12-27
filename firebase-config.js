import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// Firebase Web App Configuration
export const firebaseConfig = {
  apiKey: "AIzaSyB4d-fPL09F-z1_Q63HyTPbLvH2yIzK-Ws",
  authDomain: "mini-project-da5ca.firebaseapp.com",
  projectId: "mini-project-da5ca",
  storageBucket: "mini-project-da5ca.firebasestorage.app",
  messagingSenderId: "1058161017944",
  appId: "1:1058161017944:web:a2f5b8105c1274cdc2762d",
  measurementId: "G-4QPMQEV0KY",
};

export function isFirebaseConfigured() {
  return (
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith("YOUR_") &&
    Boolean(firebaseConfig.authDomain) &&
    !firebaseConfig.authDomain.startsWith("YOUR_") &&
    Boolean(firebaseConfig.projectId) &&
    !firebaseConfig.projectId.startsWith("YOUR_") &&
    Boolean(firebaseConfig.appId) &&
    !firebaseConfig.appId.startsWith("YOUR_")
  );
}

const firebaseReady = isFirebaseConfigured();
export const firebaseApp = firebaseReady ? initializeApp(firebaseConfig) : null;

let firestoreInstance = null;
if (firebaseApp) {
  try {
    firestoreInstance = initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    firestoreInstance = getFirestore(firebaseApp);
  }
}

export const db = firestoreInstance;
