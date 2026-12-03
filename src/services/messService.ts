import {
  collection,
  doc,
  setDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DayMenu, MessFeedback, MessPoll, MealType, EmojiRating } from '../types';

const MENU_COLLECTION = 'messMenu';
const FEEDBACK_COLLECTION = 'messFeedback';
const POLLS_COLLECTION = 'messPolls';

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const DEFAULT_WEEKLY_MENU: Omit<DayMenu, 'updatedAt' | 'updatedBy'>[] = [
  {
    id: 'monday',
    day: 'Monday',
    dayIndex: 0,
    breakfast: 'Aloo Paratha with Mint Curd, Butter, Tea / Coffee',
    lunch: 'Rajma Masala, Steamed Basmati Rice, Boondi Raita, Chapati, Salad',
    dinner: 'Paneer Butter Masala, Dal Tadka, Jeera Rice, Phulka, Gulab Jamun',
  },
  {
    id: 'tuesday',
    day: 'Tuesday',
    dayIndex: 1,
    breakfast: 'Idli, Medu Vada, Coconut Chutney, Hot Sambar, Fresh Juice',
    lunch: 'Kadhi Pakoda, Khichdi, Bhindi Do Pyaza, Roti, Roasted Papad',
    dinner: 'Egg Curry / Malai Kofta, Dal Makhani, Peas Pulao, Tawa Roti, Ice Cream',
  },
  {
    id: 'wednesday',
    day: 'Wednesday',
    dayIndex: 2,
    breakfast: 'Poha with Roasted Peanuts, Sev, Boiled Eggs / Banana, Masala Chai',
    lunch: 'Chole Bhature, Sweet Lassi, Pickled Onions, Green Chutney',
    dinner: 'Mix Veg Korma, Yellow Moong Dal, Steamed Rice, Chapati, Kheer',
  },
  {
    id: 'thursday',
    day: 'Thursday',
    dayIndex: 3,
    breakfast: 'Masala Dosa, Upma, Tomato Chutney, Filter Coffee',
    lunch: 'Kashmiri Dum Aloo, Dal Fry, Jeera Rice, Phulka, Cucumber Raita',
    dinner: 'Mushroom Masala / Shahi Paneer, Chana Dal, Tawa Roti, Fruit Custard',
  },
  {
    id: 'friday',
    day: 'Friday',
    dayIndex: 4,
    breakfast: 'Pav Bhaji, Toasted Pav, Chopped Onions, Lemon, Tea',
    lunch: 'South Indian Veg Thali: Sambar, Rasam, Cabbage Poriyal, Rice, Appalam',
    dinner: 'Veg / Chicken Dum Biryani, Mirchi Ka Salan, Onion Raita, Rasgulla',
  },
  {
    id: 'saturday',
    day: 'Saturday',
    dayIndex: 5,
    breakfast: 'Puri Sabji (Aloo Bhaji), Suji Halwa, Masala Tea',
    lunch: 'Dal Palak, Baingan Bharta, Steamed Rice, Chapati, Kachumber Salad',
    dinner: 'Chinese Night: Veg Hakka Noodles, Manchurian Gravy, Fried Rice',
  },
  {
    id: 'sunday',
    day: 'Sunday',
    dayIndex: 6,
    breakfast: 'Continental: Pancakes with Maple Syrup, Toast, Omelette / Hash Browns, Coffee',
    lunch: 'Hostel Special Feast: Butter Chicken / Shahi Paneer, Pulao, Naan, Gulab Jamun',
    dinner: 'Comfort Dinner: Moong Dal Khichdi, Aloo Gobi Dry, Curd, Roasted Papad',
  },
];

// Subscribe to weekly menu
export function subscribeToWeeklyMenu(callback: (menu: DayMenu[]) => void): () => void {
  const q = collection(db, MENU_COLLECTION);

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        // Seed default menu on first load
        await seedDefaultMenu();
        return;
      }
      const items: DayMenu[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as DayMenu);
      });
      items.sort((a, b) => a.dayIndex - b.dayIndex);
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, MENU_COLLECTION);
    }
  );

  return unsubscribe;
}

// Seed default menu if collection is empty
export async function seedDefaultMenu(): Promise<void> {
  const now = new Date().toISOString();
  try {
    for (const item of DEFAULT_WEEKLY_MENU) {
      await setDoc(doc(db, MENU_COLLECTION, item.id), {
        ...item,
        updatedAt: now,
        updatedBy: 'System / Warden Office',
      });
    }
  } catch (error) {
    console.error('Error seeding mess menu:', error);
  }
}

// Reset entire menu back to default template
export async function resetMenuToDefault(): Promise<void> {
  await seedDefaultMenu();
}

