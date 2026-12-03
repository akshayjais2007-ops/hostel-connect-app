import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Camera,
  MapPin,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { createLostFoundItem } from '../services/lostFoundService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LostFoundCategory, LostFoundType } from '../types';
import { SuccessFeedback } from './SuccessFeedback';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialType?: LostFoundType;
}

const CATEGORIES: LostFoundCategory[] = [
  'Electronics',
  'Clothing & Footwear',
  'Documents & IDs',
  'Keys & Wallets',
  'Books & Stationery',
  'Other',
];

export const PostLostFoundModal: React.FC<Props> = ({
  isOpen,
  onClose,
  initialType = 'Lost',
}) => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();

  const [type, setType] = useState<LostFoundType>(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<LostFoundCategory>('Electronics');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [roomNumber, setRoomNumber] = useState(userProfile?.roomNumber || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setType(initialType);
      setRoomNumber(userProfile?.roomNumber || '');
      setPhone(userProfile?.phone || '');
      setError('');
      setIsSuccess(false);
    }
  }, [isOpen, initialType, userProfile]);

  if (!isOpen) return null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError('Please choose an image smaller than 10MB.');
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
        ctx?.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
        setPhotoPreview(compressedBase64);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) {
      setError('Please provide an item title and location.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await createLostFoundItem({
        type,
        title: title.trim(),
        description: description.trim(),
        category,
        date,
        location: location.trim(),
        photoUrl: photoPreview || undefined,
        userId: currentUser?.uid || 'user-resident',
        userName: userProfile?.displayName || currentUser?.displayName || 'Resident',
        userEmail: currentUser?.email || undefined,
        userPhone: phone.trim() || undefined,
        userRoom: roomNumber.trim() || userProfile?.roomNumber || 'Hostel',
        userRole: userProfile?.role || 'student',
      });

      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      console.error('Failed to create Lost & Found post:', err);
      setError('Could not publish listing. Please check connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div
        className={`w-full max-w-lg border rounded-2xl p-5 sm:p-6 relative max-h-[90vh] overflow-y-auto ${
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
              {type === 'Lost' ? <HelpCircle className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-heading text-lg font-semibold">
                {type === 'Lost' ? 'Report Lost Item' : 'Report Found Article'}
              </h3>
              <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92]">
                Notify residents across the hostel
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
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <SuccessFeedback
            title="Listing Published"
            message={`Your ${type.toLowerCase()} item has been posted to the Lost & Found registry.`}
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 pt-3.5">
            {error && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  isDark
                    ? 'bg-[#0A0A0C] border-red-500/40 text-red-400'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Type Switcher */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 uppercase tracking-wider text-[#8B8B92]">
                Listing Type
              </label>
              <div
                className={`p-1 rounded-xl border flex gap-1 ${
                  isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setType('Lost')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    type === 'Lost'
                      ? 'bg-[#C08A3E] text-[#0A0A0C]'
                      : isDark
                      ? 'text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>I Lost Something</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('Found')}
                  className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-heading font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                    type === 'Found'
                      ? 'bg-emerald-600 text-white'
                      : isDark
                      ? 'text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>I Found Something</span>
                </button>
              </div>
            </div>

            {/* Photo Upload */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 uppercase tracking-wider text-[#8B8B92]">
                Item Photo (Optional)
              </label>
              {photoPreview ? (
                <div
                  className={`relative rounded-xl overflow-hidden border max-h-44 flex items-center justify-center ${
                    isDark ? 'border-[#232327] bg-[#0A0A0C]' : 'border-[#E4E4E7] bg-[#FAFAFA]'
                  }`}
                >
                  <img
                    src={photoPreview}
                    alt="Upload preview"
                    className="max-h-44 w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white cursor-pointer transition-colors"
                    title="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border border-dashed rounded-xl p-3.5 text-center cursor-pointer transition-colors ${
                    isDark
                      ? 'border-[#232327] hover:border-[#C08A3E] bg-[#0A0A0C]'
                      : 'border-[#E4E4E7] hover:border-[#C08A3E] bg-[#FAFAFA]'
                  }`}
                >
                  <Camera className="w-5 h-5 mx-auto mb-1 text-[#C08A3E]" />
                  <p className="text-xs font-heading font-semibold">Click to upload item photo</p>
                  <p className="text-[10px] text-[#8B8B92] mt-0.5">JPEG, PNG up to 10MB</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>

            {/* Item Name */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Item Name <span className="text-[#C08A3E]">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Blue HydroFlask, Casio fx-991EX..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
                required
              />
            </div>

            {/* Category & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LostFoundCategory)}
                  className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                  }`}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                  Date {type === 'Lost' ? 'Lost' : 'Found'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono-data focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                  }`}
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Where was it {type === 'Lost' ? 'lost' : 'found'}? <span className="text-[#C08A3E]">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#C08A3E] absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mess dining hall, Library 2nd floor..."
                  className={`w-full pl-9 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                  }`}
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                Short Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Distinctive marks, color, brand..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] resize-none ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                }`}
              />
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-heading font-semibold text-[#8B8B92] mb-1">
                  Your Room Number
                </label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. B-204"
                  className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono-data focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-heading font-semibold text-[#8B8B92] mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +1 555 0192"
                  className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono-data focus:outline-none focus:border-[#C08A3E] ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                  }`}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3.5 py-2 text-xs font-heading font-semibold text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Post Item</span>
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
