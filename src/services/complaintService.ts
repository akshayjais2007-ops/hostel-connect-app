import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  getDocs,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Complaint, AppNotification, HostelNotice, UserProfile, ComplaintStatus, SOSAlert, SOSAlertStatus, SOSLocation } from '../types';

const COMPLAINTS_COLLECTION = 'complaints';
const NOTIFICATIONS_COLLECTION = 'notifications';
const NOTICES_COLLECTION = 'notices';
const USERS_COLLECTION = 'users';
const SOS_ALERTS_COLLECTION = 'sosAlerts';

// Real-time listener for all complaints (Admin)
export function subscribeToAllComplaints(callback: (complaints: Complaint[]) => void): () => void {
  const q = query(collection(db, COMPLAINTS_COLLECTION), orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: Complaint[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Complaint);
      });
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, COMPLAINTS_COLLECTION);
    }
  );

  return unsubscribe;
}

// Real-time listener for student's own complaints
export function subscribeToStudentComplaints(
  studentId: string,
  callback: (complaints: Complaint[]) => void
): () => void {
  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('studentId', '==', studentId)
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: Complaint[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Complaint);
      });
      // Sort client side to prevent composite index requirement errors
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, COMPLAINTS_COLLECTION);
    }
  );

  return unsubscribe;
}

// Real-time listener for complaints assigned to staff member
export function subscribeToStaffComplaints(
  staffId: string,
  callback: (complaints: Complaint[]) => void
): () => void {
  const q = query(
    collection(db, COMPLAINTS_COLLECTION),
    where('assignedStaffId', '==', staffId)
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: Complaint[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as Complaint);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, COMPLAINTS_COLLECTION);
    }
  );

  return unsubscribe;
}

