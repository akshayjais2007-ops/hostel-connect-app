import {
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  query,
  limit,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  DEFAULT_WEEKLY_MENU,
} from './messService';
import { DEFAULT_MACHINES, getLocalDateString } from './laundryService';
import {
  Complaint,
  HostelNotice,
  LostFoundItem,
  HousekeepingMessage,
  LaundryBooking,
  UserProfile,
} from '../types';

let isSeedingInProgress = false;

export async function ensureInitialSampleData(userProfile?: UserProfile | null): Promise<void> {
  if (isSeedingInProgress) return;
  isSeedingInProgress = true;

  try {
    const now = new Date();
    const todayStr = getLocalDateString(now);

    // 1. Seed Notices if empty
    const noticesSnap = await getDocs(query(collection(db, 'notices'), limit(1)));
    if (noticesSnap.empty) {
      const sampleNotices: Omit<HostelNotice, 'id'>[] = [
        {
          title: 'Scheduled Water Tank Cleaning & Supply Interruption',
          content:
            'Routine bi-monthly disinfection of the overhead water reservoirs will occur this Saturday between 10:00 AM and 02:00 PM. Please store sufficient drinking water beforehand. Full pressure will be restored by 2:30 PM.',
          category: 'Maintenance',
          priority: 'Urgent',
          isPinned: true,
          authorName: 'Warden Office',
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        },
        {
          title: 'Special Sunday Feast & Ice Cream Counter',
          content:
            'The Mess Committee has finalized the special menu for Sunday dinner: Paneer Butter Masala / Chicken Dum Biryani, Garlic Naan, Jeera Rice, and Rajbhog Ice Cream at the counter.',
          category: 'Mess',
          priority: 'Normal',
          isPinned: false,
          authorName: 'Mess Committee',
          createdAt: new Date(Date.now() - 14 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 14 * 3600000).toISOString(),
        },
        {
          title: 'Inter-Block Badminton Tournament Registrations',
          content:
            'The annual hostel sports meet kicks off with Badminton Singles and Doubles this weekend. Registration forms are open at the ground floor recreation desk until Thursday 8:00 PM.',
          category: 'Events',
          priority: 'Normal',
          isPinned: false,
          authorName: 'Sports Council',
          createdAt: new Date(Date.now() - 28 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 28 * 3600000).toISOString(),
        },
      ];

      for (const notice of sampleNotices) {
        await addDoc(collection(db, 'notices'), notice);
      }
    }

    // 2. Seed Default Weekly Menu if empty
    const menuSnap = await getDocs(query(collection(db, 'messMenu'), limit(1)));
    if (menuSnap.empty) {
      for (const item of DEFAULT_WEEKLY_MENU) {
        await setDoc(doc(db, 'messMenu', item.id), {
          ...item,
          updatedAt: new Date().toISOString(),
          updatedBy: 'Warden Office',
        });
      }
    }

    // 3. Seed Mess Feedback for trends/ratings if empty
    const feedbackSnap = await getDocs(query(collection(db, 'messFeedback'), limit(1)));
    if (feedbackSnap.empty) {
      const sampleFeedbacks = [
        {
          id: 'fb-1',
          studentId: 'student-demo-1',
          studentName: 'Aman Verma',
          day: 'Wednesday',
          mealType: 'lunch' as const,
          menuItemPreview: 'Chole Bhature & Sweet Lassi',
          rating: 'loved' as const,
          score: 3,
          comment: 'Bhature were crisp and lassi was refreshing!',
          createdAt: new Date(Date.now() - 18 * 3600000).toISOString(),
        },
        {
          id: 'fb-2',
          studentId: 'student-demo-2',
          studentName: 'Priya Patel',
          day: 'Wednesday',
          mealType: 'dinner' as const,
          menuItemPreview: 'Mix Veg Korma & Yellow Moong Dal',
          rating: 'loved' as const,
          score: 3,
          comment: 'Great dinner, especially the kheer.',
          createdAt: new Date(Date.now() - 10 * 3600000).toISOString(),
        },
        {
          id: 'fb-3',
          studentId: 'student-demo-3',
          studentName: 'Rohan Sharma',
          day: 'Thursday',
          mealType: 'breakfast' as const,
          menuItemPreview: 'Masala Dosa with Tomato Chutney',
          rating: 'loved' as const,
          score: 3,
          comment: 'Crispy dosas and good coffee today.',
          createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
        },
        {
          id: 'fb-4',
          studentId: 'student-demo-4',
          studentName: 'Kunal Joshi',
          day: 'Thursday',
          mealType: 'lunch' as const,
          menuItemPreview: 'Kashmiri Dum Aloo & Dal Fry',
          rating: 'okay' as const,
          score: 2,
          comment: 'Dum aloo was decent, could use a bit more gravy.',
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        },
      ];

      for (const fb of sampleFeedbacks) {
        await setDoc(doc(db, 'messFeedback', fb.id), fb);
      }
    }

    // 4. Seed Laundry Machines if empty
    const machinesSnap = await getDocs(query(collection(db, 'laundryMachines'), limit(1)));
    if (machinesSnap.empty) {
      for (const m of DEFAULT_MACHINES) {
        await setDoc(doc(db, 'laundryMachines', m.id), m);
      }
    }

    // 5. Seed Lost & Found items if empty
    const lostSnap = await getDocs(query(collection(db, 'lostAndFound'), limit(1)));
    if (lostSnap.empty) {
      const sampleLostItems: Omit<LostFoundItem, 'id'>[] = [
        {
          type: 'Lost',
          category: 'Electronics',
          title: 'Blue Sony WH-1000XM4 Headphones',
          description:
            'Left them in the black zippered hard case on Table 4 in the 2nd floor common reading room yesterday around 8 PM.',
          location: 'Reading Room (2nd Floor)',
          date: todayStr,
          userName: userProfile?.displayName || 'Rohan Sharma',
          userRoom: userProfile?.roomNumber || '304B',
          userId: userProfile?.uid || 'student-demo-rohan',
          userPhone: userProfile?.phone || '+91 98765 43210',
          status: 'Active',
          createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 6 * 3600000).toISOString(),
        },
        {
          type: 'Found',
          category: 'Other',
          title: 'Silver Casio Scientific Calculator (fx-991EX)',
          description:
            'Found on the dining counter near the water dispenser during lunch hours. Kept safely at the reception desk.',
          location: 'Mess Hall Counter B',
          date: todayStr,
          userName: 'Hostel Security Desk',
          userRoom: 'Reception',
          userId: 'admin-hostel-desk',
          userPhone: '+91 11 2345 6789',
          status: 'Active',
          createdAt: new Date(Date.now() - 16 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 16 * 3600000).toISOString(),
        },
      ];

      for (const item of sampleLostItems) {
        await addDoc(collection(db, 'lostAndFound'), item);
      }
    }

    // 6. Seed Complaints / Maintenance requests if empty
    const complaintsSnap = await getDocs(query(collection(db, 'complaints'), limit(1)));
    if (complaintsSnap.empty) {
      const sampleComplaints: Omit<Complaint, 'id'>[] = [
        {
          title: 'Bathroom tap leaking continuously',
          description:
            'The washbasin tap in room 304B will not shut off completely and is dripping with high pressure, causing noise and water wastage.',
          category: 'Plumbing',
          priority: 'High',
          status: 'In Progress',
          roomNumber: userProfile?.roomNumber || '304B',
          studentId: userProfile?.uid || 'student-demo-rohan',
          studentName: userProfile?.displayName || 'Rohan Sharma',
          studentEmail: 'rohan.sharma@hostel.edu',
          assignedStaffId: 'staff-rajesh-kumar',
          assignedStaffName: 'Rajesh Kumar (Plumber)',
          staffNotes: 'Inspected washer. Replacing internal ceramic valve gasket at 3:00 PM.',
          createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 3600000).toISOString(),
        },
        {
          title: 'Ceiling fan regulator stuck on high speed',
          description:
            'The rotary knob on the main switchboard has come loose and spins freely. Fan runs only on maximum speed.',
          category: 'Electrical',
          priority: 'Medium',
          status: 'Reported',
          roomNumber: '218A',
          studentId: 'student-priya',
          studentName: 'Priya Patel',
          studentEmail: 'priya.patel@hostel.edu',
          createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 8 * 3600000).toISOString(),
        },
        {
          title: 'Study table drawer slider jammed',
          description:
            'The lower right desk drawer is stuck on its wooden track and cannot be closed without forceful push.',
          category: 'Furniture',
          priority: 'Low',
          status: 'Resolved',
          roomNumber: '112',
          studentId: 'student-aman',
          studentName: 'Aman Verma',
          studentEmail: 'aman.verma@hostel.edu',
          assignedStaffId: 'staff-suresh-carpenter',
          assignedStaffName: 'Suresh Mistri (Carpenter)',
          staffNotes: 'Replaced warped runner screws. Drawer sliding freely.',
          resolvedAt: new Date(Date.now() - 20 * 3600000).toISOString(),
          createdAt: new Date(Date.now() - 30 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 20 * 3600000).toISOString(),
        },
      ];

      for (const comp of sampleComplaints) {
        await addDoc(collection(db, 'complaints'), comp);
      }
    }

    // 7. Seed Housekeeping messages if empty
    const hkSnap = await getDocs(query(collection(db, 'housekeepingMessages'), limit(1)));
    if (hkSnap.empty) {
      const sampleMessages: Omit<HousekeepingMessage, 'id'>[] = [
        {
          studentId: userProfile?.uid || 'student-demo-rohan',
          studentName: userProfile?.displayName || 'Rohan Sharma',
          studentRoom: userProfile?.roomNumber || '304B',
          studentPhone: '+91 98765 43210',
          message:
            'Please empty the corridor bin and sweep the balcony if possible today. Thank you!',
          status: 'Sent',
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        },
        {
          studentId: 'student-ananya',
          studentName: 'Ananya Roy',
          studentRoom: '412',
          studentPhone: '+91 98765 54321',
          message: 'Water cooler spill near room 412 hallway needs a quick mop. Slippery area.',
          status: 'Seen',
          seenAt: new Date(Date.now() - 1 * 3600000).toISOString(),
          handledBy: 'Ramesh (Housekeeping)',
          createdAt: new Date(Date.now() - 3 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 3600000).toISOString(),
        },
      ];

      for (const msg of sampleMessages) {
        await addDoc(collection(db, 'housekeepingMessages'), msg);
      }
    }

    // 8. Seed Laundry bookings if empty
    const bookingsSnap = await getDocs(query(collection(db, 'laundryBookings'), limit(1)));
    if (bookingsSnap.empty) {
      const sampleBookings: Omit<LaundryBooking, 'id'>[] = [
        {
          date: todayStr,
          slotId: 'afternoon',
          slotLabel: 'Afternoon Slot',
          slotTimeRange: '12:00 PM - 04:00 PM',
          machineId: 'washer-1',
          machineName: 'Washer 1 (Heavy Duty)',
          studentId: userProfile?.uid || 'student-demo-rohan',
          studentName: userProfile?.displayName || 'Rohan Sharma',
          studentRoom: userProfile?.roomNumber || '304B',
          status: 'active',
          createdAt: new Date(Date.now() - 5 * 3600000).toISOString(),
        },
        {
          date: todayStr,
          slotId: 'morning',
          slotLabel: 'Morning Slot',
          slotTimeRange: '07:00 AM - 11:00 AM',
          machineId: 'washer-2',
          machineName: 'Washer 2 (Express Wash)',
          studentId: 'student-vikram',
          studentName: 'Vikram Singh',
          studentRoom: '205',
          status: 'active',
          createdAt: new Date(Date.now() - 7 * 3600000).toISOString(),
        },
      ];

      for (const b of sampleBookings) {
        await addDoc(collection(db, 'laundryBookings'), b);
      }
    }

    // 9. Personalize for current student if they have zero active items
    if (userProfile?.role === 'student' && userProfile.uid) {
      const myComplaints = await getDocs(
        query(
          collection(db, 'complaints'),
          where('studentId', '==', userProfile.uid),
          limit(1)
        )
      );

      if (myComplaints.empty) {
        // Create an active in-progress complaint for this student so their Home overview is lively
        await addDoc(collection(db, 'complaints'), {
          title: 'Bathroom tap leaking continuously',
          description: `The washbasin tap in room ${userProfile.roomNumber || '304B'} will not shut off completely and is dripping with high pressure.`,
          category: 'Plumbing',
          priority: 'High',
          status: 'In Progress',
          roomNumber: userProfile.roomNumber || '304B',
          studentId: userProfile.uid,
          studentName: userProfile.displayName || 'Resident',
          studentEmail: userProfile.email || 'resident@hostel.edu',
          assignedStaffId: 'staff-rajesh-kumar',
          assignedStaffName: 'Rajesh Kumar (Plumber)',
          staffNotes: 'Replacing washer gasket today at 3:00 PM.',
          createdAt: new Date(Date.now() - 3 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 1 * 3600000).toISOString(),
        });
      }

      // Ensure laundry booking for student
      const myBookings = await getDocs(
        query(
          collection(db, 'laundryBookings'),
          where('studentId', '==', userProfile.uid),
          where('status', '==', 'active'),
          limit(1)
        )
      );

      if (myBookings.empty) {
        await addDoc(collection(db, 'laundryBookings'), {
          date: todayStr,
          slotId: 'afternoon',
          slotLabel: 'Afternoon Slot',
          slotTimeRange: '12:00 PM - 04:00 PM',
          machineId: 'washer-1',
          machineName: 'Washer 1 (Heavy Duty)',
          studentId: userProfile.uid,
          studentName: userProfile.displayName || 'Resident',
          studentRoom: userProfile.roomNumber || '304B',
          status: 'active',
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        });
      }

      // Ensure lost/found post for student
      const myLost = await getDocs(
        query(
          collection(db, 'lostAndFound'),
          where('userId', '==', userProfile.uid),
          limit(1)
        )
      );

      if (myLost.empty) {
        await addDoc(collection(db, 'lostAndFound'), {
          type: 'Lost',
          category: 'Electronics',
          title: 'Blue Sony WH-1000XM4 Headphones',
          description:
            'Left them on Table 4 in the 2nd floor common reading room yesterday around 8 PM.',
          location: 'Reading Room (2nd Floor)',
          date: todayStr,
          userName: userProfile.displayName || 'Resident',
          userRoom: userProfile.roomNumber || '304B',
          userId: userProfile.uid,
          userPhone: userProfile.phone || '+91 98765 43210',
          status: 'Active',
          createdAt: new Date(Date.now() - 5 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 5 * 3600000).toISOString(),
        });
      }

      // Ensure housekeeping message for student
      const myHK = await getDocs(
        query(
          collection(db, 'housekeepingMessages'),
          where('studentId', '==', userProfile.uid),
          limit(1)
        )
      );

      if (myHK.empty) {
        await addDoc(collection(db, 'housekeepingMessages'), {
          studentId: userProfile.uid,
          studentName: userProfile.displayName || 'Resident',
          studentRoom: userProfile.roomNumber || '304B',
          studentPhone: userProfile.phone || '+91 98765 43210',
          message:
            'Please empty the corridor dustbin and sweep the room balcony if possible today. Thank you!',
          status: 'Sent',
          createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 2 * 3600000).toISOString(),
        });
      }
    }
  } catch (error) {
    console.warn('Sample data seed notice:', error);
  } finally {
    isSeedingInProgress = false;
  }
}
