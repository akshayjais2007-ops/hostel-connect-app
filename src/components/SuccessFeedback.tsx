import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface SuccessFeedbackProps {
  title: string;
  message?: string;
  inline?: boolean;
}

export const SuccessFeedback: React.FC<SuccessFeedbackProps> = ({
  title,
  message,
  inline = false,
}) => {
  const { isDark } = useTheme();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={`flex flex-col items-center justify-center text-center ${
        inline ? 'py-4 px-3' : 'py-10 px-4'
      }`}
    >
      <motion.div
        initial={{ scale: 0.5, rotate: -15, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 460,
          damping: 24,
          delay: 0.04,
        }}
        className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mb-3 shadow-xs"
      >
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.18, delay: 0.09 }}
        >
          <Check className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
        </motion.div>
      </motion.div>

      <motion.h4
        initial={{ opacity: 0, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, delay: 0.11 }}
        className={`text-base sm:text-lg font-heading font-semibold tracking-tight ${
          isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
        }`}
      >
        {title}
      </motion.h4>

      {message && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16, delay: 0.16 }}
          className={`text-xs mt-1 max-w-sm mx-auto ${
            isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
          }`}
        >
          {message}
        </motion.p>
      )}
    </motion.div>
  );
};
