import React from 'react';
import {
  MapPin,
  Calendar,
  CheckCircle2,
  Trash2,
  HelpCircle,
  Sparkles,
  Tag,
  DoorOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LostFoundItem } from '../types';

interface Props {
  item: LostFoundItem;
  onClick: () => void;
  onMarkClaimed: (e: React.MouseEvent) => void;
  onRemove: (e: React.MouseEvent) => void;
}

export const LostFoundCard: React.FC<Props> = ({
  item,
  onClick,
  onMarkClaimed,
  onRemove,
}) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();

  const isAuthor = currentUser?.uid === item.userId;
  const isAdmin = userProfile?.role === 'admin';
  const isResolved = item.status === 'Resolved';

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      onClick={onClick}
      className={`relative rounded-xl border transition-colors cursor-pointer overflow-hidden flex flex-col justify-between ${
        isResolved
          ? isDark
            ? 'bg-[#131316]/50 border-[#232327] opacity-70'
            : 'bg-[#FAFAFA] border-[#E4E4E7] opacity-75'
          : isDark
          ? 'bg-[#131316] border-[#232327] hover:border-[#8B8B92]'
          : 'bg-white border-[#E4E4E7] hover:border-[#8B8B92]'
      }`}
    >
      <div>
        {/* Photo Container */}
        <div className="relative aspect-4/3 w-full overflow-hidden bg-black/10 dark:bg-black/40 flex items-center justify-center">
          {item.photoUrl ? (
            <img
              src={item.photoUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-[#8B8B92] dark:text-[#8B8B92]">
              <Tag className="w-8 h-8 mb-1.5 opacity-50" />
              <span className="text-[11px] font-heading font-semibold">{item.category}</span>
            </div>
          )}

          {/* Top Badges */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-1 ${
                item.type === 'Lost'
                  ? isDark
                    ? 'bg-[#0A0A0C]/90 text-[#F5F5F5] border border-[#232327]'
                    : 'bg-[#111113] text-white border border-[#111113]'
                  : 'bg-[#C08A3E] text-[#0A0A0C] border border-[#C08A3E]'
              }`}
            >
              {item.type === 'Lost' ? (
                <HelpCircle className="w-3 h-3" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>{item.type}</span>
            </span>

            {isResolved && (
              <span className="px-2 py-0.5 rounded-lg text-[11px] font-mono-data font-semibold bg-[#0A0A0C]/90 text-emerald-400 border border-emerald-600/40 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>Claimed</span>
              </span>
            )}
          </div>

          {/* Category */}
          <div className="absolute top-2.5 right-2.5">
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-mono-data font-semibold uppercase tracking-wider bg-black/70 text-white border border-white/10">
              {item.category}
            </span>
          </div>
        </div>

        {/* Card Content */}
        <div className="p-4 space-y-2">
          <h3
            className={`font-heading text-base font-semibold leading-snug line-clamp-1 ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            {item.title}
          </h3>

          {item.description && (
            <p className={`text-xs line-clamp-2 leading-relaxed ${isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'}`}>
              {item.description}
            </p>
          )}

          {/* Date & Location */}
          <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5 ${isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'}`}>
            <div className="flex items-center gap-1 font-mono-data text-[11px]">
              <Calendar className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span>{formatDate(item.date)}</span>
            </div>

            <div className="flex items-center gap-1 truncate max-w-[170px]" title={item.location}>
              <MapPin className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span className="truncate">{item.location}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Poster Info & Actions */}
      <div
        className={`px-4 py-2.5 border-t flex items-center justify-between gap-2 text-xs transition-colors ${
          isDark ? 'border-[#232327] bg-[#0A0A0C]/40 text-[#8B8B92]' : 'border-[#E4E4E7] bg-[#FAFAFA]/80 text-[#6B6B72]'
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          <span className={`font-semibold truncate ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
            {item.userName}
          </span>
          <span>·</span>
          <span className="truncate flex items-center gap-1 font-mono-data text-[11px]">
            <DoorOpen className="w-3 h-3 text-[#C08A3E] shrink-0" />
            <span>{item.userRoom || 'Hostel'}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {isAuthor && !isResolved && (
            <button
              type="button"
              onClick={onMarkClaimed}
              title="Mark as Claimed / Returned"
              className="p-1 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-600/30 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onRemove}
              title="Remove Post"
              className="p-1 rounded-lg text-[#8B8B92] hover:text-[#F5F5F5] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
