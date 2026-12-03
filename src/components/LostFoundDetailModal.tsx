import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  User,
  PhoneCall,
  Mail,
  CheckCircle2,
  Trash2,
  HelpCircle,
  Sparkles,
  DoorOpen,
  Tag,
} from 'lucide-react';
import { markLostFoundItemClaimed, deleteLostFoundItem } from '../services/lostFoundService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LostFoundItem } from '../types';

interface Props {
  item: LostFoundItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: () => void;
}

export const LostFoundDetailModal: React.FC<Props> = ({
  item,
  isOpen,
  onClose,
  onUpdated,
}) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();

  const [isUpdating, setIsUpdating] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!isOpen || !item) return null;

  const isAuthor = currentUser?.uid === item.userId;
  const isAdmin = userProfile?.role === 'admin';
  const canDelete = isAuthor || isAdmin;
  const isResolved = item.status === 'Resolved';

  const handleMarkClaimed = async () => {
    setIsUpdating(true);
    try {
      await markLostFoundItemClaimed(item.id);
      onUpdated?.();
      onClose();
    } catch (err) {
      console.error('Failed to mark item claimed:', err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    setIsUpdating(true);
    try {
      await deleteLostFoundItem(item.id);
      onUpdated?.();
      onClose();
    } catch (err) {
      console.error('Failed to remove item:', err);
    } finally {
      setIsUpdating(false);
      setShowDeleteConfirm(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Not recorded';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div
        className={`w-full max-w-lg border rounded-2xl p-5 sm:p-6 relative max-h-[90vh] overflow-y-auto ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-3.5 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-1 ${
                item.type === 'Lost'
                  ? isDark
                    ? 'bg-[#0A0A0C] text-[#F5F5F5] border border-[#232327]'
                    : 'bg-[#111113] text-white border border-[#111113]'
                  : 'bg-[#C08A3E] text-[#0A0A0C] border border-[#C08A3E]'
              }`}
            >
              {item.type === 'Lost' ? <HelpCircle className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{item.type === 'Lost' ? 'Lost Item' : 'Found Item'}</span>
            </span>

            {isResolved && (
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono-data font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Claimed</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
              isDark
                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-4 pt-3.5">
          {/* Photo */}
          {item.photoUrl ? (
            <div className={`rounded-xl overflow-hidden border bg-black/10 dark:bg-black/30 max-h-64 flex items-center justify-center ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}>
              <img
                src={item.photoUrl}
                alt={item.title}
                className="max-h-64 w-full object-contain"
              />
            </div>
          ) : (
            <div
              className={`rounded-xl p-5 text-center border ${
                isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
              }`}
            >
              <Tag className="w-8 h-8 mx-auto text-[#8B8B92] opacity-60 mb-1" />
              <span className="text-xs text-[#8B8B92]">No photo provided</span>
            </div>
          )}

          {/* Title & Category */}
          <div>
            <div className="flex items-center gap-2 mb-1 text-xs text-[#8B8B92]">
              <span className="font-heading font-semibold uppercase tracking-wider">
                {item.category}
              </span>
              <span>·</span>
              <span className="font-mono-data text-[11px]">Posted {formatDate(item.createdAt)}</span>
            </div>
            <h2 className="font-heading text-xl font-semibold tracking-tight">{item.title}</h2>
          </div>

          {/* Description */}
          {item.description && (
            <div
              className={`p-3 rounded-xl border text-xs leading-relaxed ${
                isDark ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]' : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
              }`}
            >
              {item.description}
            </div>
          )}

          {/* Quick Info Grid: Date & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <Calendar className="w-4 h-4 text-[#C08A3E] shrink-0" />
              <div>
                <span className="text-[10px] uppercase font-heading font-semibold text-[#8B8B92] block">
                  Date {item.type === 'Lost' ? 'Lost' : 'Found'}
                </span>
                <span className="font-mono-data font-semibold">{formatDate(item.date)}</span>
              </div>
            </div>

            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <MapPin className="w-4 h-4 text-[#C08A3E] shrink-0" />
              <div className="truncate">
                <span className="text-[10px] uppercase font-heading font-semibold text-[#8B8B92] block">
                  Location
                </span>
                <span className="font-semibold truncate block">{item.location}</span>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div
            className={`p-3.5 rounded-xl border space-y-2 text-xs ${
              isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
            }`}
          >
            <span className="text-[10px] font-heading font-semibold text-[#8B8B92] uppercase tracking-wider block">
              Reported By
            </span>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#8B8B92]" />
                <span className="font-semibold">{item.userName}</span>
              </div>

              {item.userRoom && (
                <div className="flex items-center gap-1 font-mono-data text-[11px] text-[#C08A3E]">
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>Room {item.userRoom}</span>
                </div>
              )}
            </div>

            <div className={`flex flex-wrap items-center gap-2 pt-1 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
              {item.userPhone && (
                <a
                  href={`tel:${item.userPhone}`}
                  className="px-3 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Call {item.userPhone}</span>
                </a>
              )}

              {item.userEmail && (
                <a
                  href={`mailto:${item.userEmail}?subject=Regarding ${encodeURIComponent(item.title)} on Lost & Found`}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors ${
                    isDark
                      ? 'border-[#232327] bg-[#131316] text-[#F5F5F5]'
                      : 'border-[#E4E4E7] bg-white text-[#111113]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-[#8B8B92]" />
                  <span>Email Resident</span>
                </a>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="pt-2 flex items-center justify-between gap-3">
            {isAuthor && !isResolved && (
              <button
                type="button"
                onClick={handleMarkClaimed}
                disabled={isUpdating}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-heading font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Claimed / Returned</span>
              </button>
            )}

            {canDelete && (
              <div className="ml-auto">
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="py-2 px-3 rounded-lg text-xs font-heading font-semibold text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer transition-colors"
                  >
                    Delete Post
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#8B8B92]">Confirm delete?</span>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-2 py-1 rounded text-xs text-[#8B8B92] hover:underline cursor-pointer"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isUpdating}
                      className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-heading font-semibold cursor-pointer"
                    >
                      Yes, delete
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
