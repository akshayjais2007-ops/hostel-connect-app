import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  UserPlus,
  Search,
  ShieldAlert,
  Plus,
} from 'lucide-react';
import { Complaint, ComplaintStatus } from '../types';
import { ComplaintCard } from './ComplaintCard';
import { AssignStaffModal } from './AssignStaffModal';
import { PostNoticeModal } from './PostNoticeModal';
import { NoticesView } from './NoticesView';
import { LostFoundView } from './LostFoundView';
import { AdminMessTrendsView } from './AdminMessTrendsView';
import { AdminAlertsView } from './AdminAlertsView';
import { AdminHomeView } from './AdminHomeView';
import { subscribeToAllComplaints } from '../services/complaintService';
import { useTheme } from '../context/ThemeContext';
import { useActiveSOSAlerts } from '../hooks/useActiveSOSAlerts';
import { useNavigation } from '../context/NavigationContext';
import { AnimatedCounter } from './AnimatedCounter';
import { CardGridSkeleton } from './SkeletonLoader';

interface Props {
  hostelName: string;
}

export const AdminView: React.FC<Props> = ({ hostelName }) => {
  const { isDark } = useTheme();
  const { activeCount } = useActiveSOSAlerts();
  const { activeTab, setActiveTab, setPrimaryAction } = useNavigation();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'All' | 'Unassigned' | ComplaintStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [assignModalComplaint, setAssignModalComplaint] = useState<Complaint | null>(null);
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);

  // Real-time tracking of incoming requests
  const [newlyArrivedIds, setNewlyArrivedIds] = useState<Set<string>>(new Set());
  const prevComplaintIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAllComplaints((data) => {
      setComplaints(data);
      setLoading(false);

      if (prevComplaintIdsRef.current !== null) {
        const fresh = data.filter((item) => !prevComplaintIdsRef.current!.has(item.id));
        if (fresh.length > 0) {
          const freshSet = new Set(fresh.map((i) => i.id));
          setNewlyArrivedIds((prev) => {
            const next = new Set(prev);
            freshSet.forEach((id) => next.add(id));
            return next;
          });
          setTimeout(() => {
            setNewlyArrivedIds((prev) => {
              const next = new Set(prev);
              freshSet.forEach((id) => next.delete(id));
              return next;
            });
          }, 2000);
        }
      }

      prevComplaintIdsRef.current = new Set(data.map((i) => i.id));
    });

    return () => unsubscribe();
  }, []);

  // Metrics
  const totalCount = complaints.length;
  const unassignedCount = complaints.filter(
    (c) => c.status === 'Reported' || !c.assignedStaffId
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  const filteredComplaints = complaints.filter((item) => {
    if (statusFilter === 'Unassigned') {
      if (item.status !== 'Reported' && Boolean(item.assignedStaffId)) return false;
    } else if (statusFilter !== 'All' && item.status !== statusFilter) {
      return false;
    }

    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.roomNumber.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Contextual primary action for top bar
  useEffect(() => {
    if (activeTab === 'notices') {
      setPrimaryAction({
        label: 'New Notice',
        onClick: () => setIsNoticeModalOpen(true),
      });
      return () => setPrimaryAction(null);
    } else if (activeTab === 'alerts' || activeCount > 0) {
      setPrimaryAction({
        label: activeCount > 0 ? `${activeCount} Active SOS` : 'Live Alerts',
        icon: <ShieldAlert className="w-3.5 h-3.5 text-red-500" />,
        onClick: () => setActiveTab('alerts'),
      });
      return () => setPrimaryAction(null);
    } else if (activeTab === 'home') {
      setPrimaryAction({
        label: 'Post Notice',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => setIsNoticeModalOpen(true),
      });
      return () => setPrimaryAction(null);
    } else if (activeTab === 'maintenance') {
      setPrimaryAction({
        label: statusFilter === 'Unassigned' ? 'All Tasks' : 'Filter Unassigned',
        icon: <Wrench className="w-3.5 h-3.5" />,
        onClick: () => setStatusFilter((prev) => (prev === 'Unassigned' ? 'All' : 'Unassigned')),
      });
      return () => setPrimaryAction(null);
    } else {
      setPrimaryAction(null);
    }
  }, [activeTab, activeCount, statusFilter, setActiveTab, setPrimaryAction]);

  return (
    <div className="space-y-6">
      {/* SOS Distress Alert Banner - strictly appears when active SOS beacons exist */}
      {activeCount > 0 && activeTab !== 'alerts' && (
        <div
          onClick={() => setActiveTab('alerts')}
          className="p-3.5 rounded-xl border animate-serious-sos text-red-500 flex items-center justify-between cursor-pointer transition-transform hover:scale-[1.005] shadow-md"
        >
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 animate-pulse shrink-0 text-red-500" />
            <span className="font-heading font-semibold text-xs sm:text-sm">
              ATTENTION: {activeCount} active emergency distress alert{activeCount > 1 ? 's' : ''} reported!
            </span>
          </div>
          <span className="text-xs font-heading font-semibold underline shrink-0">
            Open Alerts Console →
          </span>
        </div>
      )}

      {/* Tab 0: Home Overview */}
      {activeTab === 'home' && (
        <AdminHomeView
          hostelName={hostelName}
          onOpenPostNotice={() => setIsNoticeModalOpen(true)}
        />
      )}

      {/* Tab 1: Maintenance Console */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          {/* Header Row: Title + Small Inline Stat Chips */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            <div>
              <div className="text-xs text-[#8B8B92] mb-1">
                Warden Administration · {hostelName}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  Maintenance Console
                </h1>

                {/* Small inline stat chips next to the page title */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#8B8B92]" />
                    <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                      <AnimatedCounter value={totalCount} />
                    </strong>{' '}
                    Total
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                    <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                      <AnimatedCounter value={unassignedCount} />
                    </strong>{' '}
                    Unassigned
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                      <AnimatedCounter value={inProgressCount} />
                    </strong>{' '}
                    In Progress
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                      <AnimatedCounter value={resolvedCount} />
                    </strong>{' '}
                    Resolved
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Filters and Search row */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Status Filters: Visually lighter row with text / underline */}
            <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto pb-1 max-w-full">
              {(['All', 'Unassigned', 'Reported', 'Assigned', 'In Progress', 'Resolved'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`text-xs font-heading font-semibold transition-colors cursor-pointer whitespace-nowrap pb-1 border-b ${
                      statusFilter === st
                        ? 'text-[#C08A3E] border-[#C08A3E]'
                        : isDark
                        ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                        : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                    }`}
                  >
                    {st}
                    {st === 'All' && ` (${complaints.length})`}
                    {st === 'Unassigned' && ` (${unassignedCount})`}
                    {st === 'In Progress' && ` (${inProgressCount})`}
                    {st === 'Resolved' && ` (${resolvedCount})`}
                  </button>
                )
              )}
            </div>

            {/* Search & Category Filter */}
            <div className="flex items-center gap-2.5">
              <div
                className={`relative flex-1 sm:w-60 border rounded-lg overflow-hidden transition-colors ${
                  isDark
                    ? 'bg-[#131316] border-[#232327]'
                    : 'bg-white border-[#E4E4E7]'
                }`}
              >
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8B8B92]" />
                <input
                  type="text"
                  placeholder="Search room, resident..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent outline-none"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`border text-xs rounded-lg px-2.5 py-1.5 outline-none cursor-pointer ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
                    : 'bg-white border-[#E4E4E7] text-[#111113]'
                }`}
              >
                <option value="All">All Categories</option>
                <option value="Electrical">Electrical</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Furniture">Furniture</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Unboxed complaints list with generous spacing */}
          <div className="space-y-4">
            {loading ? (
              <CardGridSkeleton count={6} />
            ) : filteredComplaints.length === 0 ? (
              <div
                className={`py-14 text-center rounded-xl border border-dashed transition-colors ${
                  isDark
                    ? 'border-[#232327] bg-[#131316]/40'
                    : 'border-[#E4E4E7] bg-white/40'
                }`}
              >
                <Wrench className="w-8 h-8 mx-auto mb-2 text-[#8B8B92] opacity-60" />
                <h4
                  className={`text-sm font-heading font-semibold ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  {searchQuery || statusFilter !== 'All' || categoryFilter !== 'All'
                    ? 'No matching complaints found'
                    : 'No complaints logged yet'}
                </h4>
                <p
                  className={`text-xs mt-1 max-w-sm mx-auto ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  {searchQuery || statusFilter !== 'All' || categoryFilter !== 'All'
                    ? 'Try adjusting your search criteria.'
                    : 'Hostel facilities are running smoothly.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredComplaints.map((item) => {
                  const isNewlyArrived = newlyArrivedIds.has(item.id);
                  return (
                    <motion.div
                      key={item.id}
                      initial={isNewlyArrived ? { opacity: 0, y: -16 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                    >
                      <ComplaintCard
                        complaint={item}
                        userRole="admin"
                        onOpenAssignModal={(c) => setAssignModalComplaint(c)}
                      />
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Mess Trends */}
      {activeTab === 'mess' && <AdminMessTrendsView />}

      {/* Tab 3: Notices */}
      {activeTab === 'notices' && (
        <NoticesView
          userRole="admin"
          onCreateNoticeClick={() => setIsNoticeModalOpen(true)}
        />
      )}

      {/* Tab 4: Lost & Found */}
      {activeTab === 'lostfound' && <LostFoundView userRole="admin" />}

      {/* Tab 5: Live Emergency SOS Alerts */}
      {activeTab === 'alerts' && <AdminAlertsView />}

      {/* Assign Staff Modal */}
      {assignModalComplaint && (
        <AssignStaffModal
          complaint={assignModalComplaint}
          isOpen={Boolean(assignModalComplaint)}
          onClose={() => setAssignModalComplaint(null)}
        />
      )}

      {/* Post Notice Modal */}
      <PostNoticeModal
        isOpen={isNoticeModalOpen}
        onClose={() => setIsNoticeModalOpen(false)}
      />
    </div>
  );
};
