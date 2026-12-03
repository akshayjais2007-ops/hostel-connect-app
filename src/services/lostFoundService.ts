import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { LostFoundItem, LostFoundCategory, LostFoundType } from '../types';

const LOST_FOUND_COLLECTION = 'lostAndFound';
const NOTIFICATIONS_COLLECTION = 'notifications';

// Create a new Lost & Found listing
export async function createLostFoundItem(
  data: Omit<LostFoundItem, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'resolvedAt'>
): Promise<string> {
  const now = new Date().toISOString();
  try {
    const docRef = await addDoc(collection(db, LOST_FOUND_COLLECTION), {
      ...data,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });

    // Notify hostel community
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: 'all',
        title: `Lost & Found: ${data.type === 'Lost' ? '🔍 Lost' : '✨ Found'} ${data.title}`,
        message: `${data.userName} reported a ${data.type.toLowerCase()} item (${data.category}) near ${data.location}.`,
        type: 'notice',
        read: false,
        createdAt: now,
      });
    } catch {
      // Non-critical notification failure
    }

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, LOST_FOUND_COLLECTION);
  }
}

// Subscribe to all Lost & Found items (newest first)
export function subscribeToLostFoundItems(callback: (items: LostFoundItem[]) => void): () => void {
  const q = query(collection(db, LOST_FOUND_COLLECTION), orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: LostFoundItem[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        items.push({
          id: d.id,
          type: (data.type as LostFoundType) || 'Lost',
          title: data.title || '',
          description: data.description || '',
          category: (data.category as LostFoundCategory) || 'Other',
          photoUrl: data.photoUrl,
          date: data.date || '',
          location: data.location || '',
          status: data.status || 'Active',
          userId: data.userId || '',
          userName: data.userName || 'Hostel Resident',
          userRole: data.userRole || 'student',
          userRoom: data.userRoom || 'Unknown',
          userPhone: data.userPhone,
          userEmail: data.userEmail,
          resolvedAt: data.resolvedAt,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });
      callback(items);
    },
    (error) => {
      console.warn('Lost & Found subscription notice:', error);
      callback([]);
    }
  );

  return unsubscribe;
}

// Alias for backwards compatibility
export const subscribeToLostFound = subscribeToLostFoundItems;

// Mark an item as Claimed / Returned (own post)
export async function markLostFoundItemClaimed(id: string): Promise<void> {
  const now = new Date().toISOString();
  const path = `${LOST_FOUND_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, LOST_FOUND_COLLECTION, id), {
      status: 'Resolved',
      resolvedAt: now,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Delete / remove post (by author or warden/admin)
export async function deleteLostFoundItem(id: string): Promise<void> {
  const path = `${LOST_FOUND_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, LOST_FOUND_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
