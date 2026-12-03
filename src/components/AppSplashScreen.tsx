import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Building2 } from 'lucide-react';

interface Props {
  hostelName?: string;
  onComplete: () => void;
}

export const AppSplashScreen: React.FC<Props> = ({
  hostelName = 'Horizon Hostel',
  onComplete,
}) => {
  const [stage, setStage] = useState<'intro' | 'fadeout'>('intro');

  const cleanHostelName = (hostelName || 'Horizon Hostel')
    .replace(/\s*\+\s*\d+\s*/g, ' ')
    .replace(/\s+Connect$/i, '')
    .trim() || 'Horizon Hostel';

  useEffect(() => {
    // Respect prefers-reduced-motion: skip straight to the landing page
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onComplete();
      return;
    }

    // Phase 1: Entrance takes ~350ms, holds for ~600ms -> start fadeout at 950ms
    const holdTimer = setTimeout(() => {
      setStage('fadeout');
    }, 950);

    // Phase 2: Fadeout takes 300ms -> total splash time is 1250ms (< 1.5 seconds)
    const completeTimer = setTimeout(() => {
      onComplete();
    }, 1250);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: stage === 'fadeout' ? 0 : 1 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0C] text-[#F5F5F5] select-none"
      style={{ pointerEvents: stage === 'fadeout' ? 'none' : 'auto' }}
    >
      {/* Subtle warm radial spotlight behind the emblem */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(192,138,62,0.14),transparent_65%)] pointer-events-none" />

      {/* Building icon and wordmark fade and scale in together */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{
          opacity: stage === 'fadeout' ? 0 : 1,
          scale: stage === 'fadeout' ? 1.03 : 1,
        }}
        transition={{
          duration: stage === 'fadeout' ? 0.3 : 0.35,
          ease: stage === 'fadeout' ? [0.4, 0, 1, 1] : [0.16, 1, 0.3, 1],
        }}
        className="flex flex-col items-center gap-4 relative z-10"
      >
        {/* Building Icon Box */}
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D49E50] via-[#C08A3E] to-[#A3712C] text-[#0A0A0C] flex items-center justify-center font-bold shadow-2xl shadow-[#C08A3E]/25 border border-[#E9BA6B]/30">
          <Building2 className="w-9 h-9 text-[#0A0A0C] drop-shadow-sm" strokeWidth={2.2} />
        </div>

        {/* Wordmark */}
        <div className="text-center">
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-[#F5F5F5]">
            {cleanHostelName}{' '}<span className="text-[#C08A3E]">Connect</span>
          </h1>
        </div>
      </motion.div>
    </motion.div>
  );
};
