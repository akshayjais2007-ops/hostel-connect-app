import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Loader2,
  Trash2,
  DoorOpen,
  AlertCircle,
  Plus,
} from 'lucide-react';
import {
  subscribeToStudentHousekeeping,
  sendHousekeepingMessage,
  deleteHousekeepingMessage,
} from '../services/housekeepingService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { HousekeepingMessage, HousekeepingStatus } from '../types';
import { SuccessFeedback } from './SuccessFeedback';
import { AnimatedCounter } from './AnimatedCounter';

export const StudentHousekeepingView: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [studentMessages, setStudentMessages] = useState<HousekeepingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const roomNumber = userProfile?.roomNumber || 'Unknown Room';

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeToStudentHousekeeping(currentUser.uid, (data) => {
      setStudentMessages(data);
      setLoading(false);
    });
    return () => unsub();
  }, [currentUser]);

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: 'Request Cleaning',
      icon: <Plus className="w-3.5 h-3.5" />,
      onClick: () => {
        const input = document.getElementById('housekeeping-message-input');
        if (input) input.focus();
      },
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction]);

  const pendingCount = useMemo(
    () => studentMessages.filter((m) => m.status !== 'Done').length,
    [studentMessages]
  );
  const doneCount = useMemo(
    () => studentMessages.filter((m) => m.status === 'Done').length,
    [studentMessages]
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !currentUser) return;

    setIsSending(true);
    setErrorMsg('');

    try {
      await sendHousekeepingMessage({
        studentId: currentUser.uid,
        studentName: userProfile?.displayName || currentUser.displayName || 'Resident',
        studentRoom: roomNumber,
        studentPhone: userProfile?.phone,
        message: messageText.trim(),
      });

      setMessageText('');
      setSentSuccess(true);
      setTimeout(() => setSentSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to send housekeeping message:', err);
      setErrorMsg('Failed to send request. Please check connection.');
    } finally {
      setIsSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHousekeepingMessage(id);
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  };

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

  const getStatusBadge = (status: HousekeepingStatus) => {
    switch (status) {
      case 'Done':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono-data uppercase border border-[#8B8B92]/40 text-[#8B8B92]">
            Done
          </span>
        );
      case 'Seen':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono-data uppercase bg-blue-500/20 text-blue-400">
            Seen
          </span>
        );
      case 'Sent':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-heading font-semibold uppercase bg-[#C08A3E] text-[#0A0A0C]">
            Sent
          </span>
        );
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
          <div className="flex items-center gap-1.5 text-xs text-[#8B8B92] mb-1">
            <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
            <span>
              Room <strong className="font-mono-data text-[#111113] dark:text-[#F5F5F5]">{roomNumber}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Room Housekeeping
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
                  <AnimatedCounter value={pendingCount} />
                </strong>{' '}
                Pending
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
                  <AnimatedCounter value={doneCount} />
                </strong>{' '}
                Completed
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lightweight Fast Message Box */}
      <div
        className={`p-4 sm:p-5 rounded-xl border transition-colors ${
          isDark ? 'bg-[#131316] border-[#232327]' : 'bg-white border-[#E4E4E7]'
        }`}
      >
        <h2
          className={`text-sm font-heading font-semibold mb-1 ${
            isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
          }`}
        >
          Send a Quick Request
        </h2>
        <p className="text-xs text-[#8B8B92] mb-3">
          Type your message and tap Send. Direct alert sent to hostel floor staff.
        </p>

        <AnimatePresence>
          {sentSuccess && (
            <div className="mb-3">
              <SuccessFeedback
                inline
                title="Request Sent"
                message="Housekeeping staff on your floor have been notified."
              />
            </div>
          )}
        </AnimatePresence>

        {errorMsg && (
          <div className="p-2.5 mb-3 rounded-lg bg-red-600/10 border border-red-500/30 text-red-500 text-xs flex items-center gap-2 font-mono-data">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="space-y-3">
          <div>
            <textarea
              id="housekeeping-message-input"
              rows={3}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="e.g. Please clear trash bin in Room B-204, or need broom & mop..."
              className={`w-full p-3 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] resize-none transition-colors ${
                isDark
                  ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                  : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#6B6B72]'
              }`}
            />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 text-xs text-[#8B8B92]">
              <span>Sending as:</span>
              <span className="font-heading font-semibold text-[#111113] dark:text-[#F5F5F5]">
                {userProfile?.displayName || 'Resident'}
              </span>
              <span className="font-mono-data text-[#C08A3E]">
                (Room {roomNumber})
              </span>
            </div>

            <button
              type="submit"
              disabled={isSending || !messageText.trim()}
              className="py-1.5 px-4 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Request</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* List of Past Requests */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            className={`text-sm font-heading font-semibold ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            Past Requests
          </h2>
          <span className="text-xs text-[#8B8B92] font-mono-data">
            {studentMessages.length} total
          </span>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className={`p-3.5 rounded-xl border animate-pulse space-y-2 ${
                  isDark ? 'bg-[#131316]/50 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
                }`}
              >
                <div className={`w-28 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
                <div className={`w-3/4 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              </div>
            ))}
          </div>
        ) : studentMessages.length === 0 ? (
          <div
            className={`p-6 text-center rounded-xl border border-dashed ${
              isDark
                ? 'bg-[#131316]/50 border-[#232327] text-[#8B8B92]'
                : 'bg-white/50 border-[#E4E4E7] text-[#6B6B72]'
            }`}
          >
            <p className="text-xs font-heading font-semibold">No past housekeeping requests</p>
            <p className="text-[11px] text-[#8B8B92] mt-0.5">
              Messages you send will appear here with live updates as staff attend to them.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {studentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  msg.status === 'Done'
                    ? isDark
                      ? 'bg-[#131316]/40 border-[#232327]/60 opacity-60'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-60'
                    : isDark
                    ? 'bg-[#131316] border-[#232327]'
                    : 'bg-white border-[#E4E4E7]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {getStatusBadge(msg.status)}
                      <span className="text-xs text-[#8B8B92] font-mono-data">
                        · {formatTimestamp(msg.createdAt)}
                      </span>
                    </div>

                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                      }`}
                    >
                      {msg.message}
                    </p>

                    {msg.handledBy && (
                      <p className="text-[11px] text-[#8B8B92] pt-0.5">
                        Attended by: <span className="font-semibold text-[#111113] dark:text-[#F5F5F5]">{msg.handledBy}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    title="Remove from history"
                    className="p-1.5 rounded-lg text-[#8B8B92] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
