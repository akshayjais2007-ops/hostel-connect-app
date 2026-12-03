import React, { useState } from 'react';
import { Building2, X, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentHostelName: string;
  onSave: (newName: string) => void;
}

export const HostelSettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentHostelName,
  onSave,
}) => {
  const { isDark } = useTheme();

  const cleanInitialName = (currentHostelName || 'Horizon Hostel')
    .replace(/\s*\+\s*\d+\s*/g, ' ')
    .replace(/\s+Connect$/i, '')
    .trim() || 'Horizon Hostel';

  const [name, setName] = useState(cleanInitialName);

  React.useEffect(() => {
    if (isOpen) {
      setName(cleanInitialName);
    }
  }, [isOpen, cleanInitialName]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized = name
      .replace(/\s*\+\s*\d+\s*/g, ' ')
      .replace(/\s+Connect$/i, '')
      .trim();
    if (sanitized) {
      onSave(sanitized);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        className={`w-full max-w-md border rounded-2xl p-6 shadow-2xl relative transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                Hostel Identification
              </h3>
              <p className="text-xs text-[#8B8B92]">
                Update hostel name
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              isDark ? 'text-[#8B8B92] hover:text-[#F5F5F5]' : 'text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label className="block text-xs font-heading font-semibold mb-1.5 uppercase tracking-wider text-[#8B8B92]">
              Hostel Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Horizon Hostel, North Block A"
              className={`w-full px-3.5 py-2.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                isDark
                  ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                  : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
              }`}
            />
            <p className="text-[11px] mt-1 text-[#8B8B92]">
              Updates title across the application header and notifications.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 text-xs font-heading font-semibold cursor-pointer ${
                isDark ? 'text-[#8B8B92] hover:text-[#F5F5F5]' : 'text-[#6B6B72] hover:text-[#111113]'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Name</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
