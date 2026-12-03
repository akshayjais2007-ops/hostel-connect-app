import React from 'react';
import { Megaphone, X } from 'lucide-react';
import { NoticesView } from './NoticesView';
import { useTheme } from '../context/ThemeContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hostelName?: string;
}

export const NoticeBoardModal: React.FC<Props> = ({ isOpen, onClose, hostelName = 'Horizon Hostel' }) => {
  const { isDark } = useTheme();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div
        className={`w-full max-w-4xl border rounded-2xl p-5 sm:p-6 relative max-h-[90vh] flex flex-col my-auto ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        <div
          className={`flex items-center justify-between pb-4 border-b shrink-0 ${
            isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#C08A3E]/10 text-[#C08A3E] border border-[#C08A3E]/20">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3
                className={`font-heading text-lg sm:text-xl font-semibold ${
                  isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                }`}
              >
                {hostelName} Notice Board
              </h3>
              <p className="text-xs text-[#8B8B92]">
                Live official announcements & campus broadcasts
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
            aria-label="Close notice board"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Notices View Container */}
        <div className="overflow-y-auto flex-1 mt-4 pr-1">
          <NoticesView hideHeader={true} />
        </div>
      </div>
    </div>
  );
};
