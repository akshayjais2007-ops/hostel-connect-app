import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Utensils,
  Coffee,
  Sun,
  Moon,
  MessageSquare,
  CheckCircle2,
  Vote,
  ChevronDown,
  ChevronUp,
  Clock,
  Send,
} from 'lucide-react';
import { DayMenu, MessFeedback, MessPoll, MealType, EmojiRating } from '../types';
import {
  subscribeToWeeklyMenu,
  subscribeToStudentFeedback,
  subscribeToAllFeedback,
  submitMealFeedback,
  subscribeToMessPolls,
  voteOnPoll,
  DAYS_OF_WEEK,
} from '../services/messService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { MessMenuSkeleton } from './SkeletonLoader';
import { SuccessFeedback } from './SuccessFeedback';

export const StudentMessView: React.FC = () => {
  const { currentUser, userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [weeklyMenu, setWeeklyMenu] = useState<DayMenu[]>([]);
  const [studentFeedbacks, setStudentFeedbacks] = useState<MessFeedback[]>([]);
  const [allFeedbacks, setAllFeedbacks] = useState<MessFeedback[]>([]);
  const [polls, setPolls] = useState<MessPoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [votedPollId, setVotedPollId] = useState<string | null>(null);

  // Current day of the week index (0 = Monday, 6 = Sunday)
  const todayIndex = (() => {
    const day = new Date().getDay();
    return day === 0 ? 6 : day - 1;
  })();

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(todayIndex);
  const [submittingFeedback, setSubmittingFeedback] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: "Today's Menu",
      icon: <Utensils className="w-3.5 h-3.5" />,
      onClick: () => {
        setSelectedDayIndex(todayIndex);
        const el = document.getElementById('mess-day-selector');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      },
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction, todayIndex]);

  useEffect(() => {
    const unsubMenu = subscribeToWeeklyMenu((menu) => {
      setWeeklyMenu(menu);
      setLoading(false);
    });

    const unsubAllFeedbacks = subscribeToAllFeedback((fb) => {
      setAllFeedbacks(fb);
    });

    const unsubPolls = subscribeToMessPolls((p) => {
      setPolls(p);
    });

    return () => {
      unsubMenu();
      unsubAllFeedbacks();
      unsubPolls();
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const unsubUserFeedbacks = subscribeToStudentFeedback(currentUser.uid, (fb) => {
      setStudentFeedbacks(fb);
    });
    return () => unsubUserFeedbacks();
  }, [currentUser]);

  const selectedDayName = DAYS_OF_WEEK[selectedDayIndex] || 'Monday';
  const currentDayMenu = weeklyMenu.find(
    (m) => m.day.toLowerCase() === selectedDayName.toLowerCase()
  );

  const getUserRating = (day: string, mealType: MealType): MessFeedback | undefined => {
    return studentFeedbacks.find(
      (f) => f.day.toLowerCase() === day.toLowerCase() && f.mealType === mealType
    );
  };

  const getCommunityStats = (day: string, mealType: MealType) => {
    const relevant = allFeedbacks.filter(
      (f) => f.day.toLowerCase() === day.toLowerCase() && f.mealType === mealType
    );
    if (relevant.length === 0) return null;
    const lovedCount = relevant.filter((f) => f.rating === 'loved').length;
    const lovedPercent = Math.round((lovedCount / relevant.length) * 100);
    return {
      total: relevant.length,
      lovedPercent,
    };
  };

  const handleRating = async (mealType: MealType, rating: EmojiRating, menuPreview: string) => {
    if (!currentUser) return;
    const key = `${selectedDayName}_${mealType}`;
    setSubmittingFeedback(key);
    const comment = commentInputs[key] || '';

    try {
      await submitMealFeedback(
        currentUser.uid,
        userProfile?.displayName || 'Student Resident',
        selectedDayName,
        mealType,
        menuPreview,
        rating,
        comment
      );
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    } finally {
      setSubmittingFeedback(null);
    }
  };

  const handleSaveComment = async (mealType: MealType, currentRating: EmojiRating, menuPreview: string) => {
    if (!currentUser) return;
    const key = `${selectedDayName}_${mealType}`;
    const comment = commentInputs[key] || '';
    setSubmittingFeedback(key);

    try {
      await submitMealFeedback(
        currentUser.uid,
        userProfile?.displayName || 'Student Resident',
        selectedDayName,
        mealType,
        menuPreview,
        currentRating,
        comment
      );
    } catch (err) {
      console.error('Failed to save comment:', err);
    } finally {
      setSubmittingFeedback(null);
    }
  };

  const handleVote = async (pollId: string, optionIndex: number) => {
    if (!currentUser) return;
    try {
      await voteOnPoll(pollId, currentUser.uid, optionIndex);
      setVotedPollId(pollId);
      setTimeout(() => {
        setVotedPollId(null);
      }, 1000);
    } catch (err) {
      console.error('Vote failed:', err);
    }
  };

  const mealSections: {
    type: MealType;
    label: string;
    timing: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { type: 'breakfast', label: 'Breakfast', timing: '7:30 AM – 9:30 AM', icon: Coffee },
    { type: 'lunch', label: 'Lunch', timing: '12:30 PM – 2:30 PM', icon: Sun },
    { type: 'dinner', label: 'Dinner', timing: '7:30 PM – 9:30 PM', icon: Moon },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row: Title + Small Inline Stat Chips */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 pb-4 border-b ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <div>
          <div className="text-xs text-[#8B8B92] mb-1">
            Hostel Dining Hall · Weekly Menu
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Mess & Dining Menu
            </h1>

            {/* Small inline stat chips next to the page title */}
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
                Today: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{DAYS_OF_WEEK[todayIndex]}</strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Viewing: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{selectedDayName}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Day of Week Selector: Underline-tab style */}
      <div
        id="mess-day-selector"
        className={`flex items-center gap-5 sm:gap-7 border-b overflow-x-auto ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        {DAYS_OF_WEEK.map((dayName, idx) => {
          const isToday = idx === todayIndex;
          const isSelected = idx === selectedDayIndex;

          return (
            <button
              key={dayName}
              onClick={() => setSelectedDayIndex(idx)}
              className={`pb-3 text-xs sm:text-sm font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border-b-2 -mb-px shrink-0 ${
                isSelected
                  ? 'border-[#C08A3E] text-[#C08A3E]'
                  : isDark
                  ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                  : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
              }`}
            >
              <span>{dayName}</span>
              {isToday && (
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono-data font-bold uppercase tracking-wider bg-[#C08A3E]/15 text-[#C08A3E]">
                  Today
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Meal Cards for Selected Day */}
      {loading && weeklyMenu.length === 0 ? (
        <MessMenuSkeleton />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mealSections.map(({ type, label, timing, icon: MealIcon }) => {
            const dishDescription = currentDayMenu ? currentDayMenu[type] : 'Loading menu...';
            const feedbackKey = `${selectedDayName}_${type}`;
            const currentFeedback = getUserRating(selectedDayName, type);
            const communityStats = getCommunityStats(selectedDayName, type);
            const isCommentOpen = expandedComments[feedbackKey] || Boolean(currentFeedback?.comment);

            return (
              <div
                key={type}
                className={`rounded-xl p-5 border flex flex-col justify-between transition-colors ${
                  isDark
                    ? 'bg-[#131316] border-[#232327]'
                    : 'bg-white border-[#E4E4E7]'
                }`}
              >
                <div>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
                        <MealIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3
                          className={`text-base font-heading font-semibold tracking-tight ${
                            isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                          }`}
                        >
                          {label}
                        </h3>
                        <div className="text-[11px] flex items-center gap-1 text-[#8B8B92] font-mono-data">
                          <Clock className="w-3 h-3" />
                          <span>{timing}</span>
                        </div>
                      </div>
                    </div>

                    {communityStats && (
                      <span className="text-[11px] px-2 py-0.5 rounded font-mono-data border border-[#8B8B92]/30 text-[#8B8B92]">
                        {communityStats.lovedPercent}% 😋
                      </span>
                    )}
                  </div>

                  {/* Dish Description */}
                  <div
                    className={`p-3.5 rounded-lg border text-xs leading-relaxed min-h-[72px] ${
                      isDark
                        ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                        : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                    }`}
                  >
                    {dishDescription}
                  </div>
                </div>

                {/* Rating Section */}
                <div className={`mt-4 pt-3.5 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-heading font-semibold uppercase tracking-wider text-[#8B8B92]">
                      Rate meal:
                    </span>
                    {currentFeedback && (
                      <span className="text-[11px] text-[#C08A3E] font-medium font-mono-data">
                        Saved
                      </span>
                    )}
                  </div>

                  {/* 3 Emoji Buttons with satisfying pop/bounce on selection */}
                  <div className="grid grid-cols-3 gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      animate={
                        currentFeedback?.rating === 'loved'
                          ? { scale: [1, 1.25, 0.95, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      onClick={() => handleRating(type, 'loved', dishDescription)}
                      disabled={submittingFeedback === feedbackKey}
                      className={`p-2 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                        currentFeedback?.rating === 'loved'
                          ? 'border-[#C08A3E] bg-[#C08A3E]/20 text-[#C08A3E] font-bold shadow-xs'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      <motion.span
                        animate={
                          currentFeedback?.rating === 'loved'
                            ? { rotate: [0, -12, 12, 0] }
                            : { rotate: 0 }
                        }
                        transition={{ duration: 0.22 }}
                        className="text-lg inline-block"
                      >
                        😋
                      </motion.span>
                      <span className="text-[10px] font-heading font-semibold">Loved it</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      animate={
                        currentFeedback?.rating === 'okay'
                          ? { scale: [1, 1.25, 0.95, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      onClick={() => handleRating(type, 'okay', dishDescription)}
                      disabled={submittingFeedback === feedbackKey}
                      className={`p-2 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                        currentFeedback?.rating === 'okay'
                          ? 'border-[#C08A3E] bg-[#C08A3E]/20 text-[#C08A3E] font-bold shadow-xs'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      <motion.span
                        animate={
                          currentFeedback?.rating === 'okay'
                            ? { y: [0, -3, 0] }
                            : { y: 0 }
                        }
                        transition={{ duration: 0.2 }}
                        className="text-lg inline-block"
                      >
                        😐
                      </motion.span>
                      <span className="text-[10px] font-heading font-semibold">Okay</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      animate={
                        currentFeedback?.rating === 'disliked'
                          ? { scale: [1, 1.25, 0.95, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      onClick={() => handleRating(type, 'disliked', dishDescription)}
                      disabled={submittingFeedback === feedbackKey}
                      className={`p-2 rounded-lg border text-center transition-colors cursor-pointer flex flex-col items-center gap-1 ${
                        currentFeedback?.rating === 'disliked'
                          ? 'border-[#8B8B92] bg-[#8B8B92]/20 text-[#F5F5F5] font-bold shadow-xs'
                          : isDark
                          ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                          : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                      }`}
                    >
                      <motion.span
                        animate={
                          currentFeedback?.rating === 'disliked'
                            ? { rotate: [0, 10, -10, 0] }
                            : { rotate: 0 }
                        }
                        transition={{ duration: 0.22 }}
                        className="text-lg inline-block"
                      >
                        🙁
                      </motion.span>
                      <span className="text-[10px] font-heading font-semibold">Disliked</span>
                    </motion.button>
                  </div>

                {/* Optional Short Comment Collapsible */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedComments((prev) => ({
                        ...prev,
                        [feedbackKey]: !isCommentOpen,
                      }))
                    }
                    className="text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer text-[#8B8B92] hover:text-[#C08A3E]"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>
                      {currentFeedback?.comment
                        ? 'Edit comment'
                        : 'Add short note (optional)'}
                    </span>
                    {isCommentOpen ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>

                  {isCommentOpen && (
                    <div className="mt-2 space-y-2">
                      <input
                        type="text"
                        defaultValue={currentFeedback?.comment || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [feedbackKey]: e.target.value,
                          }))
                        }
                        placeholder="e.g. Too spicy, need warmer tea..."
                        className={`w-full px-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] transition-colors ${
                          isDark
                            ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                            : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#6B6B72]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveComment(
                            type,
                            currentFeedback?.rating || 'okay',
                            dishDescription
                          )
                        }
                        disabled={submittingFeedback === feedbackKey}
                        className="px-3 py-1 rounded-md bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors ml-auto shadow-xs"
                      >
                        <Send className="w-3 h-3" />
                        <span>Save Note</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Mess Polls Section */}
      <div
        className={`p-5 sm:p-6 rounded-xl border transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327]'
            : 'bg-white border-[#E4E4E7]'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
              <Vote className="w-4 h-4" />
            </div>
            <div>
              <h3
                className={`text-base font-heading font-semibold tracking-tight ${
                  isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                }`}
              >
                Hostel Mess Polls
              </h3>
              <p className="text-xs text-[#8B8B92]">
                Vote on upcoming menu adjustments proposed by hostel administration
              </p>
            </div>
          </div>
          <span
            className={`text-xs px-2.5 py-0.5 rounded-full font-mono-data border text-[#8B8B92] ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            {polls.length} Active
          </span>
        </div>

        {polls.length === 0 ? (
          <div
            className={`py-8 text-center text-xs rounded-xl border border-dashed ${
              isDark
                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
            }`}
          >
            No active polls right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {polls.map((poll) => {
              const voters = poll.voters || {};
              const userVotedIndex = currentUser ? voters[currentUser.uid] : undefined;
              const totalVotes = Object.keys(voters).length;

              return (
                <div
                  key={poll.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 relative overflow-hidden transition-colors ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7]'
                  }`}
                >
                  <AnimatePresence>
                    {votedPollId === poll.id && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="absolute inset-0 z-20 flex items-center justify-center backdrop-blur-xs bg-black/40 p-4"
                      >
                        <div
                          className={`p-4 rounded-xl shadow-lg border w-full max-w-xs ${
                            isDark ? 'bg-[#131316] border-[#232327]' : 'bg-white border-[#E4E4E7]'
                          }`}
                        >
                          <SuccessFeedback inline title="Vote Recorded" message="Your menu preference was counted." />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <h4
                      className={`text-sm font-heading font-semibold ${
                        isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                      }`}
                    >
                      {poll.title}
                    </h4>
                    {poll.description && (
                      <p className="text-xs mt-1 text-[#8B8B92]">
                        {poll.description}
                      </p>
                    )}
                  </div>

                  {/* Poll Options */}
                  <div className="space-y-2 pt-1">
                    {poll.options.map((optionText, optIdx) => {
                      const optionVoteCount = Object.values(voters).filter(
                        (v) => v === optIdx
                      ).length;
                      const percentage =
                        totalVotes > 0 ? Math.round((optionVoteCount / totalVotes) * 100) : 0;
                      const isUserChoice = userVotedIndex === optIdx;

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleVote(poll.id, optIdx)}
                          className={`w-full p-2.5 rounded-lg border text-left text-xs transition-colors relative overflow-hidden cursor-pointer ${
                            isUserChoice
                              ? 'border-[#C08A3E]'
                              : isDark
                              ? 'border-[#232327] bg-[#131316]'
                              : 'border-[#E4E4E7] bg-white'
                          }`}
                        >
                          <div
                            className={`absolute inset-y-0 left-0 ${
                              isUserChoice
                                ? 'bg-[#C08A3E]/20'
                                : isDark
                                ? 'bg-[#232327]/50'
                                : 'bg-[#E4E4E7]/50'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span
                              className={`flex items-center gap-1.5 ${
                                isUserChoice ? 'font-heading font-semibold text-[#C08A3E]' : ''
                              }`}
                            >
                              {isUserChoice && (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{optionText}</span>
                            </span>
                            <span className="text-[11px] shrink-0 font-mono-data text-[#8B8B92]">
                              {percentage}% ({optionVoteCount})
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-[10px] pt-1 flex items-center justify-between text-[#8B8B92] font-mono-data">
                    <span>Total: {totalVotes}</span>
                    <span>
                      {userVotedIndex !== undefined
                        ? 'Tap to change vote'
                        : 'Tap option to vote'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
