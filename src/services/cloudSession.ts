import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  clearAllCloudEntries,
  createCloudEntry,
  deleteCloudEntry,
  ensureUserProfile,
  migrateLocalEntriesToCloud,
  subscribeUserEntries,
  updateCloudEntry,
  updateUserCustomBazarItems,
  updateUserTheme,
} from './firestoreService';

export interface CloudUserSummary {
  uid: string;
  displayName: string | null;
  email: string | null;
}

export function subscribeAuthUser(cb: (user: CloudUserSummary | null) => void): () => void {
  return onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) {
      cb(null);
      return;
    }
    cb({
      uid: firebaseUser.uid,
      displayName: firebaseUser.displayName,
      email: firebaseUser.email,
    });
  });
}

export async function signInWithGoogleCloud(): Promise<CloudUserSummary | null> {
  const cred = await signInWithPopup(auth, googleProvider);
  if (!cred.user) return null;
  return {
    uid: cred.user.uid,
    displayName: cred.user.displayName,
    email: cred.user.email,
  };
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

export {
  clearAllCloudEntries,
  createCloudEntry,
  deleteCloudEntry,
  ensureUserProfile,
  migrateLocalEntriesToCloud,
  subscribeUserEntries,
  updateCloudEntry,
  updateUserCustomBazarItems,
  updateUserTheme,
};