// Update specific day's menu (Staff / Admin)
export async function updateDayMenu(
  dayIdOrIndex: string | number,
  dataOrDayName: { breakfast: string; lunch: string; dinner: string; updatedBy?: string } | string,
  breakfast?: string,
  lunch?: string,
  dinner?: string,
  updatedBy?: string
): Promise<void> {
  let docId = '';
  let payload: { breakfast: string; lunch: string; dinner: string; updatedBy: string };
  const now = new Date().toISOString();

  if (typeof dataOrDayName === 'object' && dataOrDayName !== null) {
    docId = String(dayIdOrIndex).toLowerCase();
    payload = {
      breakfast: dataOrDayName.breakfast,
      lunch: dataOrDayName.lunch,
      dinner: dataOrDayName.dinner,
      updatedBy: dataOrDayName.updatedBy || 'Staff / Warden Office',
    };
  } else {
    const dayName = typeof dataOrDayName === 'string' ? dataOrDayName : DAYS_OF_WEEK[Number(dayIdOrIndex)] || 'Monday';
    docId = dayName.toLowerCase();
    payload = {
      breakfast: breakfast || '',
      lunch: lunch || '',
      dinner: dinner || '',
      updatedBy: updatedBy || 'Staff / Warden Office',
    };
  }

  const path = `${MENU_COLLECTION}/${docId}`;
  try {
    await updateDoc(doc(db, MENU_COLLECTION, docId), {
      ...payload,
      updatedAt: now,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Submit or update meal emoji feedback
export async function submitMealFeedback(
  studentId: string,
  studentName: string,
  day: string,
  mealType: MealType,
  menuItemPreview: string,
  rating: EmojiRating,
  comment?: string
): Promise<void> {
  // Deterministic feedback ID per student-day-meal so they can update their rating
  const feedbackId = `${studentId}_${day.toLowerCase()}_${mealType}`;
  const path = `${FEEDBACK_COLLECTION}/${feedbackId}`;
  const now = new Date().toISOString();

  const scoreMap: Record<EmojiRating, number> = {
    loved: 3,
    okay: 2,
    disliked: 1,
  };

  const payload: MessFeedback = {
    id: feedbackId,
    studentId,
    studentName,
    day,
    mealType,
    menuItemPreview,
    rating,
    score: scoreMap[rating],
    comment: comment?.trim() || '',
    createdAt: now,
  };

  try {
    await setDoc(doc(db, FEEDBACK_COLLECTION, feedbackId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Subscribe to student's feedback
export function subscribeToStudentFeedback(
  studentId: string,
  callback: (feedbacks: MessFeedback[]) => void
): () => void {
  const q = query(
    collection(db, FEEDBACK_COLLECTION),
    where('studentId', '==', studentId)
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: MessFeedback[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as MessFeedback);
      });
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FEEDBACK_COLLECTION);
    }
  );

  return unsubscribe;
}

// Subscribe to all feedback for staff and warden summaries
export function subscribeToAllFeedback(
  callback: (feedbacks: MessFeedback[]) => void
): () => void {
  const q = collection(db, FEEDBACK_COLLECTION);

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const items: MessFeedback[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as MessFeedback);
      });
      // Sort newest first
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, FEEDBACK_COLLECTION);
    }
  );

  return unsubscribe;
}

// Subscribe to active mess polls
export function subscribeToMessPolls(
  callback: (polls: MessPoll[]) => void
): () => void {
  const q = collection(db, POLLS_COLLECTION);

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty) {
        // Seed an initial demo poll if empty
        await seedDefaultPoll();
        return;
      }
      const items: MessPoll[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as MessPoll);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, POLLS_COLLECTION);
    }
  );

  return unsubscribe;
}

export async function seedDefaultPoll(): Promise<void> {
  const now = new Date().toISOString();
  try {
    const defaultPoll: MessPoll = {
      id: 'poll_weekend_breakfast',
      title: 'Vote on Sunday Breakfast Special for Next Month',
      description: 'The mess committee is reviewing weekend morning dishes based on resident requests. Pick your favorite!',
      options: [
        'Belgian Waffles & Fresh Fruit',
        'Stuffed Amritsari Kulcha with Chole',
        'South Indian Podi Dosa & Vada',
      ],
      voters: {},
      active: true,
      createdBy: 'Hostel Mess Committee / Warden',
      createdAt: now,
    };
    await setDoc(doc(db, POLLS_COLLECTION, defaultPoll.id), defaultPoll);
  } catch (error) {
    console.error('Error seeding default poll:', error);
  }
}

// Vote on a poll
export async function voteOnPoll(
  pollId: string,
  userId: string,
  optionIndex: number
): Promise<void> {
  const path = `${POLLS_COLLECTION}/${pollId}`;
  try {
    const docRef = doc(db, POLLS_COLLECTION, pollId);
    await updateDoc(docRef, {
      [`voters.${userId}`]: optionIndex,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Create a new menu-change poll (Warden / Admin)
export async function createMessPoll(
  title: string,
  description: string,
  options: string[],
  createdBy: string
): Promise<void> {
  const now = new Date().toISOString();
  const pollId = `poll_${Date.now()}`;
  const payload: MessPoll = {
    id: pollId,
    title: title.trim(),
    description: description.trim(),
    options: options.map((o) => o.trim()).filter(Boolean),
    voters: {},
    active: true,
    createdBy,
    createdAt: now,
  };

  try {
    await setDoc(doc(db, POLLS_COLLECTION, pollId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, POLLS_COLLECTION);
  }
}
