import React, { useState, useRef } from 'react';
import {
  X,
  Zap,
  Droplet,
  Armchair,
  Sparkles,
  HelpCircle,
  Camera,
  AlertTriangle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { ComplaintCategory, ComplaintPriority } from '../types';
import { createComplaint } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SuccessFeedback } from './SuccessFeedback';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const CATEGORIES: { id: ComplaintCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'Electrical', label: 'Electrical', icon: Zap },
  { id: 'Plumbing', label: 'Plumbing', icon: Droplet },
  { id: 'Furniture', label: 'Furniture', icon: Armchair },
  { id: 'Cleaning', label: 'Cleaning', icon: Sparkles },
  { id: 'Other', label: 'Other', icon: HelpCircle },
];

const PRIORITIES: { id: ComplaintPriority; label: string; dotColor: string }[] = [
  { id: 'Low', label: 'Low', dotColor: 'bg-[#6B7280]' },
  { id: 'Medium', label: 'Medium', dotColor: 'bg-[#6B7280]' },
  { id: 'High', label: 'High', dotColor: 'bg-[#C08A3E]' },
  { id: 'Urgent', label: 'Urgent', dotColor: 'bg-[#C08A3E]' },
];

export const ReportIssueModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const [category, setCategory] = useState<ComplaintCategory>('Electrical');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roomNumber, setRoomNumber] = useState(userProfile?.roomNumber || '');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Compress image before saving to base64
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('Please select an image smaller than 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.7);
          setPhotoPreview(compressed);
          setError('');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!title.trim() || !description.trim() || !roomNumber.trim()) {
      setError('Please complete all required fields.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await createComplaint({
        studentId: currentUser.uid,
        studentName: userProfile?.displayName || currentUser.displayName || 'Student Resident',
        studentEmail: currentUser.email || '',
        roomNumber: roomNumber.trim(),
        category,
        title: title.trim(),
        description: description.trim(),
        photoUrl: photoPreview || undefined,
        priority,
      });

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
        if (onSuccess) onSuccess();
      }, 1200);
    } catch (err: any) {
      console.error('Failed to submit complaint:', err);
      setError('Could not submit complaint. Please check connection.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div
        className={`w-full max-w-xl border rounded-2xl p-6 shadow-2xl relative my-8 transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between pb-4 border-b ${
            isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
          }`}
        >
          <div>
            <h3 className={`text-xl font-heading font-semibold tracking-tight ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
              Report a Maintenance Issue
            </h3>
            <p className="text-xs mt-0.5 text-[#8B8B92] dark:text-[#8B8B92]">
              Submit a maintenance request to the hostel staff & warden
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <SuccessFeedback
            title="Issue Reported"
            message="Your maintenance request has been submitted to staff & warden."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-4">
            {error && (
              <div className="p-3 rounded-lg bg-[#C08A3E]/10 border border-[#C08A3E]/40 text-[#C08A3E] text-xs flex items-center gap-2 font-mono-data">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Category selection */}
            <div>
              <label className="block text-xs font-heading font-semibold uppercase tracking-wider mb-2 text-[#8B8B92]">
                Category
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#C08A3E] bg-[#C08A3E]/15 text-[#C08A3E] font-semibold'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-xs font-heading font-semibold">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Room Number & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                  Room / Location
                </label>
                <input
                  type="text"
                  required
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. Block B - 304"
                  className={`w-full px-3.5 py-2 rounded-lg border text-xs font-mono-data focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                  Urgency / Priority
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPriority(p.id)}
                      className={`py-2 px-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        priority === p.id
                          ? 'border-[#C08A3E] bg-[#C08A3E] text-[#0A0A0C]'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${p.dotColor}`} />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Issue Summary
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Washbasin tap leaking, bathroom geyser cold"
                maxLength={100}
                className={`w-full px-3.5 py-2 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Detailed Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe when the issue began, exact location inside the room, or precautions..."
                className={`w-full px-3.5 py-2 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] resize-none ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Photo upload */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Attach Photo (Optional)
              </label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />

              {photoPreview ? (
                <div
                  className={`relative rounded-xl overflow-hidden border max-h-48 group ${
                    isDark ? 'border-[#232327] bg-[#0A0A0C]' : 'border-[#E4E4E7] bg-[#FAFAFA]'
                  }`}
                >
                  <img
                    src={photoPreview}
                    alt="Issue preview"
                    className="w-full h-40 object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-[#131316] text-xs font-heading font-semibold text-white cursor-pointer"
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      className="px-3 py-1.5 rounded-lg bg-[#131316] text-xs font-heading font-semibold text-[#8B8B92] hover:text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-4 border border-dashed rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[#232327] bg-[#0A0A0C] text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-heading font-semibold">
                    <Camera className="w-4 h-4 text-[#C08A3E]" />
                    <span>Upload issue photo</span>
                  </div>
                  <span className="text-[11px] text-[#8B8B92]">
                    JPG or PNG up to 10MB
                  </span>
                </button>
              )}
            </div>

            {/* Submit button */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className={`px-4 py-2 rounded-lg text-xs font-heading font-semibold border cursor-pointer ${
                  isDark
                    ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-2 disabled:opacity-50 cursor-pointer transition-colors shadow-xs"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Report</span>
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
