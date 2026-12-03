import React from 'react';
import { motion } from 'motion/react';
import {
  FileText,
  UserCheck,
  Wrench,
  CheckCircle2,
} from 'lucide-react';
import { ComplaintStatus } from '../types';
import { useTheme } from '../context/ThemeContext';

interface StatusTimelineProps {
  currentStatus: ComplaintStatus;
  assignedStaffName?: string;
  staffNotes?: string;
  createdAt?: string;
  resolvedAt?: string;
  compact?: boolean;
}

const STEPS: { status: ComplaintStatus; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { status: 'Reported', label: 'Reported', icon: FileText },
  { status: 'Assigned', label: 'Assigned', icon: UserCheck },
  { status: 'In Progress', label: 'In Progress', icon: Wrench },
  { status: 'Resolved', label: 'Resolved', icon: CheckCircle2 },
];

export const StatusTimeline: React.FC<StatusTimelineProps> = ({
  currentStatus,
  assignedStaffName,
  staffNotes,
  createdAt,
  resolvedAt,
  compact = false,
}) => {
  const { isDark } = useTheme();

  const getStepIndex = (status: ComplaintStatus) => {
    switch (status) {
      case 'Reported':
        return 0;
      case 'Assigned':
        return 1;
      case 'In Progress':
        return 2;
      case 'Resolved':
        return 3;
      default:
        return 0;
    }
  };

  const currentIndex = getStepIndex(currentStatus);

  if (compact) {
    return (
      <div className="w-full py-1">
        <div className="flex items-center justify-between relative">
          {/* Background track line */}
          <div
            className={`absolute left-3 right-3 top-1/2 -translate-y-1/2 h-0.5 ${
              isDark ? 'bg-[#232327]' : 'bg-[#E4E4E7]'
            }`}
          />

          {/* Active track line */}
          <div
            className="absolute left-3 top-1/2 -translate-y-1/2 h-0.5 bg-[#C08A3E] transition-all duration-300"
            style={{ width: `${(currentIndex / 3) * 100}%` }}
          />

          {STEPS.map((step, idx) => {
            const isCompleted = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const Icon = step.icon;

            return (
              <div key={step.status} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center border text-[10px] transition-colors ${
                    isCompleted
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : isCurrent
                      ? step.status === 'Resolved'
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-[#C08A3E] border-[#C08A3E] text-[#0A0A0C]'
                      : isDark
                      ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                      : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                  }`}
                >
                  <Icon className="w-2.5 h-2.5" />
                </div>
                <span
                  className={`text-[10px] mt-1 font-heading tracking-tight whitespace-nowrap ${
                    isCurrent
                      ? 'font-semibold text-[#C08A3E]'
                      : isCompleted
                      ? isDark
                        ? 'text-[#F5F5F5]'
                        : 'text-[#111113]'
                      : isDark
                      ? 'text-[#8B8B92]'
                      : 'text-[#6B6B72]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Expanded detailed timeline
  return (
    <div
      className={`w-full p-4 rounded-xl border ${
        isDark
          ? 'bg-[#131316] border-[#232327]'
          : 'bg-[#FAFAFA] border-[#E4E4E7]'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs uppercase tracking-wider font-heading font-semibold text-[#8B8B92]">
          Issue Status Timeline
        </span>
        <span
          className={`px-2.5 py-0.5 rounded text-xs font-mono-data font-semibold ${
            currentStatus === 'Resolved'
              ? 'text-emerald-500 bg-emerald-500/10'
              : 'text-[#C08A3E] bg-[#C08A3E]/10'
          }`}
        >
          {currentStatus}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 relative">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const Icon = step.icon;

          return (
            <div key={step.status} className="flex flex-col items-center text-center">
              <div className="relative w-full flex items-center justify-center">
                {idx > 0 && (
                  <div
                    className={`absolute right-1/2 w-full h-0.5 -translate-y-1/2 top-1/2 -z-0 ${
                      idx <= currentIndex
                        ? 'bg-[#C08A3E]'
                        : isDark
                        ? 'bg-[#232327]'
                        : 'bg-[#E4E4E7]'
                    }`}
                  />
                )}
                {/* Step node */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 border transition-colors ${
                    isCurrent
                      ? 'border-[#C08A3E] bg-[#C08A3E] text-[#0A0A0C]'
                      : isCompleted
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : isDark
                      ? 'border-[#232327] bg-[#131316] text-[#8B8B92]'
                      : 'border-[#E4E4E7] bg-white text-[#6B6B72]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="mt-2">
                <p
                  className={`text-xs font-heading font-semibold ${
                    isCurrent
                      ? 'text-[#C08A3E]'
                      : isCompleted
                      ? isDark
                        ? 'text-[#F5F5F5]'
                        : 'text-[#111113]'
                      : isDark
                      ? 'text-[#8B8B92]'
                      : 'text-[#6B6B72]'
                  }`}
                >
                  {step.label}
                </p>
                {step.status === 'Assigned' && assignedStaffName && (
                  <p className="text-[10px] text-[#8B8B92] truncate max-w-[80px] sm:max-w-[100px] mt-0.5">
                    {assignedStaffName}
                  </p>
                )}
                {step.status === 'Reported' && createdAt && (
                  <p className="font-mono-data text-[10px] text-[#8B8B92] mt-0.5">
                    {new Date(createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </p>
                )}
                {step.status === 'Resolved' && resolvedAt && (
                  <p className="font-mono-data text-[10px] text-emerald-500 font-medium mt-0.5">
                    {new Date(resolvedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {staffNotes && (
        <div
          className={`mt-3 p-3 rounded-lg border text-xs flex items-start gap-2 ${
            isDark
              ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
              : 'bg-white border-[#E4E4E7] text-[#111113]'
          }`}
        >
          <Wrench className="w-3.5 h-3.5 text-[#C08A3E] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[#8B8B92]">Staff Note:</span>{' '}
            {staffNotes}
          </div>
        </div>
      )}
    </div>
  );
};
