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
import { HousekeepingMessage, HousekeepingStatus } from '../types';

const HOUSEKEEPING_COLLECTION = 'housekeepingMessages';
const NOTIFICATIONS_COLLECTION = 'notifications';

// Send a quick housekeeping message (Student)
export async function sendHousekeepingMessage(data: {
  studentId: string;
  studentName: string;
  studentRoom: string;
  studentPhone?: string;
  message: string;
}): Promise<string> {
  const now = new Date().toISOString();
  try {
    const docRef = await addDoc(collection(db, HOUSEKEEPING_COLLECTION), {
      studentId: data.studentId,
      studentName: data.studentName,
      studentRoom: data.studentRoom,
      studentPhone: data.studentPhone || '',
      message: data.message.trim(),
      status: 'Sent' as HousekeepingStatus,
      createdAt: now,
      updatedAt: now,
    });

    // Notify staff & admin
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: 'staff_broadcast',
        title: `🧹 Housekeeping: Room ${data.studentRoom}`,
        message: `${data.studentName} sent a message: "${data.message.trim()}"`,
        type: 'notice',
        read: false,
        createdAt: now,
      });
    } catch {
      // Non-critical
    }

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, HOUSEKEEPING_COLLECTION);
  }
}

// Real-time listener for housekeeping messages (newest first)
export function subscribeToHousekeepingMessages(
  callback: (messages: HousekeepingMessage[]) => void
): () => void {
  const q = query(
    collection(db, HOUSEKEEPING_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list: HousekeepingMessage[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        list.push({
          id: d.id,
          studentId: data.studentId || '',
          studentName: data.studentName || 'Resident',
          studentRoom: data.studentRoom || 'Unknown',
          studentPhone: data.studentPhone,
          message: data.message || '',
          status: (data.status as HousekeepingStatus) || 'Sent',
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
          seenAt: data.seenAt,
          doneAt: data.doneAt,
          handledBy: data.handledBy,
        });
      });
      callback(list);
    },
    (error) => {
      console.warn('Housekeeping messages subscription notice:', error);
      callback([]);
    }
  );

  return unsubscribe;
}

// Real-time listener for student's own housekeeping messages
export function subscribeToStudentHousekeeping(
  studentId: string,
  callback: (messages: HousekeepingMessage[]) => void
): () => void {
  const q = query(
    collection(db, HOUSEKEEPING_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list: HousekeepingMessage[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        if (data.studentId === studentId) {
          list.push({
            id: d.id,
            studentId: data.studentId || '',
            studentName: data.studentName || 'Resident',
            studentRoom: data.studentRoom || 'Unknown',
            studentPhone: data.studentPhone,
            message: data.message || '',
            status: (data.status as HousekeepingStatus) || 'Sent',
            createdAt: data.createdAt || new Date().toISOString(),
            updatedAt: data.updatedAt || new Date().toISOString(),
            seenAt: data.seenAt,
            doneAt: data.doneAt,
            handledBy: data.handledBy,
          });
        }
      });
      callback(list);
    },
    (error) => {
      console.warn('Student housekeeping messages subscription notice:', error);
      callback([]);
    }
  );

  return unsubscribe;
}

// Mark housekeeping message as Seen or Done (Staff / Admin)
export async function updateHousekeepingStatus(
  messageId: string,
  newStatus: HousekeepingStatus,
  staffName: string
): Promise<void> {
  const now = new Date().toISOString();
  const path = `${HOUSEKEEPING_COLLECTION}/${messageId}`;
  try {
    const payload: Record<string, any> = {
      status: newStatus,
      updatedAt: now,
      handledBy: staffName,
    };

    if (newStatus === 'Seen') {
      payload.seenAt = now;
    } else if (newStatus === 'Done') {
      payload.doneAt = now;
    }

    await updateDoc(doc(db, HOUSEKEEPING_COLLECTION, messageId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Delete message
export async function deleteHousekeepingMessage(messageId: string): Promise<void> {
  const path = `${HOUSEKEEPING_COLLECTION}/${messageId}`;
  try {
    await deleteDoc(doc(db, HOUSEKEEPING_COLLECTION, messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