// Create a new complaint
export async function createComplaint(
  data: Omit<Complaint, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): Promise<string> {
  const now = new Date().toISOString();
  const payload = {
    ...data,
    status: 'Reported' as ComplaintStatus,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const docRef = await addDoc(collection(db, COMPLAINTS_COLLECTION), payload);

    // Send notification to Admin & staff queue
    await sendNotification({
      userId: 'admin_broadcast',
      title: `New ${data.category} Issue Reported`,
      message: `Room ${data.roomNumber}: ${data.title}`,
      complaintId: docRef.id,
      type: 'new_complaint',
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COMPLAINTS_COLLECTION);
  }
}

// Assign staff to complaint
export async function assignStaffToComplaint(
  complaintId: string,
  staffId: string,
  staffName: string,
  studentId: string,
  complaintTitle: string,
  roomNumber: string
): Promise<void> {
  const now = new Date().toISOString();
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;

  try {
    const docRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
    await updateDoc(docRef, {
      assignedStaffId: staffId,
      assignedStaffName: staffName,
      status: 'Assigned' as ComplaintStatus,
      updatedAt: now,
    });

    // Notify assigned staff
    await sendNotification({
      userId: staffId,
      title: 'New Task Assigned',
      message: `You've been assigned to Room ${roomNumber}: ${complaintTitle}`,
      complaintId,
      type: 'assignment',
    });

    // Notify student
    await sendNotification({
      userId: studentId,
      title: 'Staff Assigned to Your Issue',
      message: `${staffName} has been assigned to attend to your complaint in Room ${roomNumber}.`,
      complaintId,
      type: 'status_change',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Update status (by staff or admin)
export async function updateComplaintStatus(
  complaintId: string,
  newStatus: ComplaintStatus,
  studentId: string,
  complaintTitle: string,
  staffNotes?: string,
  staffName?: string
): Promise<void> {
  const now = new Date().toISOString();
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;

  try {
    const docRef = doc(db, COMPLAINTS_COLLECTION, complaintId);
    const updatePayload: Record<string, any> = {
      status: newStatus,
      updatedAt: now,
    };

    if (staffNotes !== undefined) {
      updatePayload.staffNotes = staffNotes;
    }
    if (newStatus === 'Resolved') {
      updatePayload.resolvedAt = now;
    }

    await updateDoc(docRef, updatePayload);

    // Notify student about status change
    let message = `Your complaint "${complaintTitle}" status is now ${newStatus}.`;
    if (newStatus === 'In Progress') {
      message = `${staffName || 'Maintenance staff'} has begun work on "${complaintTitle}".`;
    } else if (newStatus === 'Resolved') {
      message = `Great news! "${complaintTitle}" has been resolved. ${staffNotes ? `Note: "${staffNotes}"` : ''}`;
    }

    await sendNotification({
      userId: studentId,
      title: `Status: ${newStatus}`,
      message,
      complaintId,
      type: 'status_change',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Delete / Cancel complaint
export async function deleteComplaint(complaintId: string): Promise<void> {
  const path = `${COMPLAINTS_COLLECTION}/${complaintId}`;
  try {
    await deleteDoc(doc(db, COMPLAINTS_COLLECTION, complaintId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Real-time notifications listener for a specific user
export function subscribeToNotifications(
  userId: string,
  userRole: string,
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
        // User gets their own, or admin gets admin_broadcast, staff gets staff_broadcast
        if (
          item.userId === userId ||
          (userRole === 'admin' && item.userId === 'admin_broadcast') ||
          (userRole === 'staff' && item.userId === 'staff_broadcast') ||
          item.userId === 'all'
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

// Send in-app notification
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

// Mark notification as read
export async function markNotificationAsRead(id: string): Promise<void> {
  const path = `${NOTIFICATIONS_COLLECTION}/${id}`;
  try {
    await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Create SOS Alert in Firestore and send real-time notification
export async function createSOSAlert(alertData: {
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentPhone?: string;
  roomNumber: string;
  emergencyType?: string;
  location?: SOSLocation;
  notes?: string;
}): Promise<string> {
  const now = new Date().toISOString();
  try {
    const docRef = await addDoc(collection(db, SOS_ALERTS_COLLECTION), {
      studentId: alertData.studentId,
      studentName: alertData.studentName,
      studentEmail: alertData.studentEmail || '',
      studentPhone: alertData.studentPhone || '',
      roomNumber: alertData.roomNumber,
      status: 'Active' as SOSAlertStatus,
      emergencyType: alertData.emergencyType || 'General Emergency',
      location: alertData.location || { source: 'manual' },
      notes: alertData.notes || '',
      createdAt: now,
      updatedAt: now,
    });

    // Also push instant high-priority broadcast notification
    await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
      userId: 'admin_broadcast',
      title: `EMERGENCY ALERT: Room ${alertData.roomNumber}`,
      message: `${alertData.studentName} sent an emergency alert (${alertData.emergencyType || 'Emergency'}). Location: ${
        alertData.location?.latitude && alertData.location?.longitude
          ? `${alertData.location.latitude.toFixed(5)}, ${alertData.location.longitude.toFixed(5)}`
          : 'Room ' + alertData.roomNumber
      }. Immediate response required.`,
      type: 'sos',
      read: false,
      createdAt: now,
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, SOS_ALERTS_COLLECTION);
  }
}

// Real-time listener for incoming SOS alerts (Warden / Admin)
export function subscribeToSOSAlerts(callback: (alerts: SOSAlert[]) => void): () => void {
  const q = query(collection(db, SOS_ALERTS_COLLECTION), orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: SOSAlert[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        items.push({
          id: d.id,
          studentId: data.studentId || '',
          studentName: data.studentName || 'Resident',
          studentEmail: data.studentEmail,
          studentPhone: data.studentPhone,
          roomNumber: data.roomNumber || 'Unknown Room',
          status: (data.status as SOSAlertStatus) || 'Active',
          emergencyType: data.emergencyType || 'Emergency',
          location: data.location || {},
          notes: data.notes || '',
          acknowledgedBy: data.acknowledgedBy,
          acknowledgedAt: data.acknowledgedAt,
          resolvedBy: data.resolvedBy,
          resolvedAt: data.resolvedAt,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });
      callback(items);
    },
    (error) => {
      console.warn('SOS Alerts subscription notice:', error);
      callback([]);
    }
  );

  return unsubscribe;
}

// Update SOS Alert Status (Acknowledged -> Resolved)
export async function updateSOSAlertStatus(
  alertId: string,
  status: SOSAlertStatus,
  adminName: string
): Promise<void> {
  const now = new Date().toISOString();
  const path = `${SOS_ALERTS_COLLECTION}/${alertId}`;
  try {
    const payload: Record<string, any> = {
      status,
      updatedAt: now,
    };
    if (status === 'Acknowledged') {
      payload.acknowledgedBy = adminName;
      payload.acknowledgedAt = now;
    } else if (status === 'Resolved') {
      payload.resolvedBy = adminName;
      payload.resolvedAt = now;
    }
    await updateDoc(doc(db, SOS_ALERTS_COLLECTION, alertId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Send SOS emergency alert (backwards compatible helper)
export async function sendHostelSOS(
  studentName: string,
  roomNumber: string,
  alertType: string,
  details?: string,
  location?: SOSLocation,
  studentId?: string,
  studentPhone?: string
): Promise<string> {
  return await createSOSAlert({
    studentId: studentId || 'student-resident',
    studentName,
    studentPhone,
    roomNumber,
    emergencyType: alertType,
    location,
    notes: details,
  });
}

// Fetch registered staff users from Firestore
export async function fetchRegisteredStaff(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, USERS_COLLECTION), where('role', '==', 'staff'));
    const snap = await getDocs(q);
    const staffList: UserProfile[] = [];
    snap.forEach((d) => {
      staffList.push(d.data() as UserProfile);
    });
    return staffList;
  } catch (error) {
    console.warn('Could not fetch staff users:', error);
    return [];
  }
}

// Notice board subscriptions with pinned notices at top, newest first
export function subscribeToNotices(callback: (notices: HostelNotice[]) => void): () => void {
  const q = query(collection(db, NOTICES_COLLECTION), orderBy('createdAt', 'desc'));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: HostelNotice[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        items.push({
          id: d.id,
          title: data.title || '',
          content: data.content || '',
          category: data.category || 'General',
          priority: data.priority || 'Normal',
          isPinned: Boolean(data.isPinned),
          authorName: data.authorName || 'Hostel Administration',
          authorId: data.authorId,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt,
        } as HostelNotice);
      });

      // Sort: pinned notices strictly first, then newest first
      items.sort((a, b) => {
        if (a.isPinned !== b.isPinned) {
          return a.isPinned ? -1 : 1;
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, NOTICES_COLLECTION);
    }
  );

  return unsubscribe;
}

export async function createHostelNotice(
  notice: Omit<HostelNotice, 'id' | 'createdAt'>
): Promise<string> {
  const now = new Date().toISOString();
  try {
    const docRef = await addDoc(collection(db, NOTICES_COLLECTION), {
      ...notice,
      priority: notice.priority || 'Normal',
      isPinned: Boolean(notice.isPinned),
      createdAt: now,
      updatedAt: now,
    });

    // Notify all residents with urgent alert tag if applicable
    const isUrgent = notice.priority === 'Urgent';
    await sendNotification({
      userId: 'all',
      title: `${isUrgent ? '🚨 URGENT NOTICE' : 'Notice'} [${notice.category}]: ${notice.title}`,
      message: notice.content.substring(0, 120) + (notice.content.length > 120 ? '...' : ''),
      type: 'notice',
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, NOTICES_COLLECTION);
  }
}

export async function updateHostelNotice(
  noticeId: string,
  updates: Partial<Omit<HostelNotice, 'id' | 'createdAt'>>
): Promise<void> {
  const now = new Date().toISOString();
  const path = `${NOTICES_COLLECTION}/${noticeId}`;
  try {
    const docRef = doc(db, NOTICES_COLLECTION, noticeId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHostelNotice(noticeId: string): Promise<void> {
  const path = `${NOTICES_COLLECTION}/${noticeId}`;
  try {
    const docRef = doc(db, NOTICES_COLLECTION, noticeId);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleNoticePin(noticeId: string, currentPinStatus: boolean): Promise<void> {
  await updateHostelNotice(noticeId, { isPinned: !currentPinStatus });
}

// Local storage helpers for unread notice tracking per user
const READ_NOTICES_KEY_PREFIX = 'hostel_read_notices_';

export function getReadNoticeIds(userId?: string): string[] {
  try {
    const key = `${READ_NOTICES_KEY_PREFIX}${userId || 'guest'}`;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markNoticeAsReadInStorage(userId: string | undefined, noticeId: string): string[] {
  try {
    const key = `${READ_NOTICES_KEY_PREFIX}${userId || 'guest'}`;
    const current = getReadNoticeIds(userId);
    if (!current.includes(noticeId)) {
      current.push(noticeId);
      localStorage.setItem(key, JSON.stringify(current));
    }
    return current;
  } catch (err) {
    console.warn('Failed to mark notice as read in storage:', err);
    return getReadNoticeIds(userId);
  }
}

export function markAllNoticesAsReadInStorage(userId: string | undefined, noticeIds: string[]): string[] {
  try {
    const key = `${READ_NOTICES_KEY_PREFIX}${userId || 'guest'}`;
    const current = new Set(getReadNoticeIds(userId));
    noticeIds.forEach((id) => current.add(id));
    const result = Array.from(current);
    localStorage.setItem(key, JSON.stringify(result));
    return result;
  } catch (err) {
    console.warn('Failed to mark all notices as read in storage:', err);
    return noticeIds;
  }
}
