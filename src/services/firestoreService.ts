import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  isValidThemeId,
  LedgerEntry,
  sanitizeCustomBazarItems,
  sanitizeEntry,
  ThemeId,
} from '../utils/ledger';

export interface CloudProfileData {
  theme: ThemeId;
  customBazarItems: string[];
}

export async function ensureUserProfile(
  uid: string,
  fallbackTheme: ThemeId,
  fallbackCustomItems: string[]
): Promise<CloudProfileData> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        theme: isValidThemeId(data.theme) ? data.theme : fallbackTheme,
        customBazarItems: Array.isArray(data.customBazarItems)
          ? sanitizeCustomBazarItems(data.customBazarItems.map(String))
          : [],
      };
    }
    const cleanItems = sanitizeCustomBazarItems(fallbackCustomItems);
    await setDoc(ref, {
      ownerId: uid,
      theme: fallbackTheme,
      customBazarItems: cleanItems,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { theme: fallbackTheme, customBazarItems: cleanItems };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserTheme(uid: string, theme: ThemeId): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserCustomBazarItems(uid: string, items: string[]): Promise<void> {
  const path = `users/${uid}`;
  const cleanItems = sanitizeCustomBazarItems(items);
  try {
    await updateDoc(doc(db, 'users', uid), {
      customBazarItems: cleanItems,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserEntries(
  uid: string,
  onData: (entries: LedgerEntry[]) => void,
  onError: (error: Error) => void
): () => void {
  const path = `users/${uid}/entries`;
  const q = query(
    collection(db, 'users', uid, 'entries'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: LedgerEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const createdTs = d.createdAt instanceof Timestamp ? d.createdAt.toMillis() : Date.now();
        list.push({
          id: docSnap.id,
          type: d.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
          categoryId: String(d.categoryId || 'other'),
          categoryName: String(d.categoryName || 'অন্যান্য'),
          subcategory: String(d.subcategory || ''),
          emoji: String(d.emoji || '📝'),
          amount: Number(d.amount) || 0,
          note: String(d.note || ''),
          date: String(d.date || ''),
          time: String(d.time || ''),
          createdAtMs: createdTs,
        });
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudEntry(uid: string, entry: LedgerEntry): Promise<void> {
  const clean = sanitizeEntry(entry);
  if (!clean) return;
  const path = `users/${uid}/entries/${clean.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'entries', clean.id), {
      ownerId: uid,
      type: clean.type,
      categoryId: clean.categoryId,
      categoryName: clean.categoryName,
      subcategory: clean.subcategory,
      emoji: clean.emoji,
      amount: clean.amount,
      note: clean.note,
      date: clean.date,
      time: clean.time,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudEntry(
  uid: string,
  entryId: string,
  amount: number,
  note: string
): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), {
      amount: Math.max(1, Math.min(100_000_000, Math.round(amount))),
      note: note.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllCloudEntries(uid: string, entryIds: string[]): Promise<void> {
  const path = `users/${uid}/entries`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < entryIds.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const id of entryIds.slice(i, i + chunkSize)) {
        batch.delete(doc(db, 'users', uid, 'entries', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function migrateLocalEntriesToCloud(
  uid: string,
  localEntries: LedgerEntry[]
): Promise<number> {
  const path = `users/${uid}/entries`;
  const cleanEntries = localEntries
    .map((e) => sanitizeEntry(e))
    .filter((e): e is LedgerEntry => e !== null)
    .slice(0, 200);

  if (cleanEntries.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const entry of cleanEntries) {
      batch.set(doc(db, 'users', uid, 'entries', entry.id), {
        ownerId: uid,
        type: entry.type,
        categoryId: entry.categoryId,
        categoryName: entry.categoryName,
        subcategory: entry.subcategory,
        emoji: entry.emoji,
        amount: entry.amount,
        note: entry.note,
        date: entry.date,
        time: entry.time,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return cleanEntries.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
