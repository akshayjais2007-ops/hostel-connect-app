export type UserRole = 'student' | 'staff' | 'admin';

export type ComplaintCategory = 'Electrical' | 'Plumbing' | 'Furniture' | 'Cleaning' | 'Other';

export type ComplaintStatus = 'Reported' | 'Assigned' | 'In Progress' | 'Resolved';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  roomNumber?: string;
  department?: string;
  phone?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Complaint {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  roomNumber: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  photoUrl?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  staffNotes?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  complaintId?: string;
  type?: 'assignment' | 'status_change' | 'new_complaint' | 'sos' | 'notice';
  read: boolean;
  createdAt: string;
}

export type NoticeCategory = 'Mess' | 'Maintenance' | 'Events' | 'Exams' | 'General';

export type NoticePriority = 'Normal' | 'Urgent';

export interface HostelNotice {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  priority: NoticePriority;
  isPinned: boolean;
  authorName: string;
  authorId?: string;
  createdAt: string;
  updatedAt?: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner';

export type EmojiRating = 'loved' | 'okay' | 'disliked';

export interface DayMenu {
  id: string; // e.g. 'monday'
  day: string; // e.g. 'Monday'
  dayIndex: number; // 0 for Monday, 6 for Sunday
  breakfast: string;
  lunch: string;
  dinner: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MessFeedback {
  id: string;
  studentId: string;
  studentName: string;
  day: string;
  mealType: MealType;
  menuItemPreview: string;
  rating: EmojiRating; // 'loved' | 'okay' | 'disliked'
  score: number; // 3, 2, 1
  comment?: string;
  createdAt: string;
}

export interface PollOption {
  text: string;
  votes?: number;
}

export interface MessPoll {
  id: string;
  title: string;
  description: string;
  options: string[];
  voters: Record<string, number>; // uid -> option index (0, 1, 2)
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export type SOSAlertStatus = 'Active' | 'Acknowledged' | 'Resolved';

export interface SOSLocation {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  address?: string;
  source?: 'gps' | 'permission_denied' | 'unavailable' | 'manual';
  timestamp?: string;
}

export interface SOSAlert {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail?: string;
  studentPhone?: string;
  roomNumber: string;
  status: SOSAlertStatus;
  emergencyType?: string;
  location?: SOSLocation;
  notes?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type LostFoundType = 'Lost' | 'Found';
export type LostFoundStatus = 'Active' | 'Resolved';

export type LostFoundCategory =
  | 'Electronics'
  | 'Clothing & Footwear'
  | 'Documents & IDs'
  | 'Keys & Wallets'
  | 'Books & Stationery'
  | 'Other';

export interface LostFoundItem {
  id: string;
  type: LostFoundType;
  title: string;
  description: string;
  category: LostFoundCategory;
  photoUrl?: string;
  date: string;
  location: string;
  status: LostFoundStatus;
  userId: string;
  userName: string;
  userRole?: UserRole;
  userRoom?: string;
  userPhone?: string;
  userEmail?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type MachineServiceStatus = 'in_service' | 'out_of_service';

export interface LaundryMachine {
  id: string; // e.g. 'washer-1'
  name: string; // e.g. 'Washer 1 (Heavy Duty)'
  status: MachineServiceStatus;
  notes?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface LaundryTimeSlot {
  id: string;
  label: string;
  timeRange: string;
  startHour: number;
  endHour: number;
}

export interface LaundryBooking {
  id: string;
  date: string; // YYYY-MM-DD
  slotId: string;
  slotLabel: string;
  slotTimeRange: string;
  machineId: string;
  machineName: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  studentPhone?: string;
  status: 'active' | 'cancelled' | 'completed';
  createdAt: string;
}

export type HousekeepingStatus = 'Sent' | 'Seen' | 'Done';

export interface HousekeepingMessage {
  id: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  studentPhone?: string;
  message: string;
  status: HousekeepingStatus;
  createdAt: string;
  updatedAt: string;
  seenAt?: string;
  doneAt?: string;
  handledBy?: string;
}
