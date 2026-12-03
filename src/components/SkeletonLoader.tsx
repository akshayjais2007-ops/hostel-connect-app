import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface SkeletonProps {
  count?: number;
}

export const CardGridSkeleton: React.FC<SkeletonProps> = ({ count = 6 }) => {
  const { isDark } = useTheme();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`p-4 rounded-xl border animate-pulse flex flex-col justify-between space-y-4 ${
            isDark ? 'bg-[#131316]/60 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
                <div className={`w-20 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              </div>
              <div className={`w-16 h-4 rounded-full ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>

            <div className={`w-3/4 h-5 rounded mb-2 ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            <div className={`w-full h-3 rounded mb-1.5 ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            <div className={`w-2/3 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          </div>

          <div className={`pt-3 border-t flex items-center justify-between ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
            <div className={`w-24 h-3.5 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            <div className={`w-16 h-3.5 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          </div>
        </div>
      ))}
    </div>
  );
};

export const NoticesSkeleton: React.FC<SkeletonProps> = ({ count = 4 }) => {
  const { isDark } = useTheme();

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`p-4 rounded-xl border animate-pulse space-y-2.5 ${
            isDark ? 'bg-[#131316]/60 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-16 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              <div className={`w-24 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>
            <div className={`w-20 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          </div>
          <div className={`w-1/2 h-5 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          <div className={`w-full h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          <div className={`w-4/5 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
        </div>
      ))}
    </div>
  );
};

export const MessMenuSkeleton: React.FC = () => {
  const { isDark } = useTheme();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className={`rounded-xl p-5 border animate-pulse flex flex-col justify-between space-y-4 ${
            isDark ? 'bg-[#131316]/60 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
                <div className={`w-24 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              </div>
              <div className={`w-16 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>
            <div className={`p-3.5 rounded-lg border min-h-[72px] space-y-2 ${isDark ? 'border-[#232327] bg-[#0A0A0C]/50' : 'border-[#E4E4E7] bg-slate-50'}`}>
              <div className={`w-full h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              <div className={`w-3/4 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>
          </div>
          <div className={`pt-3 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
            <div className="grid grid-cols-3 gap-2">
              <div className={`h-10 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              <div className={`h-10 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              <div className={`h-10 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export const LaundrySkeleton: React.FC = () => {
  const { isDark } = useTheme();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={`p-3 rounded-xl border animate-pulse space-y-2 ${
              isDark ? 'bg-[#131316]/60 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
            }`}
          >
            <div className={`w-6 h-6 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            <div className={`w-20 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          </div>
        ))}
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className={`p-4 rounded-xl border animate-pulse flex items-center justify-between ${
              isDark ? 'bg-[#131316]/60 border-[#232327]' : 'bg-white/70 border-[#E4E4E7]'
            }`}
          >
            <div className="space-y-2">
              <div className={`w-32 h-4 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
              <div className={`w-48 h-3 rounded ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
            </div>
            <div className={`w-20 h-7 rounded-lg ${isDark ? 'bg-[#232327]' : 'bg-slate-200'}`} />
          </div>
        ))}
      </div>
    </div>
  );
};
