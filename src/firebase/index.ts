import { getApps, initializeApp, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';
import { firebaseConfig } from './config';

let app: FirebaseApp;
let auth: Auth;
let db: Database;

export function initializeFirebase() {
  if (getApps().length > 0) {
    app = getApp();
  } else {
    app = initializeApp(firebaseConfig);
  }
  auth = getAuth(app);
  db = getDatabase(app);
  return { app, auth, db };
}

export * from './provider';
export * from './client-provider';
export { useUser } from './auth/use-user';
