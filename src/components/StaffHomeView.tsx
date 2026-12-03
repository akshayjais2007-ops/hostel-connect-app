import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Wrench,
  WashingMachine,
  Sparkles,
  Utensils,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertTriangle,
  DoorOpen,
  Calendar,
  Check,
  ChevronRight,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import {
  subscribeToAllComplaints,
  updateComplaintStatus,
} from '../services/complaintService';
import {
  subscribeToHousekeepingMessages,
  updateHousekeepingStatus,
} from '../services/housekeepingService';
import { subscribeToLaundryMachines, subscribeToLaundryBookings } from '../services/laundryService';
import { subscribeToWeeklyMenu, DAYS_OF_WEEK } from '../services/messService';
import {
  Complaint,
  HousekeepingMessage,
  LaundryMachine,
  LaundryBooking,
  DayMenu,
  ComplaintStatus,
} from '../types';

interface StaffWorkItem {
  id: string;
  module: 'maintenance' | 'housekeeping' | 'laundry' | 'mess';
  moduleLabel: string;
  moduleBadgeColor: string;
  title: string;
  description: string;
  location: string;
  urgent: boolean;
  status: string;
  createdAt: string;
  actionLabel?: string;
  onAction?: () => Promise<void> | void;
  targetTab: string;
}

