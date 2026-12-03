import React, { useState, useEffect } from 'react';
import {
  X,
  Megaphone,
  Pin,
  AlertTriangle,
  Send,
  CheckCircle2,
  Utensils,
  Wrench,
  Sparkles,
  GraduationCap,
  Bell,
  Check,
} from 'lucide-react';
import { HostelNotice, NoticeCategory, NoticePriority } from '../types';
import { createHostelNotice, updateHostelNotice } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialNotice?: HostelNotice | null;
  onSaved?: () => void;
}

const CATEGORIES: {
  id: NoticeCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'Mess', label: 'Mess', icon: Utensils },
  { id: 'Maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'Events', label: 'Events', icon: Sparkles },
  { id: 'Exams', label: 'Exams', icon: GraduationCap },
  { id: 'General', label: 'General', icon: Megaphone },
];

export const PostNoticeModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialNotice,
  onSaved,
}) => {
  const { userProfile } = useAuth();
  const { isDark } = useTheme();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('General');
  const [priority, setPriority] = useState<NoticePriority>('Normal');
  const [isPinned, setIsPinned] = useState(false);
  const [authorName, setAuthorName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const isEditMode = Boolean(initialNotice);

  useEffect(() => {
    if (isOpen) {
      if (initialNotice) {
        setTitle(initialNotice.title);
        setContent(initialNotice.content);
        setCategory(initialNotice.category);
        setPriority(initialNotice.priority || 'Normal');
        setIsPinned(Boolean(initialNotice.isPinned));
        setAuthorName(initialNotice.authorName || userProfile?.displayName || 'Hostel Warden Office');
      } else {
        setTitle('');
        setContent('');
        setCategory('General');
        setPriority('Normal');
        setIsPinned(false);
        setAuthorName(userProfile?.displayName || 'Hostel Warden Office');
      }
      setError('');
      setIsSuccess(false);
    }
  }, [isOpen, initialNotice, userProfile]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please provide both a title and notice content.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      if (isEditMode && initialNotice) {
        await updateHostelNotice(initialNotice.id, {
          title: title.trim(),
          content: content.trim(),
          category,
          priority,
          isPinned,
          authorName: authorName.trim() || 'Hostel Warden',
        });
      } else {
        await createHostelNotice({
          title: title.trim(),
          content: content.trim(),
          category,
          priority,
          isPinned,
          authorName: authorName.trim() || userProfile?.displayName || 'Hostel Warden',
        });
      }

      setIsSuccess(true);
      setTimeout(() => {
        if (onSaved) onSaved();
        onClose();
      }, 1000);
    } catch (err) {
      console.error('Failed to post notice:', err);
      setError('Could not publish notice. Please verify network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div
        className={`w-full max-w-xl border rounded-2xl p-5 sm:p-6 relative max-h-[90vh] overflow-y-auto ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        <div
          className={`flex items-center justify-between pb-3.5 border-b ${
            isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C08A3E]/10 text-[#C08A3E]">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3
                className={`font-heading text-lg font-semibold ${
                  isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                }`}
              >
                {isEditMode ? 'Edit Announcement' : 'Post Hostel Notice'}
              </h3>
              <p className="text-xs text-[#8B8B92]">
                Broadcast official updates to residents and staff
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
              isDark
                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
            }`}
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4
              className={`font-heading text-xl font-semibold mb-1 ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              {isEditMode ? 'Notice Updated!' : 'Notice Broadcasted!'}
            </h4>
            <p className="text-xs text-[#8B8B92]">
              Changes are synced live across student, staff, and warden portals.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-3.5">
            {error && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-[#C08A3E] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Category selection */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1.5 uppercase tracking-wider text-[#8B8B92]">
                Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#C08A3E] text-[#0A0A0C] border-[#C08A3E] font-heading font-semibold'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="text-[11px] font-heading">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Notice Title <span className="text-[#C08A3E]">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Overhead Tank Cleaning & Water Supply Schedule"
                maxLength={120}
                className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[#C08A3E] ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Content / Body */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Announcement Body <span className="text-[#C08A3E]">*</span>
              </label>
              <textarea
                required
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write instructions, timing, affected blocks, or contact details..."
                className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[#C08A3E] resize-none ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Priority and Pinning Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-heading font-semibold mb-1 uppercase tracking-wider text-[#8B8B92]">
                  Priority
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriority('Normal')}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      priority === 'Normal'
                        ? 'bg-[#C08A3E] text-[#0A0A0C] border-[#C08A3E]'
                        : isDark
                        ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                        : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Normal</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPriority('Urgent')}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      priority === 'Urgent'
                        ? 'bg-[#0A0A0C] text-[#C08A3E] border-2 border-[#C08A3E]'
                        : isDark
                        ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                        : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#C08A3E]" />
                    <span>Urgent</span>
                  </button>
                </div>
              </div>

              {/* Pin to top toggle */}
              <div>
                <label className="block text-xs font-heading font-semibold mb-1 uppercase tracking-wider text-[#8B8B92]">
                  Pin to Top
                </label>
                <button
                  type="button"
                  onClick={() => setIsPinned(!isPinned)}
                  className={`w-full py-1.5 px-3 rounded-lg border text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                    isPinned
                      ? 'bg-[#0A0A0C] text-[#C08A3E] border-2 border-[#C08A3E]'
                      : isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Pin className={`w-3.5 h-3.5 ${isPinned ? 'text-[#C08A3E]' : ''}`} />
                    <span>{isPinned ? 'Pinned to top' : 'Standard placement'}</span>
                  </div>
                  {isPinned && <Check className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Author */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Author Signature
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Chief Warden Office, Dining Committee"
                className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Action buttons */}
            <div
              className={`pt-3 border-t flex items-center justify-end gap-2.5 ${
                isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
              }`}
            >
              <button
                type="button"
                onClick={onClose}
                className={`px-3.5 py-2 text-xs font-heading font-semibold cursor-pointer ${
                  isDark ? 'text-[#8B8B92] hover:text-[#F5F5F5]' : 'text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-2 disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{isEditMode ? 'Save Changes' : 'Publish Notice'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
