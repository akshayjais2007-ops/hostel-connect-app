import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Megaphone,
  Pin,
  AlertTriangle,
  Utensils,
  Wrench,
  Sparkles,
  GraduationCap,
  Clock,
  Search,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCheck,
  Shield,
} from 'lucide-react';
import { HostelNotice, NoticeCategory, UserRole } from '../types';
import {
  subscribeToNotices,
  deleteHostelNotice,
  toggleNoticePin,
  getReadNoticeIds,
  markNoticeAsReadInStorage,
  markAllNoticesAsReadInStorage,
} from '../services/complaintService';
import { PostNoticeModal } from './PostNoticeModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { AnimatedCounter } from './AnimatedCounter';
import { NoticesSkeleton } from './SkeletonLoader';

interface Props {
  userRole?: UserRole;
  onNoticeReadChange?: (unreadCount: number) => void;
  onCreateNoticeClick?: () => void;
  hideHeader?: boolean;
}

const CATEGORY_ITEMS: {
  id: 'All' | NoticeCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'All', label: 'All', icon: Megaphone },
  { id: 'Mess', label: 'Mess', icon: Utensils },
  { id: 'Maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'Events', label: 'Events', icon: Sparkles },
  { id: 'Exams', label: 'Exams', icon: GraduationCap },
  { id: 'General', label: 'General', icon: Megaphone },
];

