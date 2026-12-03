import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Eye,
  DoorOpen,
  User,
  PhoneCall,
  Search,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  subscribeToHousekeepingMessages,
  updateHousekeepingStatus,
  deleteHousekeepingMessage,
} from '../services/housekeepingService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { HousekeepingMessage, HousekeepingStatus } from '../types';

export const StaffHousekeepingView: React.FC = () => {
  const { userProfile, currentUser } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [messages, setMessages] = useState<HousekeepingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | HousekeepingStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: filter === 'All' ? 'Pending Cleaning' : 'All Requests',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      onClick: () => setFilter((prev) => (prev === 'All' ? 'Sent' : 'All')),
    });
    return () => setPrimaryAction(null);
  }, [filter, setPrimaryAction]);

  const staffName = userProfile?.displayName || currentUser?.displayName || 'Housekeeping Staff';

  useEffect(() => {
    const unsubscribe = subscribeToHousekeepingMessages((allMsgs) => {
      setMessages(allMsgs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleStatusChange = async (msgId: string, nextStatus: HousekeepingStatus) => {
    setUpdatingId(msgId);
    try {
      await updateHousekeepingStatus(msgId, nextStatus, staffName);
    } catch (err) {
      console.error('Failed to update housekeeping status:', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (msgId: string) => {
    try {
      await deleteHousekeepingMessage(msgId);
    } catch (err) {
      console.error('Failed to delete housekeeping message:', err);
    }
  };

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (filter !== 'All' && m.status !== filter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          m.message.toLowerCase().includes(q) ||
          m.studentName.toLowerCase().includes(q) ||
          m.studentRoom.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [messages, filter, searchQuery]);

  const sentCount = messages.filter((m) => m.status === 'Sent').length;
  const seenCount = messages.filter((m) => m.status === 'Seen').length;
  const doneCount = messages.filter((m) => m.status === 'Done').length;

  const formatTimestamp = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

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
            Hostel Operations · Room Cleaning Requests
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Housekeeping Queue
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
                  {sentCount}
                </strong>{' '}
                Unattended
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
                  {seenCount}
                </strong>{' '}
                Seen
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
                  {doneCount}
                </strong>{' '}
                Attended
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Filter Chips: Visually lighter row with text / underline */}
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-1 max-w-full">
          {(['All', 'Sent', 'Seen', 'Done'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`text-xs font-heading font-semibold whitespace-nowrap transition-colors cursor-pointer pb-1 border-b ${
                filter === st
                  ? 'text-[#C08A3E] border-[#C08A3E]'
                  : isDark
                  ? 'text-[#8B8B92] border-transparent hover:text-[#F5F5F5]'
                  : 'text-[#6B6B72] border-transparent hover:text-[#111113]'
              }`}
            >
              {st === 'All'
                ? `All (${messages.length})`
                : st === 'Sent'
                ? `Unread (${sentCount})`
                : st === 'Seen'
                ? `Seen (${seenCount})`
                : `Done (${doneCount})`}
            </button>
          ))}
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
            placeholder="Search room or message..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-transparent outline-none"
          />
        </div>
      </div>

      {/* Messages List (Newest First) */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-2 border-[#C08A3E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#8B8B92]">Loading housekeeping inbox...</p>
        </div>
      ) : filteredMessages.length === 0 ? (
        <div
          className={`p-12 text-center rounded-xl border border-dashed ${
            isDark
              ? 'bg-[#131316]/40 border-[#232327] text-[#8B8B92]'
              : 'bg-white/40 border-[#E4E4E7] text-[#6B6B72]'
          }`}
        >
          <h3
            className={`text-sm font-heading font-semibold ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            Queue Clear
          </h3>
          <p className="text-xs mt-1 max-w-sm mx-auto">
            {searchQuery || filter !== 'All'
              ? 'No requests match your current search.'
              : 'No pending housekeeping messages. All resident rooms attended.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMessages.map((msg) => {
            const isSent = msg.status === 'Sent';
            const isSeen = msg.status === 'Seen';
            const isDone = msg.status === 'Done';
            const isUpdating = updatingId === msg.id;

            return (
              <div
                key={msg.id}
                className={`p-4 sm:p-5 rounded-xl border transition-all ${
                  isDone
                    ? isDark
                      ? 'bg-[#131316]/50 border-[#232327]/60 opacity-60'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-60'
                    : isSeen
                    ? isDark
                      ? 'bg-[#131316] border-[#232327]'
                      : 'bg-white border-[#E4E4E7]'
                    : isDark
                    ? 'bg-[#131316] border-[#C08A3E]/60 shadow-xs'
                    : 'bg-white border-[#C08A3E]/70 shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Room, Student, Message */}
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded text-xs font-mono-data font-semibold border flex items-center gap-1.5 ${
                          isDark
                            ? 'bg-[#0A0A0C] text-[#F5F5F5] border-[#232327]'
                            : 'bg-[#FAFAFA] text-[#111113] border-[#E4E4E7]'
                        }`}
                      >
                        <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
                        <span>Room {msg.studentRoom}</span>
                      </span>

                      {isDone ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono-data uppercase border border-[#8B8B92]/40 text-[#8B8B92]">
                          Done
                        </span>
                      ) : isSeen ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono-data uppercase bg-blue-500/20 text-blue-400">
                          Seen
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-heading font-semibold uppercase bg-[#C08A3E] text-[#0A0A0C]">
                          New
                        </span>
                      )}

                      <span className="text-xs text-[#8B8B92] font-mono-data">
                        · {formatTimestamp(msg.createdAt)}
                      </span>
                    </div>

                    <p
                      className={`text-sm font-medium leading-relaxed ${
                        isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                      }`}
                    >
                      "{msg.message}"
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#8B8B92]">
                      <span className="flex items-center gap-1 text-[#111113] dark:text-[#F5F5F5] font-medium">
                        <User className="w-3 h-3 text-[#8B8B92]" />
                        <span>{msg.studentName}</span>
                      </span>
                      {msg.studentPhone && (
                        <a
                          href={`tel:${msg.studentPhone}`}
                          className="flex items-center gap-1 text-[#C08A3E] hover:underline font-mono-data"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>{msg.studentPhone}</span>
                        </a>
                      )}
                      {msg.handledBy && (
                        <span className="text-[#8B8B92]">
                          Attended by:{' '}
                          <span className="font-semibold text-[#111113] dark:text-[#F5F5F5]">
                            {msg.handledBy}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Quick Action Buttons */}
                  <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                    {isSent && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(msg.id, 'Seen')}
                        disabled={isUpdating}
                        className="py-1.5 px-3 rounded-lg border border-[#232327] bg-[#0A0A0C] hover:bg-[#131316] text-[#8B8B92] hover:text-[#F5F5F5] font-heading font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {isUpdating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#C08A3E]" />
                            <span>Mark Seen</span>
                          </>
                        )}
                      </button>
                    )}

                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(msg.id, 'Done')}
                        disabled={isUpdating}
                        className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        {isUpdating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Done</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(msg.id)}
                      title="Delete request"
                      className="p-1 rounded-lg text-[#8B8B92] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
