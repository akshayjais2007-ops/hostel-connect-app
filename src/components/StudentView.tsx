import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle2,
  Search,
  DoorOpen,
} from 'lucide-react';
import { Complaint, ComplaintStatus, ComplaintCategory } from '../types';
import { ComplaintCard } from './ComplaintCard';
import { ReportIssueModal } from './ReportIssueModal';
import { StudentMessView } from './StudentMessView';
import { NoticesView } from './NoticesView';
import { LostFoundView } from './LostFoundView';
import { StudentLaundryView } from './StudentLaundryView';
import { StudentHousekeepingView } from './StudentHousekeepingView';
import { StudentHomeView } from './StudentHomeView';
import { subscribeToStudentComplaints } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { AnimatedCounter } from './AnimatedCounter';
import { CardGridSkeleton } from './SkeletonLoader';

interface Props {
  hostelName: string;
  onOpenSOS: () => void;
}

export const StudentView: React.FC<Props> = ({ hostelName }) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { activeTab, setPrimaryAction } = useNavigation();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Real-time tracking of newly arrived requests
  const [newlyArrivedIds, setNewlyArrivedIds] = useState<Set<string>>(new Set());
  const prevComplaintIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = subscribeToStudentComplaints(currentUser.uid, (data) => {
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
  }, [currentUser]);

  // Contextual primary action for top bar
  useEffect(() => {
    if (activeTab === 'maintenance' || activeTab === 'home') {
      setPrimaryAction({
        label: 'Report Issue',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => setIsReportModalOpen(true),
      });
      return () => setPrimaryAction(null);
    }
  }, [activeTab, setPrimaryAction]);

  // Derived counts
  const activeCount = complaints.filter(
    (c) => c.status === 'Reported' || c.status === 'Assigned'
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  const filteredComplaints = complaints.filter((item) => {
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Tab 0: Home Overview */}
      {activeTab === 'home' && (
        <StudentHomeView
          hostelName={hostelName}
          onOpenReportModal={() => setIsReportModalOpen(true)}
        />
      )}

      {/* Tab 1: Maintenance */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          {/* Header Row: Title + Small Inline Stat Chips */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#8B8B92] mb-1">
                <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
                <span>
                  Room{' '}
                  <strong className="font-mono-data text-[#111113] dark:text-[#F5F5F5]">
                    {userProfile?.roomNumber || 'Not assigned'}
                  </strong>
                </span>
                <span>·</span>
                <span>{hostelName}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  Maintenance Requests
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
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                    <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                      <AnimatedCounter value={activeCount} />
                    </strong>{' '}
                    Active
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

            <button
              type="button"
              onClick={() => setIsReportModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Report Issue</span>
            </button>
          </div>

          {/* Filter and Search Controls */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Status Filters: Visually lighter row with text / underline */}
            <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto pb-1 max-w-full">
              {(['All', 'Reported', 'Assigned', 'In Progress', 'Resolved'] as const).map((st) => (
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
                  {st === 'Reported' &&
                    ` (${complaints.filter((c) => c.status === 'Reported').length})`}
                  {st === 'Assigned' &&
                    ` (${complaints.filter((c) => c.status === 'Assigned').length})`}
                  {st === 'In Progress' && ` (${inProgressCount})`}
                  {st === 'Resolved' && ` (${resolvedCount})`}
                </button>
              ))}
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
                  placeholder="Search requests..."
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

          {/* Unboxed Content: sits directly on page background with generous spacing */}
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
                    ? 'No matching requests found'
                    : 'No maintenance issues logged'}
                </h4>
                <p
                  className={`text-xs mt-1 max-w-sm mx-auto ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  {searchQuery || statusFilter !== 'All' || categoryFilter !== 'All'
                    ? 'Try adjusting your search filters above.'
                    : 'Everything in your room is in working order. If something needs repair, report it right away.'}
                </p>
                {!(searchQuery || statusFilter !== 'All' || categoryFilter !== 'All') && (
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(true)}
                    className="mt-4 px-4 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Report First Issue</span>
                  </button>
                )}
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
                      <ComplaintCard key={item.id} complaint={item} userRole="student" />
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Mess & Menu */}
      {activeTab === 'mess' && <StudentMessView />}

      {/* Tab 3: Notices */}
      {activeTab === 'notices' && <NoticesView userRole="student" />}

      {/* Tab 4: Lost & Found */}
      {activeTab === 'lostfound' && <LostFoundView userRole="student" />}

      {/* Tab 5: Laundry */}
      {activeTab === 'laundry' && <StudentLaundryView />}

      {/* Tab 6: Housekeeping */}
      {activeTab === 'housekeeping' && <StudentHousekeepingView />}

      {/* Report Issue Modal */}
      <ReportIssueModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />
    </div>
  );
};