export const NoticesView: React.FC<Props> = ({
  userRole,
  onNoticeReadChange,
}) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const role = userRole || userProfile?.role || 'student';
  const isAdmin = role === 'admin' || role === 'staff';

  const [notices, setNotices] = useState<HostelNotice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | NoticeCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedNoticeId, setExpandedNoticeId] = useState<string | null>(null);

  // Read status tracking
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>(() => {
    return getReadNoticeIds(currentUser?.uid);
  });

  // Modals
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<HostelNotice | null>(null);

  // Subscribe to real-time notices from Firestore
  const [newlyArrivedIds, setNewlyArrivedIds] = useState<Set<string>>(new Set());
  const prevNoticeIdsRef = React.useRef<Set<string> | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToNotices((items) => {
      setNotices(items);
      setLoading(false);

      if (prevNoticeIdsRef.current !== null) {
        const fresh = items.filter((item) => !prevNoticeIdsRef.current!.has(item.id));
        if (fresh.length > 0) {
          const freshSet = new Set(fresh.map((i) => i.id));
          setNewlyArrivedIds((prev) => {
            const next = new Set(prev);
            freshSet.forEach((id) => next.add(id));
            return next;
          });
          // Remove highlight flash after 2s
          setTimeout(() => {
            setNewlyArrivedIds((prev) => {
              const next = new Set(prev);
              freshSet.forEach((id) => next.delete(id));
              return next;
            });
          }, 2000);
        }
      }

      prevNoticeIdsRef.current = new Set(items.map((i) => i.id));
    });
    return () => unsubscribe();
  }, []);

  // Update readNoticeIds if currentUser changes
  useEffect(() => {
    setReadNoticeIds(getReadNoticeIds(currentUser?.uid));
  }, [currentUser?.uid]);

  // Compute unread count and notify parent
  const unreadCount = useMemo(() => {
    const readSet = new Set(readNoticeIds);
    return notices.filter((n) => !readSet.has(n.id)).length;
  }, [notices, readNoticeIds]);

  const urgentCount = useMemo(
    () => notices.filter((n) => n.priority === 'Urgent').length,
    [notices]
  );

  useEffect(() => {
    if (onNoticeReadChange) {
      onNoticeReadChange(unreadCount);
    }
  }, [unreadCount, onNoticeReadChange]);

  // Register contextual action for top bar
  useEffect(() => {
    if (isAdmin) {
      setPrimaryAction({
        label: 'New Notice',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => {
          setEditingNotice(null);
          setIsPostModalOpen(true);
        },
      });
      return () => setPrimaryAction(null);
    }
  }, [isAdmin, setPrimaryAction]);

  const handleNoticeClick = (notice: HostelNotice) => {
    if (!readNoticeIds.includes(notice.id)) {
      const updated = markNoticeAsReadInStorage(currentUser?.uid, notice.id);
      setReadNoticeIds(updated);
    }
    setExpandedNoticeId((prev) => (prev === notice.id ? null : notice.id));
  };

  const handleMarkAllAsRead = () => {
    const allIds = notices.map((n) => n.id);
    const updated = markAllNoticesAsReadInStorage(currentUser?.uid, allIds);
    setReadNoticeIds(updated);
  };

  const handleTogglePin = async (e: React.MouseEvent, notice: HostelNotice) => {
    e.stopPropagation();
    try {
      await toggleNoticePin(notice.id, !notice.isPinned);
    } catch (err) {
      console.error('Failed to toggle pin:', err);
    }
  };

  const handleDelete = async (e: React.MouseEvent, notice: HostelNotice) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to delete the notice "${notice.title}"?`)) {
      try {
        await deleteHostelNotice(notice.id);
      } catch (err) {
        console.error('Failed to delete notice:', err);
      }
    }
  };

  const handleOpenEdit = (e: React.MouseEvent, notice: HostelNotice) => {
    e.stopPropagation();
    setEditingNotice(notice);
    setIsPostModalOpen(true);
  };

  // Sort notices: Pinned first, then urgent, then newest
  const sortedNotices = useMemo(() => {
    return [...notices].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      if (a.priority === 'Urgent' && b.priority !== 'Urgent') return -1;
      if (a.priority !== 'Urgent' && b.priority === 'Urgent') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [notices]);

  // Filter notices
  const filteredNotices = useMemo(() => {
    return sortedNotices.filter((n) => {
      const matchesCategory = selectedCategory === 'All' || n.category === selectedCategory;
      const matchesSearch =
        searchQuery.trim() === '' ||
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.authorName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [sortedNotices, selectedCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: notices.length };
    notices.forEach((n) => {
      counts[n.category] = (counts[n.category] || 0) + 1;
    });
    return counts;
  }, [notices]);

  return (
    <div className="space-y-6">
      {/* Header Row: Title + Small Inline Stat Chips */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <div>
          <div className="text-xs text-[#8B8B92] mb-1">
            Hostel Announcements · Administration
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Notices & Broadcasts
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
                  {notices.length}
                </strong>{' '}
                Total
              </span>

              {urgentCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                    isDark
                      ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                    <AnimatedCounter value={urgentCount} />
                  </strong>{' '}
                  Urgent
                </span>
              )}

              {unreadCount > 0 && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                    isDark
                      ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                    <AnimatedCounter value={unreadCount} />
                  </strong>{' '}
                  Unread
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5] hover:border-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113] hover:border-[#6B6B72]'
              }`}
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Mark all read</span>
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingNotice(null);
                setIsPostModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Notice</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Chips & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Filters: Visually lighter row with text / underline */}
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-1 max-w-full">
          {CATEGORY_ITEMS.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const count = categoryCounts[cat.id] || 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`text-xs font-heading font-semibold whitespace-nowrap transition-colors cursor-pointer pb-1 border-b ${
                  isSelected
                    ? 'text-[#C08A3E] border-[#C08A3E]'
                    : isDark
                    ? 'text-[#8B8B92] border-transparent hover:text-[#F5F5F5]'
                    : 'text-[#6B6B72] border-transparent hover:text-[#111113]'
                }`}
              >
                <span>{cat.label}</span>
                <span className="font-mono-data text-[10px] ml-1 opacity-75">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div
          className={`relative sm:w-60 border rounded-lg overflow-hidden transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327]'
              : 'bg-white border-[#E4E4E7]'
          }`}
        >
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8B8B92]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent outline-none"
          />
        </div>
      </div>

      {/* Notices Feed - Unboxed */}
      <div>
        {loading ? (
          <NoticesSkeleton count={4} />
        ) : filteredNotices.length === 0 ? (
          <div
            className={`py-16 px-4 text-center rounded-xl border border-dashed flex flex-col items-center justify-center ${
              isDark
                ? 'bg-[#131316]/40 border-[#232327]'
                : 'bg-white/40 border-[#E4E4E7]'
            }`}
          >
            <h3
              className={`font-heading text-sm font-semibold mb-1 ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              No Announcements Found
            </h3>
            <p className="text-xs max-w-sm text-[#8B8B92]">
              {searchQuery
                ? `No notices matched "${searchQuery}". Try clearing search.`
                : selectedCategory !== 'All'
                ? `No notices in the "${selectedCategory}" category currently.`
                : 'There are no active notices on the hostel board right now.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredNotices.map((notice) => {
              const isRead = readNoticeIds.includes(notice.id);
              const isUrgent = notice.priority === 'Urgent';
              const isPinned = Boolean(notice.isPinned);
              const isExpanded = expandedNoticeId === notice.id;
              const isNewlyArrived = newlyArrivedIds.has(notice.id);

              return (
                <motion.div
                  key={notice.id}
                  initial={isNewlyArrived ? { opacity: 0, y: -16 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  onClick={() => handleNoticeClick(notice)}
                  className={`transition-colors relative overflow-hidden cursor-pointer ${
                    isNewlyArrived ? 'animate-highlight-flash' : ''
                  } ${
                    isUrgent
                      ? isDark
                        ? 'rounded-xl border border-[#C08A3E] bg-[#131316] shadow-xs'
                        : 'rounded-xl border border-[#C08A3E] bg-white shadow-xs'
                      : isPinned
                      ? isDark
                        ? 'rounded-xl border border-[#8B8B92]/60 bg-[#131316]'
                        : 'rounded-xl border border-[#8B8B92]/40 bg-white'
                      : isDark
                      ? 'rounded-xl border border-[#232327] bg-[#131316]'
                      : 'rounded-xl border border-[#E4E4E7] bg-white'
                  } p-4 sm:p-5`}
                >
                  {/* Notice Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {isPinned && (
                        <span className="font-heading font-semibold text-[#C08A3E] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                          <Pin className="w-3.5 h-3.5 fill-current text-[#C08A3E]" />
                          <span>Pinned</span>
                        </span>
                      )}

                      {isUrgent && (
                        <span className="font-heading font-semibold text-[#C08A3E] flex items-center gap-1 uppercase tracking-wider text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#C08A3E]" />
                          <span>Urgent Notice</span>
                        </span>
                      )}

                      {(isPinned || isUrgent) && <span className="text-[#8B8B92]">·</span>}

                      <span className="font-heading font-semibold text-[#8B8B92] uppercase tracking-wider text-[11px]">
                        {notice.category}
                      </span>

                      {!isRead && (
                        <>
                          <span className="text-[#8B8B92]">·</span>
                          <span className="font-heading font-semibold text-[#C08A3E] text-[11px] uppercase tracking-wide">
                            New
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#8B8B92]">
                      <span className="flex items-center gap-1 font-mono-data text-[11px]">
                        <Clock className="w-3 h-3 text-[#8B8B92]" />
                        <span>
                          {new Date(notice.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </span>

                      {isAdmin && (
                        <div className="flex items-center gap-1 ml-2">
                          <button
                            type="button"
                            onClick={(e) => handleTogglePin(e, notice)}
                            title={isPinned ? 'Unpin from top' : 'Pin to top'}
                            className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                              isPinned
                                ? 'bg-[#C08A3E] text-[#0A0A0C] border-[#C08A3E]'
                                : isDark
                                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                            }`}
                          >
                            <Pin className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleOpenEdit(e, notice)}
                            title="Edit notice"
                            className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                              isDark
                                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                            }`}
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, notice)}
                            title="Delete notice"
                            className="p-1 rounded-lg text-[#8B8B92] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Notice Title */}
                  <h3
                    className={`font-heading text-sm sm:text-base font-semibold tracking-tight mt-1.5 ${
                      isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                    }`}
                  >
                    {notice.title}
                  </h3>

                  {/* Content */}
                  <div
                    className={`text-xs mt-1.5 leading-relaxed whitespace-pre-line ${
                      !isExpanded ? 'line-clamp-3' : ''
                    } ${isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'}`}
                  >
                    {notice.content}
                  </div>

                  {/* Card Footer: Author + Expand toggle */}
                  <div
                    className={`mt-3 pt-2 border-t flex items-center justify-between text-xs ${
                      isDark ? 'border-[#232327] text-[#8B8B92]' : 'border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
                      <span>
                        Issued by:{' '}
                        <span className={`font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                          {notice.authorName}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-1 font-heading font-semibold text-[#C08A3E] hover:text-[#AA7732] transition-colors">
                      <span>{isExpanded ? 'Show less' : 'Read full'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post / Edit Notice Modal */}
      <PostNoticeModal
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingNotice(null);
        }}
        initialNotice={editingNotice}
        onSaved={() => {
          setIsPostModalOpen(false);
          setEditingNotice(null);
        }}
      />
    </div>
  );
};
