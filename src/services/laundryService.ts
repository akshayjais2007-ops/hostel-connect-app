import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  LaundryBooking,
  LaundryMachine,
  LaundryTimeSlot,
  MachineServiceStatus,
} from '../types';

const LAUNDRY_BOOKINGS_COLLECTION = 'laundryBookings';
const LAUNDRY_MACHINES_COLLECTION = 'laundryMachines';
const NOTIFICATIONS_COLLECTION = 'notifications';

export const LAUNDRY_TIME_SLOTS: LaundryTimeSlot[] = [
  {
    id: 'morning',
    label: 'Morning Slot',
    timeRange: '07:00 AM - 11:00 AM',
    startHour: 7,
    endHour: 11,
  },
  {
    id: 'afternoon',
    label: 'Afternoon Slot',
    timeRange: '12:00 PM - 04:00 PM',
    startHour: 12,
    endHour: 16,
  },
  {
    id: 'evening',
    label: 'Evening Slot',
    timeRange: '05:00 PM - 09:00 PM',
    startHour: 17,
    endHour: 21,
  },
];

export const DEFAULT_MACHINES: LaundryMachine[] = [
  { id: 'washer-1', name: 'Washer 1 (Heavy Duty)', status: 'in_service' },
  { id: 'washer-2', name: 'Washer 2 (Express Wash)', status: 'in_service' },
  { id: 'washer-3', name: 'Washer 3 (Delicate / Wool)', status: 'in_service' },
  { id: 'washer-4', name: 'Washer 4 (Eco Saver)', status: 'in_service' },
];

// Helper to check if a booking's slot has already passed
export function isBookingPast(booking: LaundryBooking): boolean {
  if (booking.status === 'cancelled') return false;

  const now = new Date();
  const todayStr = getLocalDateString(now);

  if (booking.date < todayStr) {
    return true;
  }

  if (booking.date === todayStr) {
    const slot = LAUNDRY_TIME_SLOTS.find((s) => s.id === booking.slotId);
    if (slot) {
      const currentHour = now.getHours() + now.getMinutes() / 60;
      return currentHour >= slot.endHour;
    }
  }

  return false;
}

// Format local date YYYY-MM-DD
export function getLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generate the next 3 days: Today, Tomorrow, Day After Tomorrow
export function getUpcomingDays(): { dateStr: string; label: string; subLabel: string }[] {
  const days = [];
  const now = new Date();

  for (let i = 0; i < 3; i++) {
    const target = new Date(now);
    target.setDate(now.getDate() + i);
    const dateStr = getLocalDateString(target);

    let label = 'Today';
    if (i === 1) label = 'Tomorrow';
    else if (i === 2) {
      label = target.toLocaleDateString([], { weekday: 'short' });
    }

    const subLabel = target.toLocaleDateString([], { month: 'short', day: 'numeric' });
    days.push({ dateStr, label, subLabel });
  }

  return days;
}

export const getUpcoming3Days = getUpcomingDays;

// Real-time listener for laundry machines status
export function subscribeToLaundryMachines(
  callback: (machines: LaundryMachine[]) => void
): () => void {
  const unsubscribe = onSnapshot(
    collection(db, LAUNDRY_MACHINES_COLLECTION),
    (snapshot) => {
      if (snapshot.empty) {
        callback(DEFAULT_MACHINES);
        return;
      }

      const map: Record<string, LaundryMachine> = {};
      DEFAULT_MACHINES.forEach((m) => {
        map[m.id] = { ...m };
      });

      snapshot.forEach((d) => {
        const data = d.data();
        map[d.id] = {
          id: d.id,
          name: data.name || map[d.id]?.name || d.id,
          status: (data.status as MachineServiceStatus) || 'in_service',
          notes: data.notes || '',
          updatedBy: data.updatedBy,
          updatedAt: data.updatedAt,
        };
      });

      callback(Object.values(map));
    },
    (error) => {
      console.warn('Laundry machines subscription notice:', error);
      callback(DEFAULT_MACHINES);
    }
  );

  return unsubscribe;
}

