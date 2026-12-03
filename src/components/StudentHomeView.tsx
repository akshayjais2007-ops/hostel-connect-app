import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Wrench,
  WashingMachine,
  PackageSearch,
  Sparkles,
  Utensils,
  Megaphone,
  ArrowRight,
  Clock,
  Pin,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { subscribeToStudentComplaints } from '../services/complaintService';
import {
  subscribeToWeeklyMenu,
  submitMealFeedback,
  DAYS_OF_WEEK,
} from '../services/messService';
import { subscribeToNotices } from '../services/complaintService';
import { subscribeToStudentHousekeeping } from '../services/housekeepingService';
import { subscribeToLaundryBookings, LAUNDRY_TIME_SLOTS } from '../services/laundryService';
import { subscribeToLostFoundItems } from '../services/lostFoundService';
import {
  Complaint,
  DayMenu,
  HostelNotice,
  HousekeepingMessage,
  LaundryBooking,
  LostFoundItem,
  MealType,
  EmojiRating,
} from '../types';

interface Props {
  hostelName: string;
  onOpenReportModal: () => void;
}

interface CombinedOpenItem {
  id: string;
  module: 'maintenance' | 'laundry' | 'lostfound' | 'housekeeping';
  moduleLabel: string;
  moduleColor: string;
  title: string;
  subtitle: string;
  status: string;
  statusColor: string;
  timeInfo: string;
  targetTab: string;
}

