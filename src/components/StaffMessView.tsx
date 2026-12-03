import React, { useState, useEffect } from 'react';
import {
  Utensils,
  Save,
  RotateCcw,
  Coffee,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  MessageSquare,
  Check,
} from 'lucide-react';
import { DayMenu, MessFeedback } from '../types';
import {
  subscribeToWeeklyMenu,
  updateDayMenu,
  resetMenuToDefault,
  subscribeToAllFeedback,
  DAYS_OF_WEEK,
} from '../services/messService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';

export const StaffMessView: React.FC = () => {
  const { userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [weeklyMenu, setWeeklyMenu] = useState<DayMenu[]>([]);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [activeSubTab, setActiveSubTab] = useState<'editor' | 'feedback_summary'>('editor');

  // Feedback analysis
  const [allFeedbacks, setAllFeedbacks] = useState<MessFeedback[]>([]);

  // Form edit states
  const [breakfastInput, setBreakfastInput] = useState('');
  const [lunchInput, setLunchInput] = useState('');
  const [dinnerInput, setDinnerInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: activeSubTab === 'editor' ? 'Feedback Trends' : 'Edit Menu',
      icon: <Utensils className="w-3.5 h-3.5" />,
      onClick: () =>
        setActiveSubTab((prev) => (prev === 'editor' ? 'feedback_summary' : 'editor')),
    });
    return () => setPrimaryAction(null);
  }, [activeSubTab, setPrimaryAction]);

  useEffect(() => {
    const unsubMenu = subscribeToWeeklyMenu((menu) => {
      setWeeklyMenu(menu);
    });

    const unsubFeedback = subscribeToAllFeedback((fbs) => {
      setAllFeedbacks(fbs);
    });

    return () => {
      unsubMenu();
      unsubFeedback();
    };
  }, []);

  const selectedDayName = DAYS_OF_WEEK[selectedDayIndex];
  const currentDayMenu = weeklyMenu.find((m) => m.dayIndex === selectedDayIndex);

  // Sync inputs when day or menu changes
  useEffect(() => {
    if (currentDayMenu) {
      setBreakfastInput(currentDayMenu.breakfast);
      setLunchInput(currentDayMenu.lunch);
      setDinnerInput(currentDayMenu.dinner);
    }
  }, [selectedDayIndex, currentDayMenu]);

  const handleSaveDayMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateDayMenu(
        selectedDayIndex,
        selectedDayName,
        breakfastInput.trim(),
        lunchInput.trim(),
        dinnerInput.trim(),
        userProfile?.displayName || 'Mess Manager'
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Failed to update menu:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToStandard = async () => {
    if (confirm('Reset entire 7-day weekly menu back to standard hostel template?')) {
      await resetMenuToDefault();
    }
  };

  // Group feedback by Day + MealType
  interface MealAggregate {
    key: string;
    day: string;
    mealType: string;
    menuPreview: string;
    totalRatings: number;
    scoreAvg: number;
    lovedCount: number;
    okayCount: number;
    dislikedCount: number;
    dislikedPercent: number;
    comments: string[];
  }

  const mealAggregates: MealAggregate[] = [];
  const groups: Record<string, MessFeedback[]> = {};

  allFeedbacks.forEach((fb) => {
    const groupKey = `${fb.day}_${fb.mealType}`;
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(fb);
  });

  Object.entries(groups).forEach(([key, items]) => {
    const first = items[0];
    const total = items.length;
    const lovedCount = items.filter((i) => i.rating === 'loved').length;
    const okayCount = items.filter((i) => i.rating === 'okay').length;
    const dislikedCount = items.filter((i) => i.rating === 'disliked').length;
    const sumScore = items.reduce((acc, curr) => acc + (curr.score || 2), 0);
    const scoreAvg = Math.round((sumScore / total) * 10) / 10;
    const dislikedPercent = Math.round((dislikedCount / total) * 100);
    const comments = items.map((i) => i.comment).filter(Boolean) as string[];

    mealAggregates.push({
      key,
      day: first.day,
      mealType: first.mealType,
      menuPreview: first.menuItemPreview,
      totalRatings: total,
      scoreAvg,
      lovedCount,
      okayCount,
      dislikedCount,
      dislikedPercent,
      comments,
    });
  });

  mealAggregates.sort((a, b) => a.scoreAvg - b.scoreAvg);

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation: Underline-tab style */}
      <div
        className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}
      >
        <div className="flex items-center gap-6 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveSubTab('editor')}
            className={`pb-3 text-xs sm:text-sm font-heading font-semibold transition-colors cursor-pointer border-b-2 -mb-px ${
              activeSubTab === 'editor'
                ? 'border-[#C08A3E] text-[#C08A3E]'
                : isDark
                ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            Weekly Menu Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('feedback_summary')}
            className={`pb-3 text-xs sm:text-sm font-heading font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border-b-2 -mb-px ${
              activeSubTab === 'feedback_summary'
                ? 'border-[#C08A3E] text-[#C08A3E]'
                : isDark
                ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            <span>Feedback Summary (Priority Watch)</span>
            {mealAggregates.some((m) => m.dislikedPercent >= 25) && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />
            )}
          </button>
        </div>

        {activeSubTab === 'editor' && (
          <button
            type="button"
            onClick={handleResetToStandard}
            className={`mb-2 sm:mb-0 px-3 py-1.5 rounded-lg border text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-center ${
              isDark
                ? 'bg-[#131316] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Schedule</span>
          </button>
        )}
      </div>

      {activeSubTab === 'editor' ? (
        /* Weekly Menu Editor */
        <div className="space-y-4">
          {/* Day selection: Underline-tab style */}
          <div
            className={`flex items-center gap-5 sm:gap-7 border-b overflow-x-auto ${
              isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
            }`}
          >
            {DAYS_OF_WEEK.map((dayName, idx) => (
              <button
                key={dayName}
                type="button"
                onClick={() => setSelectedDayIndex(idx)}
                className={`pb-2.5 text-xs font-heading font-semibold transition-colors cursor-pointer border-b-2 -mb-px shrink-0 ${
                  selectedDayIndex === idx
                    ? 'border-[#C08A3E] text-[#C08A3E]'
                    : isDark
                    ? 'border-transparent text-[#8B8B92] hover:text-[#F5F5F5]'
                    : 'border-transparent text-[#6B6B72] hover:text-[#111113]'
                }`}
              >
                {dayName}
              </button>
            ))}
          </div>

          {/* Day Menu Form Card */}
          <div
            className={`p-6 rounded-2xl border transition-colors ${
              isDark
                ? 'bg-[#131316] border-[#232327]'
                : 'bg-white border-[#E4E4E7] shadow-xs'
            }`}
          >
            <div
              className={`flex items-center justify-between pb-4 border-b ${
                isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
              }`}
            >
              <div>
                <h3
                  className={`text-base font-heading font-semibold ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  Edit {selectedDayName} Menu
                </h3>
                <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92]">
                  Changes reflect immediately on student meal dashboards.
                </p>
              </div>

              {saveSuccess && (
                <span className="px-2.5 py-0.5 rounded text-xs font-mono-data bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 border border-emerald-600/30 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </span>
              )}
            </div>

            <form onSubmit={handleSaveDayMenu} className="space-y-4 pt-5">
              {/* Breakfast */}
              <div>
                <label className="text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-2 mb-1.5 text-[#8B8B92]">
                  <Coffee className="w-4 h-4 text-[#C08A3E]" />
                  <span>Breakfast (7:30 AM – 9:30 AM)</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={breakfastInput}
                  onChange={(e) => setBreakfastInput(e.target.value)}
                  placeholder="e.g. Masala Dosa, Idli, Sambar, Coconut Chutney, Tea / Coffee"
                  className={`w-full p-3 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] resize-none transition-colors ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                  }`}
                />
              </div>

              {/* Lunch */}
              <div>
                <label className="text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-2 mb-1.5 text-[#8B8B92]">
                  <Sun className="w-4 h-4 text-[#C08A3E]" />
                  <span>Lunch (12:30 PM – 2:30 PM)</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={lunchInput}
                  onChange={(e) => setLunchInput(e.target.value)}
                  placeholder="e.g. Steam Rice, Dal Makhani, Paneer Butter Masala, Roti, Salad, Curd"
                  className={`w-full p-3 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] resize-none transition-colors ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                  }`}
                />
              </div>

              {/* Dinner */}
              <div>
                <label className="text-xs font-heading font-semibold uppercase tracking-wider flex items-center gap-2 mb-1.5 text-[#8B8B92]">
                  <Moon className="w-4 h-4 text-[#C08A3E]" />
                  <span>Dinner (7:30 PM – 9:30 PM)</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={dinnerInput}
                  onChange={(e) => setDinnerInput(e.target.value)}
                  placeholder="e.g. Jeera Rice, Rajma Curry, Aloo Gobi, Chapati, Gulab Jamun"
                  className={`w-full p-3 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] resize-none transition-colors ${
                    isDark
                      ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                      : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                  }`}
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="py-2 px-5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Saving...' : `Update ${selectedDayName} Menu`}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Feedback Summary & Priority Watch List */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TrendingDown className="w-5 h-5 text-[#C08A3E]" />
              <div>
                <h3
                  className={`text-base font-heading font-semibold ${
                    isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                  }`}
                >
                  Student Feedback Priority Summary
                </h3>
                <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92]">
                  Ranked by student rating. Review items needing ingredient or seasoning adjustment.
                </p>
              </div>
            </div>

            <span
              className={`text-xs px-2.5 py-0.5 rounded font-mono-data border ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
              }`}
            >
              {allFeedbacks.length} Reviews
            </span>
          </div>

          {mealAggregates.length === 0 ? (
            <div
              className={`py-12 text-center text-xs rounded-xl border ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
              }`}
            >
              No meal ratings submitted by students yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mealAggregates.map((item) => {
                const needsAttention = item.scoreAvg < 2.0 || item.dislikedPercent >= 25;

                return (
                  <div
                    key={item.key}
                    className={`p-5 rounded-xl border transition-colors relative overflow-hidden ${
                      needsAttention
                        ? isDark
                          ? 'bg-[#131316] border-[#C08A3E]/60'
                          : 'bg-white border-[#C08A3E]'
                        : isDark
                        ? 'bg-[#131316] border-[#232327]'
                        : 'bg-white border-[#E4E4E7]'
                    }`}
                  >
                    {needsAttention && (
                      <div className="absolute top-0 right-0 px-2.5 py-0.5 rounded-bl-lg bg-[#C08A3E] text-[#0A0A0C] font-heading font-semibold text-[10px] uppercase tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Watch Item</span>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <span className="text-xs font-mono-data text-[#C08A3E] uppercase">
                          {item.day} · {item.mealType}
                        </span>
                        <h4
                          className={`text-sm font-heading font-semibold line-clamp-1 mt-0.5 ${
                            isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
                          }`}
                        >
                          {item.menuPreview}
                        </h4>
                      </div>
                    </div>

                    {/* Score Bar */}
                    <div
                      className={`grid grid-cols-3 gap-2 py-2.5 border-y my-2 font-mono-data ${
                        isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
                      }`}
                    >
                      <div className="text-center">
                        <div className="text-sm font-bold flex items-center justify-center gap-1">
                          <span>😋</span> {item.lovedCount}
                        </div>
                        <div className="text-[10px] text-[#8B8B92]">Loved</div>
                      </div>

                      <div className="text-center">
                        <div className="text-sm font-bold text-[#C08A3E] flex items-center justify-center gap-1">
                          <span>😐</span> {item.okayCount}
                        </div>
                        <div className="text-[10px] text-[#8B8B92]">Okay</div>
                      </div>

                      <div className="text-center">
                        <div className="text-sm font-bold text-[#8B8B92] flex items-center justify-center gap-1">
                          <span>🙁</span> {item.dislikedCount}
                        </div>
                        <div className="text-[10px] text-[#8B8B92]">Disliked</div>
                      </div>
                    </div>

                    {/* Overall Score */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-[#8B8B92] font-mono-data">
                        Score: <strong>{item.scoreAvg} / 3.0</strong>
                      </span>
                      <span className="text-[11px] text-[#8B8B92] font-mono-data">
                        {item.totalRatings} ratings
                      </span>
                    </div>

                    {/* Recent Comments */}
                    {item.comments.length > 0 && (
                      <div
                        className={`mt-3 pt-2 border-t ${
                          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
                        }`}
                      >
                        <div className="text-[10px] font-heading font-semibold uppercase tracking-wider mb-1 flex items-center gap-1 text-[#8B8B92]">
                          <MessageSquare className="w-3 h-3" />
                          <span>Student Notes:</span>
                        </div>
                        <div className="space-y-1">
                          {item.comments.slice(0, 2).map((c, i) => (
                            <p
                              key={i}
                              className="text-[11px] italic line-clamp-1 text-[#8B8B92]"
                            >
                              "{c}"
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
