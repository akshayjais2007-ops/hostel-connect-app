import React, { useState } from 'react';
import {
  GraduationCap,
  Wrench,
  ShieldCheck,
  Building2,
  CheckCircle2,
  ArrowRight,
  DoorOpen,
  Phone,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { UserRole } from '../types';

interface Props {
  isOpen: boolean;
  hostelName?: string;
  onClose?: () => void;
  allowCancel?: boolean;
}

export const RoleSelectionModal: React.FC<Props> = ({
  isOpen,
  hostelName = 'Horizon Hostel',
  onClose,
  allowCancel = false,
}) => {
  const { currentUser, saveUserProfile } = useAuth();
  const { isDark } = useTheme();
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [roomNumber, setRoomNumber] = useState('');
  const [department, setDepartment] = useState('Electrical');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedRole === 'student' && !roomNumber.trim()) {
      setError('Please enter your room number (e.g. Block B, Room 304)');
      return;
    }

    setIsSubmitting(true);
    try {
      await saveUserProfile(selectedRole, {
        roomNumber: selectedRole === 'student' ? roomNumber : undefined,
        department: selectedRole === 'staff' ? department : undefined,
        phone,
      });
      if (onClose) onClose();
    } catch (err: any) {
      console.error('Failed to save profile:', err);
      setError('Failed to save role. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const departments = [
    'Electrical',
    'Plumbing',
    'Furniture & Carpentry',
    'Cleaning & Housekeeping',
    'General Maintenance',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className={`w-full max-w-lg border rounded-2xl p-6 sm:p-7 relative ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        <div>
          <h2
            className={`font-heading text-2xl font-semibold tracking-tight ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            Choose your role
          </h2>
          <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92] mt-1 mb-5">
            Signed in as <span className="font-semibold text-current">{currentUser?.email}</span>. Configure your profile for {hostelName}.
          </p>

          {error && (
            <div
              className={`mb-4 p-3 rounded-xl border text-xs flex items-center gap-2 ${
                isDark
                  ? 'bg-[#0A0A0C] border-red-500/40 text-red-400'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role selection with Student visually primary */}
            <div className="space-y-2">
              <span className="text-[11px] font-heading font-semibold text-[#8B8B92] uppercase tracking-wider block">
                Select Your Role
              </span>

              {/* Student - Visually Primary Option (Larger, prominent) */}
              <button
                type="button"
                onClick={() => setSelectedRole('student')}
                className={`w-full p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  selectedRole === 'student'
                    ? isDark
                      ? 'bg-[#131316] border-[#C08A3E] text-[#F5F5F5] ring-1 ring-[#C08A3E]'
                      : 'bg-[#FAFAFA] border-[#C08A3E] text-[#111113] ring-1 ring-[#C08A3E]'
                    : isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:border-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:border-[#6B6B72]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl ${
                      selectedRole === 'student'
                        ? 'bg-[#C08A3E] text-[#0A0A0C]'
                        : isDark
                        ? 'bg-[#232327] text-[#8B8B92]'
                        : 'bg-[#E4E4E7] text-[#6B6B72]'
                    }`}
                  >
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-heading font-semibold text-sm ${selectedRole === 'student' ? (isDark ? 'text-[#F5F5F5]' : 'text-[#111113]') : ''}`}>
                        Student (Resident)
                      </span>
                      <span className="text-[10px] font-heading font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#C08A3E]/15 text-[#C08A3E]">
                        Primary
                      </span>
                    </div>
                    <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92] mt-0.5">
                      Submit maintenance requests, book laundry slots & mess voting
                    </p>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                    selectedRole === 'student'
                      ? 'border-[#C08A3E] bg-[#C08A3E] text-[#0A0A0C]'
                      : isDark
                      ? 'border-[#8B8B92]'
                      : 'border-[#6B6B72]'
                  }`}
                >
                  {selectedRole === 'student' && <div className="w-2 h-2 rounded-full bg-[#0A0A0C]" />}
                </div>
              </button>

              {/* Secondary Roles: Staff & Warden */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {/* Staff */}
                <button
                  type="button"
                  onClick={() => setSelectedRole('staff')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                    selectedRole === 'staff'
                      ? isDark
                        ? 'bg-[#131316] border-[#C08A3E] text-[#F5F5F5] ring-1 ring-[#C08A3E]'
                        : 'bg-[#FAFAFA] border-[#C08A3E] text-[#111113] ring-1 ring-[#C08A3E]'
                      : isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:border-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:border-[#6B6B72]'
                  }`}
                >
                  <Wrench
                    className={`w-4 h-4 shrink-0 ${
                      selectedRole === 'staff' ? 'text-[#C08A3E]' : 'text-[#8B8B92]'
                    }`}
                  />
                  <div className="truncate">
                    <div className={`font-heading text-xs font-semibold truncate ${selectedRole === 'staff' ? (isDark ? 'text-[#F5F5F5]' : 'text-[#111113]') : ''}`}>
                      Hostel Staff
                    </div>
                    <div className="text-[10px] text-[#8B8B92] truncate">Technician</div>
                  </div>
                </button>

                {/* Admin / Warden */}
                <button
                  type="button"
                  onClick={() => setSelectedRole('admin')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                    selectedRole === 'admin'
                      ? isDark
                        ? 'bg-[#131316] border-[#C08A3E] text-[#F5F5F5] ring-1 ring-[#C08A3E]'
                        : 'bg-[#FAFAFA] border-[#C08A3E] text-[#111113] ring-1 ring-[#C08A3E]'
                      : isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:border-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:border-[#6B6B72]'
                  }`}
                >
                  <Building2
                    className={`w-4 h-4 shrink-0 ${
                      selectedRole === 'admin' ? 'text-[#C08A3E]' : 'text-[#8B8B92]'
                    }`}
                  />
                  <div className="truncate">
                    <div className={`font-heading text-xs font-semibold truncate ${selectedRole === 'admin' ? (isDark ? 'text-[#F5F5F5]' : 'text-[#111113]') : ''}`}>
                      Admin / Warden
                    </div>
                    <div className="text-[10px] text-[#8B8B92] truncate">Operations</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Dynamic Role-specific details */}
            {selectedRole === 'student' && (
              <div
                className={`space-y-3 p-4 rounded-xl border ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7]'
                }`}
              >
                <div>
                  <label className="text-xs font-heading font-semibold flex items-center gap-1.5 mb-1 text-[#8B8B92]">
                    <DoorOpen className="w-3.5 h-3.5 text-[#C08A3E]" />
                    <span>Hostel Room Number</span>
                    <span className="text-[#C08A3E]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. Block B, Room 304"
                    className={`w-full px-3 py-2 rounded-lg border text-sm font-mono-data focus:outline-none focus:border-[#C08A3E] transition-colors ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                    }`}
                  />
                </div>
                <div>
                  <label className="text-xs font-heading font-semibold flex items-center gap-1.5 mb-1 text-[#8B8B92]">
                    <Phone className="w-3.5 h-3.5 text-[#8B8B92]" />
                    <span>Contact Number (Optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className={`w-full px-3 py-2 rounded-lg border text-sm font-mono-data focus:outline-none focus:border-[#C08A3E] transition-colors ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                    }`}
                  />
                </div>
              </div>
            )}

            {selectedRole === 'staff' && (
              <div
                className={`space-y-3 p-4 rounded-xl border ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7]'
                }`}
              >
                <div>
                  <label className="text-xs font-heading font-semibold flex items-center gap-1.5 mb-1 text-[#8B8B92]">
                    <Briefcase className="w-3.5 h-3.5 text-[#C08A3E]" />
                    <span>Trade / Department</span>
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:border-[#C08A3E] cursor-pointer ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
                        : 'bg-white border-[#E4E4E7] text-[#111113]'
                    }`}
                  >
                    {departments.map((dep) => (
                      <option key={dep} value={dep}>
                        {dep}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-heading font-semibold flex items-center gap-1.5 mb-1 text-[#8B8B92]">
                    <Phone className="w-3.5 h-3.5 text-[#8B8B92]" />
                    <span>Work Contact / Intercom</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Extension or phone"
                    className={`w-full px-3 py-2 rounded-lg border text-sm font-mono-data focus:outline-none focus:border-[#C08A3E] ${
                      isDark
                        ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                        : 'bg-white border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                    }`}
                  />
                </div>
              </div>
            )}

            {selectedRole === 'admin' && (
              <div
                className={`p-4 rounded-xl border text-sm space-y-1.5 ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                }`}
              >
                <div className="font-heading font-semibold text-xs text-[#C08A3E] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Warden & Administrator Authority
                </div>
                <p className="text-xs text-[#8B8B92] leading-relaxed">
                  Full control over the maintenance queue, task assignments, hostel notices, and emergency oversight.
                </p>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              {allowCancel && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-heading font-semibold transition-colors cursor-pointer border ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Confirm & Enter Hostel</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
