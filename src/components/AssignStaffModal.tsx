import React, { useState, useEffect } from 'react';
import { X, UserCheck, Wrench, Check, Loader2 } from 'lucide-react';
import { Complaint, UserProfile } from '../types';
import { assignStaffToComplaint, fetchRegisteredStaff } from '../services/complaintService';
import { useTheme } from '../context/ThemeContext';

interface Props {
  complaint: Complaint | null;
  isOpen: boolean;
  onClose: () => void;
  onAssigned?: () => void;
}

const DEFAULT_STAFF: { id: string; name: string; department: string; phone: string }[] = [
  { id: 'staff_ramesh', name: 'Ramesh Kumar', department: 'Plumbing', phone: '+1 555-0101' },
  { id: 'staff_suresh', name: 'Suresh Sharma', department: 'Electrical', phone: '+1 555-0102' },
  { id: 'staff_david', name: 'David Lee', department: 'Furniture & Carpentry', phone: '+1 555-0103' },
  { id: 'staff_anita', name: 'Anita Roy', department: 'Cleaning & Housekeeping', phone: '+1 555-0104' },
  { id: 'staff_rajesh', name: 'Rajesh Patel', department: 'General Maintenance', phone: '+1 555-0105' },
];

export const AssignStaffModal: React.FC<Props> = ({
  complaint,
  isOpen,
  onClose,
  onAssigned,
}) => {
  const { isDark } = useTheme();
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [selectedStaffName, setSelectedStaffName] = useState<string>('');
  const [registeredStaff, setRegisteredStaff] = useState<UserProfile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchRegisteredStaff().then((staff) => {
        setRegisteredStaff(staff);
      });
      if (complaint?.assignedStaffId) {
        setSelectedStaffId(complaint.assignedStaffId);
        setSelectedStaffName(complaint.assignedStaffName || '');
      } else {
        setSelectedStaffId('');
        setSelectedStaffName('');
      }
    }
  }, [isOpen, complaint]);

  if (!isOpen || !complaint) return null;

  const combinedStaff = [
    ...registeredStaff.map((s) => ({
      id: s.uid,
      name: s.displayName,
      department: s.department || 'Maintenance Staff',
      phone: s.phone || '',
    })),
    ...DEFAULT_STAFF.filter((def) => !registeredStaff.some((reg) => reg.uid === def.id)),
  ];

  const handleAssign = async () => {
    if (!selectedStaffId) {
      setError('Please choose a technician from the roster');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await assignStaffToComplaint(
        complaint.id,
        selectedStaffId,
        selectedStaffName,
        complaint.studentId,
        complaint.title,
        complaint.roomNumber
      );
      if (onAssigned) onAssigned();
      onClose();
    } catch (err) {
      console.error('Failed to assign staff:', err);
      setError('Could not assign staff. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div
        className={`w-full max-w-lg border rounded-2xl p-6 shadow-2xl relative transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
            : 'bg-white border-[#E4E4E7] text-[#111113]'
        }`}
      >
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-lg font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                Assign Maintenance Staff
              </h3>
              <p className="text-xs text-[#8B8B92]">
                <span className="font-mono-data">Room {complaint.roomNumber}</span> · {complaint.title} ({complaint.category})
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

        {error && (
          <div className="my-3 p-3 rounded-lg bg-[#C08A3E]/10 border border-[#C08A3E]/40 text-[#C08A3E] text-xs font-mono-data">
            {error}
          </div>
        )}

        <div className="py-4 space-y-2 max-h-72 overflow-y-auto pr-1">
          <div className="text-xs font-heading font-semibold uppercase tracking-wider mb-2 text-[#8B8B92]">
            Available Maintenance Personnel
          </div>
          {combinedStaff.map((staff) => {
            const isSelected = selectedStaffId === staff.id;
            const matchesCategory =
              staff.department.toLowerCase().includes(complaint.category.toLowerCase()) ||
              complaint.category.toLowerCase().includes(staff.department.toLowerCase());

            return (
              <button
                key={staff.id}
                type="button"
                onClick={() => {
                  setSelectedStaffId(staff.id);
                  setSelectedStaffName(staff.name);
                }}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#C08A3E] bg-[#C08A3E]/15'
                    : isDark
                    ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-heading font-semibold text-xs ${
                      isSelected
                        ? 'bg-[#C08A3E] text-[#0A0A0C]'
                        : isDark
                        ? 'bg-[#232327] text-[#F5F5F5]'
                        : 'bg-[#E4E4E7] text-[#111113]'
                    }`}
                  >
                    {staff.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold text-sm ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                        {staff.name}
                      </span>
                      {matchesCategory && (
                        <span className="text-[10px] px-2 py-0.5 rounded border border-[#C08A3E]/30 text-[#C08A3E] font-mono-data">
                          Recommended
                        </span>
                      )}
                    </div>
                    <div className="text-xs flex items-center gap-2 mt-0.5 text-[#8B8B92]">
                      <Wrench className="w-3 h-3 opacity-70" />
                      <span>{staff.department}</span>
                      {staff.phone && <span className="font-mono-data opacity-75">· {staff.phone}</span>}
                    </div>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                    isSelected
                      ? 'border-[#C08A3E] bg-[#C08A3E] text-[#0A0A0C]'
                      : isDark
                      ? 'border-[#232327]'
                      : 'border-[#E4E4E7]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        <div className={`pt-4 border-t flex items-center justify-end gap-3 ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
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
            type="button"
            disabled={isSubmitting || !selectedStaffId}
            onClick={handleAssign}
            className="px-5 py-2 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer shadow-xs disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Assigning...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Confirm Assignment</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
