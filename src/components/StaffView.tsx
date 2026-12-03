import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import {
  Wrench,
  Clock,
  CheckCircle2,
  Search,
  Briefcase,
} from 'lucide-react';
import { Complaint, ComplaintCategory } from '../types';
import { ComplaintCard } from './ComplaintCard';
import { StaffMessView } from './StaffMessView';
import { NoticesView } from './NoticesView';
import { LostFoundView } from './LostFoundView';
import { StaffLaundryView } from './StaffLaundryView';
import { StaffHousekeepingView } from './StaffHousekeepingView';
import { StaffHomeView } from './StaffHomeView';
import { subscribeToAllComplaints } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { AnimatedCounter } from './AnimatedCounter';
import { CardGridSkeleton } from './SkeletonLoader';

export const StaffView: React.FC = () => {
  const { userProfile, currentUser } = useAuth();
  const { isDark } = useTheme();
  const { activeTab, setPrimaryAction } = useNavigation();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  // Maintenance sub-filter: Assigned to me vs Department Pool
  const [activeSubTab, setActiveSubTab] = useState<'assigned' | 'department_pool'>('assigned');
  const [searchQuery, setSearchQuery] = useState('');

  const staffDept: ComplaintCategory =
    (userProfile?.department as ComplaintCategory) || 'Electrical';

  // Real-time tracking of newly assigned/reported tasks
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

  // Filter tasks
  const assignedComplaints = complaints.filter(
    (c) => c.assignedStaffId === currentUser?.uid && c.status !== 'Resolved'
  );

  const departmentPoolComplaints = complaints.filter(
    (c) =>
      c.category === staffDept &&
      (c.status === 'Reported' || !c.assignedStaffId) &&
      c.status !== 'Resolved'
  );

  // Metrics
  const assignedCount = assignedComplaints.length;
  const inProgressCount = complaints.filter(
    (c) => c.assignedStaffId === currentUser?.uid && c.status === 'In Progress'
  ).length;
  const resolvedCount = complaints.filter(
    (c) => c.assignedStaffId === currentUser?.uid && c.status === 'Resolved'
  ).length;

  const currentList =
    activeSubTab === 'assigned' ? assignedComplaints : departmentPoolComplaints;

  const filteredComplaints = currentList.filter((item) => {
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
    if (activeTab === 'maintenance') {
      setPrimaryAction({
        label: activeSubTab === 'assigned' ? 'View Pool' : 'My Tasks',
        icon: <Wrench className="w-3.5 h-3.5" />,
        onClick: () =>
          setActiveSubTab((prev) => (prev === 'assigned' ? 'department_pool' : 'assigned')),
      });
      return () => setPrimaryAction(null);
    }
  }, [activeTab, activeSubTab, setPrimaryAction]);

  return (
    <div className="space-y-6">
      {/* Tab 0: Home Overview */}
      {activeTab === 'home' && <StaffHomeView />}

      {/* Tab 1: Maintenance / Tasks */}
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
                <Briefcase className="w-3.5 h-3.5 text-[#C08A3E]" />
                <span>
                  Department:{' '}
                  <strong className="text-[#111113] dark:text-[#F5F5F5] font-mono-data">
                    {staffDept}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <h1
                  className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  Tasks & Maintenance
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
                      <AnimatedCounter value={assignedCount} />
                    </strong>{' '}
                    Assigned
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

          {/* Subtab row: Visually lighter row with text and underline */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-5 border-b pb-1">
              <button
                type="button"
                onClick={() => setActiveSubTab('assigned')}
                className={`text-xs font-heading font-semibold transition-colors cursor-pointer pb-1 border-b ${
                  activeSubTab === 'assigned'
                    ? 'text-[#C08A3E] border-[#C08A3E]'
                    : isDark
                    ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                Assigned to Me ({assignedComplaints.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab('department_pool')}
                className={`text-xs font-heading font-semibold transition-colors cursor-pointer pb-1 border-b ${
                  activeSubTab === 'department_pool'
                    ? 'text-[#C08A3E] border-[#C08A3E]'
                    : isDark
                    ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                {staffDept} Pool ({departmentPoolComplaints.length})
              </button>
            </div>

            {/* Search Input */}
            <div
              className={`relative sm:w-64 border rounded-lg overflow-hidden transition-colors ${
                isDark
                  ? 'bg-[#131316] border-[#232327]'
                  : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8B8B92]" />
              <input
                type="text"
                placeholder="Search room, student, task..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent outline-none"
              />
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
                  {searchQuery
                    ? 'No matching tickets found'
                    : activeSubTab === 'assigned'
                    ? 'No active tasks currently assigned to you'
                    : `No unassigned tickets in the ${staffDept} pool`}
                </h4>
                <p
                  className={`text-xs mt-1 max-w-sm mx-auto ${
                    isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
                  }`}
                >
                  {activeSubTab === 'assigned'
                    ? `Check the ${staffDept} pool above to claim incoming student reports.`
                    : 'Great job! All reported issues in your department are assigned or resolved.'}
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
                      <ComplaintCard key={item.id} complaint={item} userRole="staff" />
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Mess Menu */}
      {activeTab === 'mess' && <StaffMessView />}

      {/* Tab 3: Notices */}
      {activeTab === 'notices' && <NoticesView userRole="staff" />}

      {/* Tab 4: Lost & Found */}
      {activeTab === 'lostfound' && <LostFoundView userRole="staff" />}

      {/* Tab 5: Laundry */}
      {activeTab === 'laundry' && <StaffLaundryView />}

      {/* Tab 6: Housekeeping */}
      {activeTab === 'housekeeping' && <StaffHousekeepingView />}
    </div>
  );
};