export const StudentHomeView: React.FC<Props> = ({
  hostelName,
  onOpenReportModal,
}) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setActiveTab } = useNavigation();

  // Data states
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [weeklyMenu, setWeeklyMenu] = useState<DayMenu[]>([]);
  const [notices, setNotices] = useState<HostelNotice[]>([]);
  const [housekeeping, setHousekeeping] = useState<HousekeepingMessage[]>([]);
  const [bookings, setBookings] = useState<LaundryBooking[]>([]);
  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>([]);

  // Meal rating state
  const [ratedMeal, setRatedMeal] = useState<{
    mealType: MealType;
    rating: EmojiRating;
  } | null>(null);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Subscriptions
  useEffect(() => {
    if (!currentUser) return;

    const unsubComplaints = subscribeToStudentComplaints(currentUser.uid, setComplaints);
    const unsubMenu = subscribeToWeeklyMenu(setWeeklyMenu);
    const unsubNotices = subscribeToNotices(setNotices);
    const unsubHK = subscribeToStudentHousekeeping(currentUser.uid, setHousekeeping);
    const unsubBookings = subscribeToLaundryBookings(setBookings);
    const unsubLost = subscribeToLostFoundItems(setLostFoundItems);

    return () => {
      unsubComplaints();
      unsubMenu();
      unsubNotices();
      unsubHK();
      unsubBookings();
      unsubLost();
    };
  }, [currentUser]);

  // Greeting calculation
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 17
      ? 'Good afternoon'
      : 'Good evening';

  const residentName =
    userProfile?.displayName || currentUser?.displayName || 'Resident';
  const residentRoom = userProfile?.roomNumber || '304B';

  // Determine current/next meal
  const todayIndex = (new Date().getDay() + 6) % 7; // Monday = 0
  const dayName = DAYS_OF_WEEK[todayIndex] || 'Monday';

  let nextMealType: MealType = 'breakfast';
  let mealTimingLabel = '07:30 AM – 10:00 AM';
  let isTomorrow = false;

  if (currentHour < 10.5) {
    nextMealType = 'breakfast';
    mealTimingLabel = '07:30 AM – 10:00 AM';
  } else if (currentHour < 15.5) {
    nextMealType = 'lunch';
    mealTimingLabel = '12:30 PM – 02:30 PM';
  } else if (currentHour < 22) {
    nextMealType = 'dinner';
    mealTimingLabel = '07:30 PM – 10:00 PM';
  } else {
    nextMealType = 'breakfast';
    mealTimingLabel = 'Tomorrow 07:30 AM';
    isTomorrow = true;
  }

  const targetDayName = isTomorrow
    ? DAYS_OF_WEEK[(todayIndex + 1) % 7]
    : dayName;
  const currentDayMenu = weeklyMenu.find(
    (m) => m.day.toLowerCase() === targetDayName.toLowerCase()
  );

  const mealDish = currentDayMenu
    ? currentDayMenu[nextMealType] || 'Standard hostel meal served at mess counter'
    : 'Chef special prepared daily in main dining hall';

  // Handle one-tap rating
  const handleRateMeal = async (rating: EmojiRating) => {
    if (!currentUser || isSubmittingRating) return;
    setIsSubmittingRating(true);
    setRatedMeal({ mealType: nextMealType, rating });

    try {
      await submitMealFeedback(
        currentUser.uid,
        residentName,
        targetDayName,
        nextMealType,
        mealDish.substring(0, 50),
        rating
      );
    } catch (err) {
      console.warn('Rating submission note:', err);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  // Combine open items for this student across modules
  const openItems: CombinedOpenItem[] = [];

  // 1. Maintenance requests
  complaints
    .filter((c) => c.status !== 'Resolved')
    .forEach((c) => {
      openItems.push({
        id: `maint-${c.id}`,
        module: 'maintenance',
        moduleLabel: 'Maintenance',
        moduleColor:
          c.status === 'In Progress'
            ? 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30'
            : 'bg-orange-500/10 text-orange-600 border-orange-500/25 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30',
        title: c.title,
        subtitle: c.assignedStaffName
          ? `Attending: ${c.assignedStaffName}`
          : `Category: ${c.category} • Pending assignment`,
        status: c.status,
        statusColor:
          c.status === 'In Progress'
            ? 'bg-amber-500/15 text-amber-500'
            : 'bg-orange-500/15 text-orange-500',
        timeInfo: `Room ${c.roomNumber}`,
        targetTab: 'maintenance',
      });
    });

  // 2. Active laundry bookings
  bookings
    .filter((b) => b.studentId === currentUser?.uid && b.status === 'active')
    .forEach((b) => {
      const slot = LAUNDRY_TIME_SLOTS.find((s) => s.id === b.slotId);
      const slotLabel = slot ? slot.label : b.slotId;
      openItems.push({
        id: `laundry-${b.id}`,
        module: 'laundry',
        moduleLabel: 'Laundry',
        moduleColor: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-500/30',
        title: `Washing Machine Reserved (${b.machineName || b.machineId})`,
        subtitle: `${b.date} • ${slotLabel} (${slot?.timeRange || ''})`,
        status: 'Active Slot',
        statusColor: 'bg-cyan-500/15 text-cyan-500',
        timeInfo: 'Slot Booked',
        targetTab: 'laundry',
      });
    });

  // 3. Lost & Found posts made by student
  lostFoundItems
    .filter(
      (item) =>
        (item.userId === currentUser?.uid ||
          (item.userName === residentName && residentName !== 'Resident')) &&
        item.status === 'Active'
    )
    .forEach((item) => {
      openItems.push({
        id: `lost-${item.id}`,
        module: 'lostfound',
        moduleLabel: 'Lost & Found',
        moduleColor: 'bg-purple-500/10 text-purple-600 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/30',
        title: `${item.type === 'Lost' ? '🔍 Lost' : '✨ Found'}: ${item.title}`,
        subtitle: `Near ${item.location} • ${item.category}`,
        status: 'Active Post',
        statusColor: 'bg-purple-500/15 text-purple-500',
        timeInfo: 'Awaiting Claim',
        targetTab: 'lostfound',
      });
    });

  // 4. Pending housekeeping requests
  housekeeping
    .filter((h) => h.status !== 'Done')
    .forEach((h) => {
      openItems.push({
        id: `hk-${h.id}`,
        module: 'housekeeping',
        moduleLabel: 'Housekeeping',
        moduleColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
        title: 'Room Cleaning Request',
        subtitle: `"${h.message}"`,
        status: h.status === 'Seen' ? 'Staff Acknowledged' : 'Sent to Staff',
        statusColor:
          h.status === 'Seen'
            ? 'bg-emerald-500/15 text-emerald-500'
            : 'bg-zinc-500/15 text-zinc-400',
        timeInfo: `Room ${h.studentRoom}`,
        targetTab: 'housekeeping',
      });
    });

  // Latest notice
  const latestNotice = notices.length > 0 ? notices[0] : null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* 1. Header Greeting with Resident Name & Room Number */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-5 transition-colors duration-150 border-inherit">
        <div>
          <h1
            className={`font-heading text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
            }`}
          >
            {greeting}, {residentName}
          </h1>
          <p
            className={`text-xs sm:text-sm mt-1 flex items-center gap-2 ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            <span>Welcome to your hostel dashboard.</span>
            <span>•</span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold font-mono ${
                isDark
                  ? 'bg-[#18181B] text-[#D49E50] border border-[#27272A]'
                  : 'bg-[#F4F4F5] text-[#A3712C] border border-[#E4E4E7]'
              }`}
            >
              Room {residentRoom}
            </span>
          </p>
        </div>

        {/* Quick hostel date chip */}
        <div
          className={`self-start sm:self-auto text-xs px-3 py-1.5 rounded-lg border flex items-center gap-2 ${
            isDark
              ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
              : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-[#C08A3E]" />
          <span>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* 2. Quick Action Row */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:bg-zinc-500/15 dark:text-zinc-400 dark:border-zinc-500/30"
          >
            Quick Actions
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onOpenReportModal}
            className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-2 cursor-pointer group hover:-translate-y-0.5 ${
              isDark
                ? 'bg-[#131316] border-[#232327] hover:border-[#C08A3E]/40 hover:bg-[#18181D]'
                : 'bg-white border-[#E4E4E7] hover:border-[#C08A3E]/40 hover:shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-xs font-heading font-semibold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                Report Issue
              </p>
              <p
                className={`text-[11px] truncate ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                Plumbing, electrical & desk
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('laundry')}
            className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-2 cursor-pointer group hover:-translate-y-0.5 ${
              isDark
                ? 'bg-[#131316] border-[#232327] hover:border-cyan-500/40 hover:bg-[#18181D]'
                : 'bg-white border-[#E4E4E7] hover:border-cyan-500/40 hover:shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <WashingMachine className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-xs font-heading font-semibold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                Book Laundry
              </p>
              <p
                className={`text-[11px] truncate ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                Reserve washer slot
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('lostfound')}
            className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-2 cursor-pointer group hover:-translate-y-0.5 ${
              isDark
                ? 'bg-[#131316] border-[#232327] hover:border-purple-500/40 hover:bg-[#18181D]'
                : 'bg-white border-[#E4E4E7] hover:border-purple-500/40 hover:shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <PackageSearch className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-xs font-heading font-semibold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                Post Lost Item
              </p>
              <p
                className={`text-[11px] truncate ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                List missing belonging
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('housekeeping')}
            className={`p-3.5 rounded-xl border text-left transition-all duration-150 flex flex-col gap-2 cursor-pointer group hover:-translate-y-0.5 ${
              isDark
                ? 'bg-[#131316] border-[#232327] hover:border-emerald-500/40 hover:bg-[#18181D]'
                : 'bg-white border-[#E4E4E7] hover:border-emerald-500/40 hover:shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-xs font-heading font-semibold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                Housekeeping
              </p>
              <p
                className={`text-[11px] truncate ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                Send room cleaning note
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 3. Middle Section: "Today at a glance" (Mess) + "Latest Notice Preview" */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Next Meal Card with 1-Tap Rating Shortcut (7 cols) */}
        <div
          className={`lg:col-span-7 rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327]'
              : 'bg-white border-[#E4E4E7] shadow-xs'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                <Utensils className="w-3.5 h-3.5" />
                <span>Today at a Glance • Mess</span>
              </span>

              <button
                type="button"
                onClick={() => setActiveTab('mess')}
                className="text-xs text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Full Menu</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Meal Title & Timings */}
            <div className="mt-2">
              <div className="flex items-baseline gap-2.5">
                <h3
                  className={`text-lg font-heading font-bold capitalize ${
                    isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                  }`}
                >
                  {targetDayName} {nextMealType}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  {mealTimingLabel}
                </span>
              </div>

              <p
                className={`text-sm mt-2 leading-relaxed ${
                  isDark ? 'text-[#D4D4D8]' : 'text-[#3F3F46]'
                }`}
              >
                {mealDish}
              </p>
            </div>
          </div>

          {/* 1-Tap Rating Shortcut */}
          <div
            className={`mt-5 pt-4 border-t ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-heading font-medium ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  How is this meal?
                </span>
                {ratedMeal?.mealType === nextMealType && (
                  <span className="text-[11px] text-emerald-500 font-medium inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Rating saved!</span>
                  </span>
                )}
              </div>

              {/* 3 Rating buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRateMeal('loved')}
                  disabled={isSubmittingRating}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                    ratedMeal?.rating === 'loved'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 ring-1 ring-emerald-500/30'
                      : isDark
                      ? 'bg-[#18181D] border-[#2A2A30] hover:border-[#3E3E46] text-[#E4E4E7]'
                      : 'bg-[#F4F4F5] border-[#E4E4E7] hover:border-[#D4D4D8] text-[#27272A]'
                  }`}
                >
                  <span>😍</span>
                  <span>Loved</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRateMeal('okay')}
                  disabled={isSubmittingRating}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                    ratedMeal?.rating === 'okay'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 ring-1 ring-amber-500/30'
                      : isDark
                      ? 'bg-[#18181D] border-[#2A2A30] hover:border-[#3E3E46] text-[#E4E4E7]'
                      : 'bg-[#F4F4F5] border-[#E4E4E7] hover:border-[#D4D4D8] text-[#27272A]'
                  }`}
                >
                  <span>🙂</span>
                  <span>Okay</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRateMeal('disliked')}
                  disabled={isSubmittingRating}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                    ratedMeal?.rating === 'disliked'
                      ? 'bg-red-500/20 text-red-400 border-red-500/40 ring-1 ring-red-500/30'
                      : isDark
                      ? 'bg-[#18181D] border-[#2A2A30] hover:border-[#3E3E46] text-[#E4E4E7]'
                      : 'bg-[#F4F4F5] border-[#E4E4E7] hover:border-[#D4D4D8] text-[#27272A]'
                  }`}
                >
                  <span>🙁</span>
                  <span>Disliked</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Latest Notice Preview Card (5 cols) */}
        <div
          className={`lg:col-span-5 rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327]'
              : 'bg-white border-[#E4E4E7] shadow-xs'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30">
                <Megaphone className="w-3.5 h-3.5" />
                <span>Latest Notice</span>
              </span>

              <button
                type="button"
                onClick={() => setActiveTab('notices')}
                className="text-xs text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All Notices</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestNotice ? (
              <div className="mt-2 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {latestNotice.isPinned && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#C08A3E]/15 text-[#C08A3E]">
                      <Pin className="w-2.5 h-2.5" />
                      <span>Pinned</span>
                    </span>
                  )}
                  {latestNotice.priority === 'Urgent' && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-500/15 text-red-500">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      <span>Urgent</span>
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-500/10 text-blue-600 border border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30"
                  >
                    {latestNotice.category}
                  </span>
                </div>

                <h3
                  className={`text-sm font-heading font-semibold leading-snug line-clamp-2 ${
                    isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                  }`}
                >
                  {latestNotice.title}
                </h3>

                <p
                  className={`text-xs line-clamp-3 leading-relaxed ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  {latestNotice.content}
                </p>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-[#8B8B92]">
                No announcements posted yet.
              </div>
            )}
          </div>

          {latestNotice && (
            <div
              className={`mt-4 pt-3 border-t flex items-center justify-between text-[11px] ${
                isDark
                  ? 'border-[#232327] text-[#8B8B92]'
                  : 'border-[#E4E4E7] text-[#6B6B72]'
              }`}
            >
              <span>{latestNotice.authorName}</span>
              <button
                type="button"
                onClick={() => setActiveTab('notices')}
                className="text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Read notice</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 4. "Your Open Items" — Unified cross-module active tracker */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="mb-1.5">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                Active Overview
              </span>
            </div>
            <h2
              className={`text-base font-heading font-bold tracking-tight ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              Your Open Items
            </h2>
            <p
              className={`text-xs ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              Everything currently active for your room across all modules in one
              place.
            </p>
          </div>

          <span
            className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium ${
              openItems.length > 0
                ? isDark
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                : isDark
                ? 'bg-[#18181D] text-[#8B8B92]'
                : 'bg-[#F4F4F5] text-[#6B6B72]'
            }`}
          >
            {openItems.length} active
          </span>
        </div>

        {openItems.length === 0 ? (
          <div
            className={`py-10 text-center rounded-2xl border border-dashed transition-colors ${
              isDark
                ? 'border-[#232327] bg-[#131316]/50'
                : 'border-[#E4E4E7] bg-white/60'
            }`}
          >
            <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500/70" />
            <p
              className={`text-xs font-heading font-medium ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              All clear! No pending requests or active bookings.
            </p>
            <p
              className={`text-[11px] mt-1 max-w-sm mx-auto ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              Need something fixed, clothes washed, or a question answered? Use
              the quick actions above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {openItems.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] hover:border-[#2E2E35]'
                    : 'bg-white border-[#E4E4E7] hover:border-[#D4D4D8] shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border ${item.moduleColor}`}
                    >
                      {item.moduleLabel}
                    </span>

                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${item.statusColor}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h3
                    className={`text-xs sm:text-sm font-heading font-semibold line-clamp-1 ${
                      isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p
                    className={`text-xs mt-1 line-clamp-2 ${
                      isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                    }`}
                  >
                    {item.subtitle}
                  </p>
                </div>

                <div
                  className={`pt-2.5 border-t flex items-center justify-between text-xs ${
                    isDark
                      ? 'border-[#232327] text-[#8B8B92]'
                      : 'border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <span className="text-[11px] font-mono">{item.timeInfo}</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab(item.targetTab)}
                    className="text-xs text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View in {item.moduleLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