// Toggle a machine's service status (Staff / Admin)
export async function setMachineServiceStatus(
  machineId: string,
  newStatus: MachineServiceStatus,
  staffName: string,
  notes?: string
): Promise<void> {
  const now = new Date().toISOString();
  const machineRef = doc(db, LAUNDRY_MACHINES_COLLECTION, machineId);
  const defaultObj = DEFAULT_MACHINES.find((m) => m.id === machineId);

  try {
    await setDoc(
      machineRef,
      {
        name: defaultObj?.name || machineId,
        status: newStatus,
        notes: notes || (newStatus === 'out_of_service' ? 'Maintenance in progress' : 'Operational'),
        updatedBy: staffName,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${LAUNDRY_MACHINES_COLLECTION}/${machineId}`);
  }
}

// Update machine status helper for Staff view
export async function updateLaundryMachineStatus(
  machineId: string,
  newStatus: string,
  staffName: string = 'Staff / Warden Office',
  notes?: string
): Promise<void> {
  const normalizedStatus: MachineServiceStatus =
    newStatus === 'out_of_service' ? 'out_of_service' : 'in_service';
  return setMachineServiceStatus(machineId, normalizedStatus, staffName, notes);
}

// Subscribe to all laundry bookings
export function subscribeToLaundryBookings(
  callback: (bookings: LaundryBooking[]) => void
): () => void {
  const q = query(
    collection(db, LAUNDRY_BOOKINGS_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list: LaundryBooking[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        list.push({
          id: d.id,
          date: data.date,
          slotId: data.slotId,
          slotLabel: data.slotLabel,
          slotTimeRange: data.slotTimeRange,
          machineId: data.machineId,
          machineName: data.machineName,
          studentId: data.studentId,
          studentName: data.studentName,
          studentRoom: data.studentRoom,
          studentPhone: data.studentPhone,
          status: data.status || 'active',
          createdAt: data.createdAt,
        });
      });
      callback(list);
    },
    (error) => {
      console.warn('Laundry bookings subscription notice:', error);
      callback([]);
    }
  );

  return unsubscribe;
}

// Book a laundry machine slot
export async function bookLaundrySlot(data: {
  date: string;
  slotId: string;
  slotLabel: string;
  slotTimeRange: string;
  machineId: string;
  machineName: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  studentPhone?: string;
}): Promise<string> {
  const now = new Date().toISOString();

  // 1. Fetch current bookings to prevent double booking and enforce 1 active booking per student
  const q = query(collection(db, LAUNDRY_BOOKINGS_COLLECTION));
  const snap = await getDocs(q);

  let studentHasActiveBooking = false;
  let slotAlreadyTaken = false;

  snap.forEach((d) => {
    const b = d.data() as LaundryBooking;
    if (b.status === 'active' && !isBookingPast(b)) {
      if (b.studentId === data.studentId) {
        studentHasActiveBooking = true;
      }
      if (b.date === data.date && b.slotId === data.slotId && b.machineId === data.machineId) {
        slotAlreadyTaken = true;
      }
    }
  });

  if (studentHasActiveBooking) {
    throw new Error('You already have an active laundry booking. You can only book one slot at a time.');
  }

  if (slotAlreadyTaken) {
    throw new Error('This slot and machine was just booked by another student. Please select another slot.');
  }

  try {
    const docRef = await addDoc(collection(db, LAUNDRY_BOOKINGS_COLLECTION), {
      ...data,
      status: 'active',
      createdAt: now,
    });

    // Notify student confirmation
    try {
      await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
        userId: data.studentId,
        title: '🧺 Laundry Slot Confirmed',
        message: `Your booking for ${data.machineName} on ${data.date} (${data.slotTimeRange}) is confirmed.`,
        type: 'notice',
        read: false,
        createdAt: now,
      });
    } catch {
      // Non-critical notification error
    }

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, LAUNDRY_BOOKINGS_COLLECTION);
  }
}

// Cancel booking (Student)
export async function cancelLaundryBooking(bookingId: string): Promise<void> {
  const path = `${LAUNDRY_BOOKINGS_COLLECTION}/${bookingId}`;
  try {
    await updateDoc(doc(db, LAUNDRY_BOOKINGS_COLLECTION, bookingId), {
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
