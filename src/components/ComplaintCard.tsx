import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap,
  Droplet,
  Armchair,
  Sparkles,
  HelpCircle,
  DoorOpen,
  User,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  Clock,
  Shield,
  Trash2,
} from 'lucide-react';
import { Complaint, ComplaintCategory, ComplaintStatus, UserRole } from '../types';
import { StatusTimeline } from './StatusTimeline';
import { updateComplaintStatus, deleteComplaint } from '../services/complaintService';
import { useTheme } from '../context/ThemeContext';

interface ComplaintCardProps {
  complaint: Complaint;
  userRole: UserRole;
  currentUserId?: string;
  onOpenAssignModal?: (complaint: Complaint) => void;
}

const CATEGORY_CONFIG: Record<
  ComplaintCategory,
  { icon: React.ComponentType<{ className?: string }>; bg: string; text: string; border: string }
> = {
  Electrical: { icon: Zap, bg: 'bg-[#C08A3E]/10', text: 'text-[#C08A3E]', border: 'border-[#C08A3E]/30' },
  Plumbing: { icon: Droplet, bg: 'bg-cyan-500/10', text: 'text-cyan-600 dark:text-cyan-400', border: 'border-cyan-500/30' },
  Furniture: { icon: Armchair, bg: 'bg-amber-600/10', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-600/30' },
  Cleaning: { icon: Sparkles, bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' },
  Other: { icon: HelpCircle, bg: 'bg-slate-500/10', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/30' },
};

export const ComplaintCard: React.FC<ComplaintCardProps> = ({
  complaint,
  userRole,
  onOpenAssignModal,
}) => {
  const { isDark } = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [showStatusNoteInput, setShowStatusNoteInput] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ComplaintStatus | null>(null);

  // Purposeful motion: soft flash of accent color when status changes in real-time
  const prevStatusRef = useRef(complaint.status);
  const [hasStatusChanged, setHasStatusChanged] = useState(false);

  useEffect(() => {
    if (prevStatusRef.current !== complaint.status) {
      prevStatusRef.current = complaint.status;
      setHasStatusChanged(true);
      const timer = setTimeout(() => setHasStatusChanged(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [complaint.status]);

  const cat = CATEGORY_CONFIG[complaint.category] || CATEGORY_CONFIG.Other;
  const CategoryIcon = cat.icon;
  const isResolved = complaint.status === 'Resolved';
  const isUrgent = complaint.priority === 'Urgent';
  const isHigh = complaint.priority === 'High';

  const handleStatusChange = async (nextStatus: ComplaintStatus) => {
    setIsUpdatingStatus(true);
    try {
      await updateComplaintStatus(
        complaint.id,
        nextStatus,
        complaint.studentId,
        complaint.title,
        statusNote.trim() || undefined,
        complaint.assignedStaffName
      );
      setShowStatusNoteInput(false);
      setStatusNote('');
      setTargetStatus(null);
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to cancel and delete this complaint?')) {
      try {
        await deleteComplaint(complaint.id);
      } catch (err) {
        console.error('Failed to delete complaint:', err);
      }
    }
  };

  return (
    <div
      className={`transition-colors relative overflow-hidden ${
        hasStatusChanged ? 'animate-highlight-flash' : ''
      } ${
        !isResolved
          ? isDark
            ? `rounded-xl border border-[#232327] bg-[#131316] shadow-xs ${
                isUrgent ? 'border-l-4 border-l-[#C08A3E]' : isHigh ? 'border-l-2 border-l-[#C08A3E]' : ''
              }`
            : `rounded-xl border border-[#E4E4E7] bg-white shadow-xs ${
                isUrgent ? 'border-l-4 border-l-[#C08A3E]' : isHigh ? 'border-l-2 border-l-[#C08A3E]' : ''
              }`
          : isDark
          ? 'rounded-xl border border-[#232327]/60 bg-[#131316]/50 opacity-80 shadow-none'
          : 'rounded-xl border border-[#E4E4E7]/60 bg-[#FAFAFA] opacity-80 shadow-none'
      } p-4 sm:p-5`}
    >
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg border shrink-0 ${cat.bg} ${cat.border} ${cat.text}`}>
            <CategoryIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#8B8B92] dark:text-[#8B8B92] uppercase tracking-wider">
                {complaint.category}
              </span>
              <span className="text-[#8B8B92]">·</span>
              <span
                className={`font-semibold ${
                  isUrgent
                    ? 'text-[#C08A3E] font-bold uppercase tracking-wider'
                    : 'text-[#8B8B92]'
                }`}
              >
                {complaint.priority} Priority
              </span>
            </div>
            <h4
              className={`font-heading text-sm sm:text-base font-semibold tracking-tight mt-0.5 line-clamp-1 ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              {complaint.title}
            </h4>
          </div>
        </div>

        {/* Animated Status badge */}
        <motion.div
          key={complaint.status}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 350, damping: 20 }}
          className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-heading font-semibold border flex items-center gap-1.5 ${
            complaint.status === 'Resolved'
              ? isDark
                ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40'
                : 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : complaint.status === 'In Progress'
              ? isDark
                ? 'bg-blue-950/40 text-blue-300 border-blue-800/40'
                : 'bg-blue-50 text-blue-800 border-blue-300'
              : complaint.status === 'Assigned'
              ? isDark
                ? 'bg-purple-950/40 text-purple-300 border-purple-800/40'
                : 'bg-purple-50 text-purple-800 border-purple-300'
              : isDark
              ? 'bg-[#0A0A0C] text-[#C08A3E] border-[#C08A3E]/40'
              : 'bg-[#FAFAFA] text-[#C08A3E] border-[#C08A3E]/40'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              complaint.status === 'Resolved'
                ? 'bg-emerald-500'
                : complaint.status === 'In Progress'
                ? 'bg-blue-500'
                : complaint.status === 'Assigned'
                ? 'bg-purple-500'
                : 'bg-[#C08A3E]'
            }`}
          />
          <span>{complaint.status}</span>
        </motion.div>
      </div>

      {/* Description preview */}
      <p
        className={`text-xs mt-2.5 leading-relaxed line-clamp-2 ${
          isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
        }`}
      >
        {complaint.description}
      </p>

      {/* Status Timeline preview */}
      <div
        className={`mt-3 pt-3 border-t ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <StatusTimeline
          currentStatus={complaint.status}
          assignedStaffName={complaint.assignedStaffName}
          compact
        />
      </div>

      {/* Data Labels: Room Number, Resident, Timestamp with JetBrains Mono */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs text-[#8B8B92]">
        <span className="inline-flex items-center gap-1 font-mono-data text-[#111113] dark:text-[#F5F5F5]">
          <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
          <span>Room {complaint.roomNumber}</span>
        </span>

        {userRole !== 'student' && (
          <span className="inline-flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-[#8B8B92]" />
            <span>{complaint.studentName}</span>
          </span>
        )}

        {complaint.assignedStaffName && (
          <span className="inline-flex items-center gap-1 text-[#C08A3E]">
            <Shield className="w-3.5 h-3.5" />
            <span>Assigned: {complaint.assignedStaffName}</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1 ml-auto font-mono-data text-[11px]">
          <Clock className="w-3 h-3 text-[#8B8B92]" />
          <span>
            {new Date(complaint.createdAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </span>
      </div>

      {/* Photo thumbnail if uploaded */}
      {complaint.photoUrl && (
        <div className="mt-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPhotoOpen(true)}
            className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] hover:border-[#8B8B92]'
                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] hover:border-[#8B8B92]'
            }`}
          >
            <div className="w-4 h-4 rounded overflow-hidden shrink-0 border border-[#8B8B92]/40">
              <img src={complaint.photoUrl} alt="Thumbnail" className="w-full h-full object-cover" />
            </div>
            <span>View Attachment</span>
            <ExternalLink className="w-3 h-3 text-[#8B8B92]" />
          </button>
        </div>
      )}

      {/* Expandable Section Toggle */}
      <div
        className={`mt-3 pt-2.5 border-t flex items-center justify-between ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs flex items-center gap-1 font-heading font-semibold text-[#8B8B92] hover:text-[#111113] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
        >
          <span>{isExpanded ? 'Hide Details' : 'Timeline & Actions'}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {/* Quick action buttons according to role */}
        <div className="flex items-center gap-2">
          {userRole === 'admin' && (
            <button
              type="button"
              onClick={() => onOpenAssignModal && onOpenAssignModal(complaint)}
              className={`px-2.5 py-1 rounded-lg text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                isDark
                  ? 'bg-[#0A0A0C] hover:bg-[#131316] text-[#C08A3E] border-[#232327]'
                  : 'bg-[#FAFAFA] hover:bg-white text-[#C08A3E] border-[#E4E4E7]'
              }`}
            >
              <span>{complaint.assignedStaffId ? 'Reassign' : 'Assign Staff'}</span>
            </button>
          )}

          {userRole === 'staff' && (
            <div className="flex items-center gap-1.5">
              {complaint.status === 'Assigned' && (
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange('In Progress')}
                  className="px-2.5 py-1 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Clock className="w-3 h-3" />
                  <span>Start Work</span>
                </button>
              )}
              {complaint.status === 'In Progress' && (
                <button
                  type="button"
                  onClick={() => {
                    setTargetStatus('Resolved');
                    setShowStatusNoteInput(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Mark Resolved</span>
                </button>
              )}
            </div>
          )}

          {(userRole === 'admin' || (userRole === 'student' && complaint.status === 'Reported')) && (
            <button
              type="button"
              onClick={handleDelete}
              title="Delete complaint"
              className="p-1 rounded-lg text-[#8B8B92] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Expanded view */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className={`overflow-hidden mt-3 pt-3 border-t space-y-3 ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            <StatusTimeline
              currentStatus={complaint.status}
              assignedStaffName={complaint.assignedStaffName}
              staffNotes={complaint.staffNotes}
              createdAt={complaint.createdAt}
              resolvedAt={complaint.resolvedAt}
            />

            {(userRole === 'admin' || userRole === 'staff') && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7]'
                }`}
              >
                <div className="font-heading font-semibold mb-2 flex items-center justify-between text-[#8B8B92]">
                  <span>Override Status:</span>
                  {complaint.status === 'Resolved' && (
                    <span className="text-emerald-500 font-medium">Completed</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['Reported', 'Assigned', 'In Progress', 'Resolved'] as ComplaintStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={isUpdatingStatus || complaint.status === st}
                      onClick={() => {
                        if (st === 'Resolved') {
                          setTargetStatus('Resolved');
                          setShowStatusNoteInput(true);
                        } else {
                          handleStatusChange(st);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-heading font-semibold border transition-colors cursor-pointer ${
                        complaint.status === st
                          ? 'bg-[#C08A3E] text-[#0A0A0C] border-[#C08A3E]'
                          : isDark
                          ? 'bg-[#131316] text-[#8B8B92] border-[#232327] hover:text-[#F5F5F5]'
                          : 'bg-white text-[#6B6B72] border-[#E4E4E7] hover:text-[#111113]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal for staff note when resolving */}
      <AnimatePresence>
        {showStatusNoteInput && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div
              className={`w-full max-w-md border rounded-2xl p-6 ${
                isDark ? 'bg-[#131316] border-[#232327]' : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <h4
                className={`font-heading text-base font-semibold mb-1 ${
                  isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                }`}
              >
                Resolve Complaint #{complaint.roomNumber}
              </h4>
              <p className="text-xs mb-4 text-[#8B8B92]">
                Add an optional resolution summary for the student (e.g. replaced valve, repaired switch).
              </p>

              <textarea
                rows={3}
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Resolution note for student..."
                className={`w-full p-3 rounded-xl border text-xs focus:outline-none focus:border-[#C08A3E] resize-none ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#6B6B72]'
                }`}
              />

              <div className="flex items-center justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowStatusNoteInput(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-heading font-semibold text-[#8B8B92] hover:text-[#111113] dark:hover:text-[#F5F5F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() => handleStatusChange(targetStatus || 'Resolved')}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-semibold text-xs transition-colors cursor-pointer"
                >
                  {isUpdatingStatus ? 'Resolving...' : 'Confirm Resolution'}
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightbox Photo modal */}
      <AnimatePresence>
        {isPhotoOpen && complaint.photoUrl && (
          <div
            onClick={() => setIsPhotoOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm cursor-zoom-out"
          >
            <div
              className={`max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl border relative ${
                isDark ? 'border-[#232327] bg-[#0A0A0C]' : 'border-[#E4E4E7] bg-white'
              }`}
            >
              <img
                src={complaint.photoUrl}
                alt="Complaint Attachment"
                className="w-full h-auto object-contain max-h-[80vh]"
              />
              <div
                className={`p-3 flex items-center justify-between text-xs ${
                  isDark ? 'bg-[#131316] text-[#8B8B92]' : 'bg-[#FAFAFA] text-[#6B6B72]'
                }`}
              >
                <span className="font-mono-data">Room {complaint.roomNumber} - {complaint.title}</span>
                <span className="text-[#C08A3E] font-medium font-heading">Click to close</span>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
