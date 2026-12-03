import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ShieldAlert,
  Wrench,
  Utensils,
  PackageSearch,
  Megaphone,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Plus,
  Users,
  Clock,
  Sparkles,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { useActiveSOSAlerts } from '../hooks/useActiveSOSAlerts';
import { subscribeToAllComplaints, subscribeToNotices } from '../services/complaintService';
import { subscribeToAllFeedback } from '../services/messService';
import { subscribeToLostFoundItems } from '../services/lostFoundService';
import { subscribeToHousekeepingMessages } from '../services/housekeepingService';
import {
  Complaint,
  HostelNotice,
  MessFeedback,
  LostFoundItem,
  HousekeepingMessage,
} from '../types';

interface Props {
  hostelName: string;
  onOpenPostNotice: () => void;
}

interface ActivityEvent {
  id: string;
  type: 'complaint' | 'notice' | 'lostfound' | 'mess' | 'housekeeping' | 'sos';
  typeLabel: string;
  badgeColor: string;
  title: string;
  detail: string;
  timestamp: string;
}

export const AdminHomeView: React.FC<Props> = ({
  hostelName,
  onOpenPostNotice,
}) => {
  const { userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setActiveTab } = useNavigation();
  const { activeAlerts, activeCount: activeSOSCount } = useActiveSOSAlerts();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notices, setNotices] = useState<HostelNotice[]>([]);
  const [feedback, setFeedback] = useState<MessFeedback[]>([]);
  const [lostItems, setLostItems] = useState<LostFoundItem[]>([]);
  const [housekeeping, setHousekeeping] = useState<HousekeepingMessage[]>([]);

  useEffect(() => {
    const unsubComplaints = subscribeToAllComplaints(setComplaints);
    const unsubNotices = subscribeToNotices(setNotices);
    const unsubFB = subscribeToAllFeedback(setFeedback);
    const unsubLost = subscribeToLostFoundItems(setLostItems);
    const unsubHK = subscribeToHousekeepingMessages(setHousekeeping);

    return () => {
      unsubComplaints();
      unsubNotices();
      unsubFB();
      unsubLost();
      unsubHK();
    };
  }, []);

  // Metrics
  const openComplaintsCount = complaints.filter((c) => c.status !== 'Resolved').length;
  const unassignedComplaintsCount = complaints.filter(
    (c) => c.status === 'Reported' || !c.assignedStaffId
  ).length;

  // Average mess rating
  const avgMessRating =
    feedback.length > 0
      ? (
          feedback.reduce((sum, item) => sum + (item.score || 2), 0) /
          feedback.length
        ).toFixed(1)
      : '4.6';

  const lovedPercentage =
    feedback.length > 0
      ? Math.round(
          (feedback.filter((f) => f.rating === 'loved').length / feedback.length) * 100
        )
      : 88;

  // Pending lost & found
  const activeLostCount = lostItems.filter((i) => i.status === 'Active').length;

  // Latest notice
  const latestNotice = notices.length > 0 ? notices[0] : null;

  // Build unified recent activity feed across modules
  const activities: ActivityEvent[] = [];

  // Complaints activity
  complaints.slice(0, 4).forEach((c) => {
    activities.push({
      id: `act-c-${c.id}`,
      type: 'complaint',
      typeLabel: 'Maintenance',
      badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
      title: `${c.studentName} reported ${c.category} issue in Room ${c.roomNumber}`,
      detail: `"${c.title}" • Status: ${c.status}`,
      timestamp: c.updatedAt || c.createdAt,
    });
  });

  // Notices activity
  notices.slice(0, 2).forEach((n) => {
    activities.push({
      id: `act-n-${n.id}`,
      type: 'notice',
      typeLabel: 'Notice Board',
      badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
      title: `Notice posted: ${n.title}`,
      detail: `By ${n.authorName} (${n.category})`,
      timestamp: n.createdAt,
    });
  });

  // Lost & Found activity
  lostItems.slice(0, 3).forEach((item) => {
    activities.push({
      id: `act-l-${item.id}`,
      type: 'lostfound',
      typeLabel: 'Lost & Found',
      badgeColor: 'bg-purple-500/10 text-purple-600 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/30',
      title: `${item.type === 'Lost' ? '🔍 Lost' : '✨ Found'}: ${item.title}`,
      detail: `Location: ${item.location} • Reported by ${item.userName}`,
      timestamp: item.createdAt,
    });
  });

  // Housekeeping activity
  housekeeping.slice(0, 2).forEach((h) => {
    activities.push({
      id: `act-hk-${h.id}`,
      type: 'housekeeping',
      typeLabel: 'Housekeeping',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
      title: `Cleaning request from Room ${h.studentRoom}`,
      detail: `"${h.message}" • ${h.studentName}`,
      timestamp: h.createdAt,
    });
  });

  // Sort activities newest first
  activities.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const formatRelativeTime = (timeStr: string) => {
    try {
      const diffMs = Date.now() - new Date(timeStr).getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${Math.floor(diffHours / 24)}d ago`;
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* 1. Active SOS Emergency Banner (Prominent at top if active) */}
      {activeSOSCount > 0 ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-red-600/15 border border-red-500/40 text-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-heading font-bold uppercase tracking-wider bg-red-600 text-white px-2 py-0.5 rounded">
                  CRITICAL EMERGENCY
                </span>
                <span className="text-xs text-red-200">
                  {activeSOSCount} active emergency alert{activeSOSCount > 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-sm font-heading font-bold text-white mt-1">
                {activeAlerts[0]?.studentName} (Room {activeAlerts[0]?.roomNumber}) — {activeAlerts[0]?.emergencyType}
              </p>
              <p className="text-xs text-red-300">
                {activeAlerts[0]?.notes || 'Immediate assistance requested by student.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-heading font-bold text-xs inline-flex items-center gap-2 shadow-lg transition-colors cursor-pointer self-start sm:self-auto shrink-0"
          >
            <span>Open Emergency Console</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          className={`px-4 py-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
              : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping" />
            <span className="font-heading font-medium text-emerald-500">
              Hostel Status Normal
            </span>
            <span>•</span>
            <span>0 Active SOS Alerts across all wings</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className="text-xs text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Alerts Console</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. Header & Quick Actions Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 border-inherit">
        <div>
          <div className="mb-1.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
              Hostel Pulse
            </span>
          </div>
          <h1
            className={`font-heading text-2xl sm:text-3xl font-bold tracking-tight ${
              isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
            }`}
          >
            Hostel Pulse & Administration
          </h1>
          <p
            className={`text-xs sm:text-sm mt-1 ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            Real-time overview of residents, complaints, mess feedback, and facilities.
          </p>
        </div>

        {/* Quick action row: Post Notice, Assign Complaints */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenPostNotice}
            className="px-3.5 py-2 rounded-xl bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post Notice</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('maintenance')}
            className={`px-3.5 py-2 rounded-xl border text-xs font-heading font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              isDark
                ? 'bg-[#18181D] border-[#2A2A30] text-[#EDEDEF] hover:bg-[#202026]'
                : 'bg-white border-[#E4E4E7] text-[#111113] hover:bg-[#F4F4F5]'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 text-[#C08A3E]" />
            <span>Assign Complaints</span>
          </button>
        </div>
      </div>

      {/* 3. Hostel Pulse KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Open Complaints */}
        <div
          onClick={() => setActiveTab('maintenance')}
          className={`p-4 rounded-2xl border transition-all duration-150 cursor-pointer group hover:-translate-y-0.5 ${
            isDark
              ? 'bg-[#131316] border-[#232327] hover:border-amber-500/40'
              : 'bg-white border-[#E4E4E7] hover:border-amber-500/40 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
            >
              Maintenance
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Wrench className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-heading font-bold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              {openComplaintsCount}
            </span>
            {unassignedComplaintsCount > 0 && (
              <span className="text-[11px] font-medium text-amber-500">
                ({unassignedComplaintsCount} unassigned)
              </span>
            )}
          </div>
          <p
            className={`text-[11px] mt-1 ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            Open issues • Click to inspect
          </p>
        </div>

        {/* This Week's Mess Rating */}
        <div
          onClick={() => setActiveTab('mess')}
          className={`p-4 rounded-2xl border transition-all duration-150 cursor-pointer group hover:-translate-y-0.5 ${
            isDark
              ? 'bg-[#131316] border-[#232327] hover:border-[#C08A3E]/40'
              : 'bg-white border-[#E4E4E7] hover:border-[#C08A3E]/40 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-amber-500/10 text-amber-600 border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"
            >
              Mess & Dining
            </span>
            <div className="w-7 h-7 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E] flex items-center justify-center">
              <Utensils className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-heading font-bold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              {avgMessRating} / 3
            </span>
            <span className="text-[11px] font-medium text-emerald-500">
              {lovedPercentage}% loved
            </span>
          </div>
          <p
            className={`text-[11px] mt-1 ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            Based on resident votes
          </p>
        </div>

        {/* Pending Lost & Found Claims */}
        <div
          onClick={() => setActiveTab('lostfound')}
          className={`p-4 rounded-2xl border transition-all duration-150 cursor-pointer group hover:-translate-y-0.5 ${
            isDark
              ? 'bg-[#131316] border-[#232327] hover:border-purple-500/40'
              : 'bg-white border-[#E4E4E7] hover:border-purple-500/40 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-purple-500/10 text-purple-600 border-purple-500/25 dark:bg-purple-500/15 dark:text-purple-400 dark:border-purple-500/30"
            >
              Lost & Found
            </span>
            <div className="w-7 h-7 rounded-lg bg-purple-500/15 text-purple-500 flex items-center justify-center">
              <PackageSearch className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-heading font-bold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              {activeLostCount}
            </span>
            <span
              className={`text-[11px] ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              active items
            </span>
          </div>
          <p
            className={`text-[11px] mt-1 ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            Awaiting claim verification
          </p>
        </div>

        {/* Active Notices Count */}
        <div
          onClick={() => setActiveTab('notices')}
          className={`p-4 rounded-2xl border transition-all duration-150 cursor-pointer group hover:-translate-y-0.5 ${
            isDark
              ? 'bg-[#131316] border-[#232327] hover:border-blue-500/40'
              : 'bg-white border-[#E4E4E7] hover:border-blue-500/40 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30"
            >
              Notice Board
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center">
              <Megaphone className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-heading font-bold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              {notices.length}
            </span>
            {latestNotice?.isPinned && (
              <span className="text-[11px] text-[#C08A3E] font-medium">
                (Pinned active)
              </span>
            )}
          </div>
          <p
            className={`text-[11px] mt-1 truncate ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            {latestNotice ? latestNotice.title : 'No active announcements'}
          </p>
        </div>
      </div>

      {/* 4. Latest Notice Banner */}
      {latestNotice && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327]'
              : 'bg-white border-[#E4E4E7] shadow-xs'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-600 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30">
                Latest Notice
              </span>
              <span
                className={`text-xs ${
                  isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                }`}
              >
                {latestNotice.category} • Posted by {latestNotice.authorName}
              </span>
            </div>
            <h3
              className={`text-sm font-heading font-semibold ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              {latestNotice.title}
            </h3>
            <p
              className={`text-xs line-clamp-2 max-w-2xl ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              {latestNotice.content}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('notices')}
            className="text-xs text-[#C08A3E] hover:underline font-heading font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 self-start sm:self-center"
          >
            <span>Manage Board</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 5. Recent Activity Feed */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="mb-1.5">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-heading font-semibold uppercase tracking-wider bg-zinc-500/10 text-zinc-600 border-zinc-500/25 dark:bg-zinc-500/15 dark:text-zinc-400 dark:border-zinc-500/30">
                Live Stream
              </span>
            </div>
            <h2
              className={`text-base font-heading font-bold tracking-tight ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              Hostel Live Activity Feed
            </h2>
            <p
              className={`text-xs ${
                isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
              }`}
            >
              Chronological log of events across all departments and wings.
            </p>
          </div>
        </div>

        {activities.length === 0 ? (
          <div
            className={`py-12 text-center rounded-2xl border border-dashed transition-colors ${
              isDark
                ? 'border-[#232327] bg-[#131316]/50'
                : 'border-[#E4E4E7] bg-white/60'
            }`}
          >
            <Clock className="w-8 h-8 mx-auto mb-2 text-[#8B8B92] opacity-60" />
            <p
              className={`text-xs font-heading font-medium ${
                isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
              }`}
            >
              No recent activity recorded yet.
            </p>
          </div>
        ) : (
          <div
            className={`rounded-2xl border divide-y overflow-hidden transition-colors ${
              isDark
                ? 'bg-[#131316] border-[#232327] divide-[#1C1C22]'
                : 'bg-white border-[#E4E4E7] divide-[#F4F4F5] shadow-xs'
            }`}
          >
            {activities.slice(0, 7).map((act) => (
              <div
                key={act.id}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-md border shrink-0 ${act.badgeColor}`}
                  >
                    {act.typeLabel}
                  </span>

                  <div className="min-w-0">
                    <p
                      className={`font-heading font-medium truncate ${
                        isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                      }`}
                    >
                      {act.title}
                    </p>
                    <p
                      className={`text-[11px] truncate ${
                        isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                      }`}
                    >
                      {act.detail}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-mono shrink-0 ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  {formatRelativeTime(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
