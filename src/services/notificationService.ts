import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppNotification } from '../types';

const NOTIFICATIONS_COLLECTION = 'notifications';

export function subscribeToUserNotifications(
  userId: string,
  callback: (notifications: AppNotification[]) => void
): () => void {
  const q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list: AppNotification[] = [];
      snapshot.forEach((d) => {
        const item = { id: d.id, ...d.data() } as AppNotification;
        if (
          item.userId === userId ||
          item.userId === 'all' ||
          item.userId === 'admin_broadcast' ||
          item.userId === 'staff_broadcast'
        ) {
          list.push(item);
        }
      });
      callback(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, NOTIFICATIONS_COLLECTION);
    }
  );

  return unsubscribe;
}

export async function sendNotification(
  data: Omit<AppNotification, 'id' | 'createdAt' | 'read'>
): Promise<void> {
  const now = new Date().toISOString();
  try {
    await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
      ...data,
      read: false,
      createdAt: now,
    });
  } catch (error) {
    console.error('Failed to dispatch notification:', error);
  }
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const path = `${NOTIFICATIONS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  try {
    const q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('read', '==', false)
    );
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);

    let count = 0;
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (
        data.userId === userId ||
        data.userId === 'all' ||
        data.userId === 'admin_broadcast' ||
        data.userId === 'staff_broadcast'
      ) {
        batch.update(docSnap.ref, { read: true });
        count++;
      }
    });

    if (count > 0) {
      await batch.commit();
    }
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error);
  }
}