export const StaffHomeView: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setActiveTab } = useNavigation();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [housekeeping, setHousekeeping] = useState<HousekeepingMessage[]>([]);
  const [machines, setMachines] = useState<LaundryMachine[]>([]);
  const [bookings, setBookings] = useState<LaundryBooking[]>([]);
  const [menu, setMenu] = useState<DayMenu[]>([]);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Subscriptions
  useEffect(() => {
    const unsubComplaints = subscribeToAllComplaints(setComplaints);
    const unsubHK = subscribeToHousekeepingMessages(setHousekeeping);
    const unsubMachines = subscribeToLaundryMachines(setMachines);
    const unsubBookings = subscribeToLaundryBookings(setBookings);
    const unsubMenu = subscribeToWeeklyMenu(setMenu);

    return () => {
      unsubComplaints();
      unsubHK();
      unsubMachines();
      unsubBookings();
      unsubMenu();
    };
  }, []);

  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 17
      ? 'Good afternoon'
      : 'Good evening';

  const staffName = userProfile?.displayName || 'Hostel Staff';
  const staffDept = userProfile?.department || 'Facilities & Operations';

  // Metrics
  // 1. Open complaints assigned to this staff or unassigned
  const myAssignedComplaints = complaints.filter(
    (c) => c.assignedStaffId === currentUser?.uid && c.status !== 'Resolved'
  );
  const unassignedPool = complaints.filter(
    (c) => (c.status === 'Reported' || !c.assignedStaffId) && c.status !== 'Resolved'
  );

  // 2. Unanswered housekeeping messages
  const pendingHK = housekeeping.filter((h) => h.status !== 'Done');

  // 3. Laundry machines under maintenance or busy
  const flaggedMachines = machines.filter((m) => m.status === 'out_of_service');

  // 4. Completed today count
  const todayDateStr = new Date().toISOString().split('T')[0];
  const complaintsDoneToday = complaints.filter(
    (c) =>
      c.status === 'Resolved' &&
      (c.updatedAt?.startsWith(todayDateStr) || c.resolvedAt?.startsWith(todayDateStr))
  ).length;

  const hkDoneToday = housekeeping.filter(
    (h) => h.status === 'Done' && h.doneAt?.startsWith(todayDateStr)
  ).length;

  const totalCompletedToday = complaintsDoneToday + hkDoneToday;

  // Build unified "Today's work" list
  const workItems: StaffWorkItem[] = [];

  // Maintenance Items (Assigned first, then unassigned)
  myAssignedComplaints.forEach((c) => {
    workItems.push({
      id: `complaint-${c.id}`,
      module: 'maintenance',
      moduleLabel: 'Maintenance',
      moduleBadgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
      title: c.title,
      description: `Room ${c.roomNumber} • ${c.studentName}: ${c.description}`,
      location: `Room ${c.roomNumber}`,
      urgent: c.priority === 'High' || c.priority === 'Urgent',
      status: c.status,
      createdAt: c.createdAt,
      actionLabel: c.status === 'Assigned' ? 'Start Work' : 'Mark Resolved',
      targetTab: 'maintenance',
      onAction: async () => {
        setActionInProgressId(`complaint-${c.id}`);
        try {
          const nextStatus: ComplaintStatus =
            c.status === 'Assigned' ? 'In Progress' : 'Resolved';
          await updateComplaintStatus(
            c.id,
            nextStatus,
            c.studentId,
            c.title,
            nextStatus === 'Resolved' ? 'Completed by staff on duty.' : 'Work commenced.',
            staffName
          );
        } finally {
          setActionInProgressId(null);
        }
      },
    });
  });

  // Department unassigned tickets (up to 3)
  unassignedPool.slice(0, 3).forEach((c) => {
    workItems.push({
      id: `unassigned-${c.id}`,
      module: 'maintenance',
      moduleLabel: 'Maintenance Pool',
      moduleBadgeColor: 'bg-orange-500/10 text-orange-600 border-orange-500/25 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30',
      title: `[Unassigned] ${c.title}`,
      description: `Room ${c.roomNumber} (${c.category}) • Reported by ${c.studentName}`,
      location: `Room ${c.roomNumber}`,
      urgent: c.priority === 'High',
      status: 'Reported',
      createdAt: c.createdAt,
      actionLabel: 'Claim Task',
      targetTab: 'maintenance',
      onAction: async () => {
        setActiveTab('maintenance');
      },
    });
  });

  // Housekeeping items (Pending attention)
  pendingHK.slice(0, 3).forEach((h) => {
    workItems.push({
      id: `hk-${h.id}`,
      module: 'housekeeping',
      moduleLabel: 'Housekeeping',
      moduleBadgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
      title: `Room ${h.studentRoom} Cleaning Request`,
      description: `"${h.message}" — sent by ${h.studentName}`,
      location: `Room ${h.studentRoom}`,
      urgent: false,
      status: h.status === 'Seen' ? 'Acknowledged' : 'New Message',
      createdAt: h.createdAt,
      actionLabel: h.status === 'Sent' ? 'Acknowledge' : 'Mark Cleaned',
      targetTab: 'housekeeping',
      onAction: async () => {
        setActionInProgressId(`hk-${h.id}`);
        try {
          if (h.status === 'Sent') {
            await updateHousekeepingStatus(h.id, 'Seen', staffName);
          } else {
            await updateHousekeepingStatus(h.id, 'Done', staffName);
          }
        } finally {
          setActionInProgressId(null);
        }
      },
    });
  });

  // Laundry machine issues if any
  flaggedMachines.forEach((m) => {
    workItems.push({
      id: `machine-${m.id}`,
      module: 'laundry',
      moduleLabel: 'Laundry',
      moduleBadgeColor: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-500/30',
      title: `${m.name} Needs Service`,
      description: 'Machine is marked under maintenance. Check drum alignment and drainage.',
      location: 'Laundry Bay',
      urgent: true,
      status: 'Under Maintenance',
      createdAt: new Date().toISOString(),
      actionLabel: 'Check Washer',
      targetTab: 'laundry',
      onAction: () => {
        setActiveTab('laundry');
      },
    });
  });

  // Mess menu checklist for today's meal
  const todayIndex = (new Date().getDay() + 6) % 7;
  const todayDayName = DAYS_OF_WEEK[todayIndex] || 'Monday';
  const todayMenu = menu.find(
    (m) => m.day.toLowerCase() === todayDayName.toLowerCase()
  );

  if (todayMenu) {
    workItems.push({
      id: 'mess-today-check',
      module: 'mess',
      moduleLabel: 'Mess Checklist',
      moduleBadgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
      title: `Review Today's Mess Menu (${todayDayName})`,
      description: `Lunch: ${todayMenu.lunch.substring(0, 70)}... Ensure ingredients prepped.`,
      location: 'Kitchen & Dining Counter',
      urgent: false,
      status: 'Daily Task',
      createdAt: new Date().toISOString(),
      actionLabel: 'Edit Menu',
      targetTab: 'mess',
      onAction: () => {
        setActiveTab('mess');
      },
    });
  }

  const totalOpenTasks = workItems.length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* 1. Greeting & Queues Handled */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 transition-colors duration-150 border-inherit">
        <div>
          <h1
            className={`font-heading text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
            }`}
          >
            {greeting}, {staffName}
          </h1>

          {/* Queues Badges */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span
              className={`text-xs ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              Active Queues:
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 border border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
            >
              <Wrench className="w-3 h-3" />
              <span>Maintenance & Repairs</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 border border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"
            >
              <Sparkles className="w-3 h-3" />
              <span>Housekeeping</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-600 border border-cyan-500/25 dark:bg-cyan-500/15 dark:text-cyan-400 dark:border-cyan-500/30"
            >
              <WashingMachine className="w-3 h-3" />
              <span>Laundry</span>
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 border border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
            >
              <Utensils className="w-3 h-3" />
              <span>Mess & Food</span>
            </span>
          </div>
        </div>

        {/* 2. Stat Chips: Open Tasks & Completed Today */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          {/* Open Tasks Chip */}
          <div
            className={`px-4 py-2.5 rounded-xl border flex items-center gap-3 ${
              isDark
                ? 'bg-[#131316] border-[#232327]'
                : 'bg-white border-[#E4E4E7] shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-[10px] font-heading font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                Open Tasks
              </p>
              <p
                className={`text-lg font-heading font-bold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                {totalOpenTasks}
              </p>
            </div>
          </div>

          {/* Completed Today Chip */}
          <div
            className={`px-4 py-2.5 rounded-xl border flex items-center gap-3 ${
              isDark
                ? 'bg-[#131316] border-[#232327]'
                : 'bg-white border-[#E4E4E7] shadow-xs'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p
                className={`text-[10px] font-heading font-semibold uppercase tracking-wider ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                Completed Today
              </p>
              <p
                className={`text-lg font-heading font-bold ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                {totalCompletedToday}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Unified "Today's Work" List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="mb-1.5">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
                Work Queue
              </span>
            </div>
            <h2
              className={`text-base font-heading font-bold tracking-tight ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              Today's Work Queue
            </h2>
            <p
              className={`text-xs ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              Single combined action list across Maintenance, Housekeeping,
              Laundry, and Mess.
            </p>
          </div>

          <span
            className={`text-xs font-mono px-2.5 py-1 rounded-full font-medium ${
              workItems.length > 0
                ? isDark
                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                : isDark
                ? 'bg-[#18181D] text-[#8B8B92]'
                : 'bg-[#F4F4F5] text-[#6B6B72]'
            }`}
          >
            {workItems.length} active assignments
          </span>
        </div>

        {workItems.length === 0 ? (
          <div
            className={`py-12 text-center rounded-2xl border border-dashed transition-colors ${
              isDark
                ? 'border-[#232327] bg-[#131316]/50'
                : 'border-[#E4E4E7] bg-white/60'
            }`}
          >
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2.5 text-emerald-500" />
            <h3
              className={`text-sm font-heading font-semibold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              All Caught Up!
            </h3>
            <p
              className={`text-xs mt-1 max-w-sm mx-auto ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              No pending work tickets, unassigned queue reports, or housekeeping
              messages.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {workItems.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all duration-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] hover:border-[#2C2C33]'
                    : 'bg-white border-[#E4E4E7] hover:border-[#D4D4D8] shadow-xs'
                }`}
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border ${item.moduleBadgeColor}`}
                    >
                      {item.moduleLabel}
                    </span>

                    {item.urgent && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/20">
                        Urgent
                      </span>
                    )}

                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                        isDark
                          ? 'bg-[#1C1C22] text-[#A1A1AA]'
                          : 'bg-[#F4F4F5] text-[#52525B]'
                      }`}
                    >
                      {item.location}
                    </span>

                    <span
                      className={`text-[11px] ${
                        isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                      }`}
                    >
                      Status: {item.status}
                    </span>
                  </div>

                  <h3
                    className={`text-sm font-heading font-semibold truncate ${
                      isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                    }`}
                  >
                    {item.title}
                  </h3>

                  <p
                    className={`text-xs line-clamp-2 ${
                      isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {item.actionLabel && item.onAction && (
                    <button
                      type="button"
                      onClick={item.onAction}
                      disabled={actionInProgressId === item.id}
                      className="px-3 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                    >
                      {actionInProgressId === item.id ? (
                        <div className="w-3.5 h-3.5 border-2 border-[#0A0A0C] border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>{item.actionLabel}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveTab(item.targetTab)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-medium transition-colors flex items-center gap-1 cursor-pointer ${
                      isDark
                        ? 'border-[#2E2E35] text-[#D4D4D8] hover:bg-[#1C1C22]'
                        : 'border-[#E4E4E7] text-[#27272A] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    <span>Open Tab</span>
                    <ChevronRight className="w-3.5 h-3.5" />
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
