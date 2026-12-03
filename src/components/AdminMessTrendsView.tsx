import React, { useState, useEffect } from 'react';
import {
  TrendingDown,
  Plus,
  Vote,
  MessageSquare,
  CheckCircle2,
  X,
  Send,
  AlertTriangle,
} from 'lucide-react';
import { MessFeedback, MessPoll } from '../types';
import {
  subscribeToAllFeedback,
  subscribeToMessPolls,
  createMessPoll,
} from '../services/messService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';

export const AdminMessTrendsView: React.FC = () => {
  const { userProfile } = useAuth();
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [feedbacks, setFeedbacks] = useState<MessFeedback[]>([]);
  const [polls, setPolls] = useState<MessPoll[]>([]);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);

  // Contextual primary action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: 'New Food Poll',
      icon: <Plus className="w-3.5 h-3.5" />,
      onClick: () => setIsPollModalOpen(true),
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction]);

  // New Poll Form
  const [pollTitle, setPollTitle] = useState('');
  const [pollDesc, setPollDesc] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [isPublishingPoll, setIsPublishingPoll] = useState(false);
  const [pollSuccess, setPollSuccess] = useState(false);

  useEffect(() => {
    const unsubFeedbacks = subscribeToAllFeedback((fbs) => {
      setFeedbacks(fbs);
    });
    const unsubPolls = subscribeToMessPolls((pList) => {
      setPolls(pList);
    });
    return () => {
      unsubFeedbacks();
      unsubPolls();
    };
  }, []);

  const totalFeedbacks = feedbacks.length;
  const lovedCount = feedbacks.filter((f) => f.rating === 'loved').length;
  const okayCount = feedbacks.filter((f) => f.rating === 'okay').length;
  const dislikedCount = feedbacks.filter((f) => f.rating === 'disliked').length;
  const overallSatisfactionRate =
    totalFeedbacks > 0
      ? Math.round(((lovedCount + okayCount * 0.5) / totalFeedbacks) * 100)
      : 0;

  interface MealStat {
    key: string;
    day: string;
    mealType: string;
    preview: string;
    dislikedCount: number;
    dislikedPercent: number;
    total: number;
    scoreAvg: number;
    recentComments: string[];
  }

  const mealMap: Record<string, MessFeedback[]> = {};
  feedbacks.forEach((f) => {
    const key = `${f.day} - ${f.mealType.toUpperCase()}`;
    if (!mealMap[key]) mealMap[key] = [];
    mealMap[key].push(f);
  });

  const mealStats: MealStat[] = Object.entries(mealMap).map(([key, items]) => {
    const total = items.length;
    const disliked = items.filter((i) => i.rating === 'disliked').length;
    const dislikedPercent = Math.round((disliked / total) * 100);
    const sumScore = items.reduce((acc, curr) => acc + curr.score, 0);
    const scoreAvg = Math.round((sumScore / total) * 10) / 10;
    const comments = items.map((i) => i.comment).filter(Boolean) as string[];

    return {
      key,
      day: items[0].day,
      mealType: items[0].mealType,
      preview: items[0].menuItemPreview,
      dislikedCount: disliked,
      dislikedPercent,
      total,
      scoreAvg,
      recentComments: comments,
    };
  });

  mealStats.sort((a, b) => b.dislikedPercent - a.dislikedPercent || a.scoreAvg - b.scoreAvg);
  const poorlyRatedMeals = mealStats.filter((m) => m.dislikedPercent >= 20 || m.scoreAvg < 2.0);

  const handleAddPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleRemovePollOption = (idx: number) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== idx));
    }
  };

  const handleOptionChange = (idx: number, val: string) => {
    const copy = [...pollOptions];
    copy[idx] = val;
    setPollOptions(copy);
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!pollTitle.trim() || validOptions.length < 2) return;

    setIsPublishingPoll(true);
    try {
      await createMessPoll(
        pollTitle,
        pollDesc,
        validOptions,
        userProfile?.displayName || 'Hostel Warden'
      );
      setPollSuccess(true);
      setTimeout(() => {
        setPollSuccess(false);
        setIsPollModalOpen(false);
        setPollTitle('');
        setPollDesc('');
        setPollOptions(['', '']);
      }, 1500);
    } catch (err) {
      console.error('Failed to create poll:', err);
    } finally {
      setIsPublishingPoll(false);
    }
  };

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
            Hostel Dining Hall · Warden Management
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Mess Quality & Feedback Trends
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
                Satisfaction: <strong className="text-[#C08A3E]">{overallSatisfactionRate}%</strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Loved: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{lovedCount}</strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Disliked: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{dislikedCount}</strong>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Watchlist: <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>{poorlyRatedMeals.length}</strong>
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsPollModalOpen(true)}
          className="px-3.5 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Food Poll</span>
        </button>
      </div>

      {/* Critical Watchlist: Poorly Rated Meals Over Time */}
      <div
        className={`p-5 rounded-xl border transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327]'
            : 'bg-white border-[#E4E4E7]'
        }`}
      >
        <div className={`flex items-center justify-between pb-3 border-b mb-4 ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[#C08A3E]" />
            <div>
              <h3 className={`text-base font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                Lowest-Rated Dishes (Watchlist)
              </h3>
              <p className="text-xs text-[#8B8B92] dark:text-[#8B8B92]">
                Flagged for contractor review or recipe improvement
              </p>
            </div>
          </div>
        </div>

        {poorlyRatedMeals.length === 0 ? (
          <div
            className={`py-8 text-center text-xs rounded-lg border ${
              isDark
                ? 'bg-[#0A0A0C] border-[#232327] text-[#8B8B92]'
                : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#6B6B72]'
            }`}
          >
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-2" />
            <span>No recurring poorly-rated meals. Mess satisfaction meets standards.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {poorlyRatedMeals.map((meal) => (
              <div
                key={meal.key}
                className={`p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#C08A3E]/40'
                    : 'bg-[#FAFAFA] border-[#C08A3E]/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-heading font-semibold bg-[#C08A3E] text-[#0A0A0C] uppercase tracking-wider font-mono-data">
                      {meal.dislikedPercent}% Disliked
                    </span>
                    <span className="text-xs font-mono-data text-[#8B8B92]">
                      {meal.key}
                    </span>
                  </div>
                  <p className={`text-xs font-medium ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                    {meal.preview}
                  </p>
                  {meal.recentComments.length > 0 && (
                    <div className="text-[11px] italic flex items-center gap-1 text-[#8B8B92]">
                      <MessageSquare className="w-3 h-3 shrink-0" />
                      <span>"{meal.recentComments[0]}"</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0 sm:text-right">
                  <div>
                    <div className="text-xs font-semibold font-mono-data text-[#C08A3E]">
                      Score: {meal.scoreAvg} / 3.0
                    </div>
                    <div className="text-[10px] text-[#8B8B92] font-mono-data">
                      {meal.total} ratings
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPollTitle(`Should we adjust ${meal.key}?`);
                      setPollDesc(`Residents flagged this meal. Vote on an alternate recipe.`);
                      setPollOptions(['Replace with alternate recipe', 'Keep with improved preparation', 'Change dish entirely']);
                      setIsPollModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-[11px] cursor-pointer transition-colors"
                  >
                    Post Poll
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Polls Management */}
      <div
        className={`p-5 rounded-xl border transition-colors ${
          isDark
            ? 'bg-[#131316] border-[#232327]'
            : 'bg-white border-[#E4E4E7]'
        }`}
      >
        <div className={`flex items-center justify-between pb-3 border-b mb-4 ${
          isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
        }`}>
          <div className="flex items-center gap-2">
            <Vote className="w-5 h-5 text-[#C08A3E]" />
            <div>
              <h3 className={`text-base font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                Menu Polls & Resident Voting
              </h3>
              <p className="text-xs text-[#8B8B92]">
                Track student voting results on dining options
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsPollModalOpen(true)}
            className="text-xs font-heading font-semibold text-[#C08A3E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Poll</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {polls.map((poll) => {
            const voters = poll.voters || {};
            const totalVotes = Object.keys(voters).length;

            return (
              <div
                key={poll.id}
                className={`p-4 rounded-xl border space-y-3 ${
                  isDark
                    ? 'bg-[#0A0A0C] border-[#232327]'
                    : 'bg-[#FAFAFA] border-[#E4E4E7]'
                }`}
              >
                <div>
                  <h4 className={`text-sm font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                    {poll.title}
                  </h4>
                  {poll.description && (
                    <p className="text-xs mt-0.5 text-[#8B8B92]">
                      {poll.description}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  {poll.options.map((opt, idx) => {
                    const count = Object.values(voters).filter((v) => v === idx).length;
                    const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-lg border text-xs relative overflow-hidden ${
                          isDark
                            ? 'bg-[#131316] border-[#232327]'
                            : 'bg-white border-[#E4E4E7]'
                        }`}
                      >
                        <div
                          className={`absolute inset-y-0 left-0 ${
                            isDark ? 'bg-[#C08A3E]/20' : 'bg-[#C08A3E]/15'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative z-10 flex items-center justify-between">
                          <span className="font-medium">{opt}</span>
                          <span className="font-mono-data font-bold text-[#C08A3E]">
                            {pct}% ({count})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[10px] flex items-center justify-between text-[#8B8B92] font-mono-data">
                  <span>Total: {totalVotes} votes</span>
                  <span>Active</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Post New Poll Modal */}
      {isPollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div
            className={`w-full max-w-lg rounded-2xl p-6 border shadow-2xl relative transition-colors ${
              isDark
                ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
                : 'bg-white border-[#E4E4E7] text-[#111113]'
            }`}
          >
            <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
                  <Vote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-heading font-semibold">Create Menu Poll</h3>
                  <p className="text-xs text-[#8B8B92]">
                    Gather student preferences on upcoming dishes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPollModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pollSuccess ? (
              <div className="py-10 text-center flex flex-col items-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-2" />
                <h4 className="text-base font-heading font-semibold">Poll Published</h4>
                <p className="text-xs text-[#8B8B92] mt-1">
                  Students can now vote from their Mess tab.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreatePoll} className="space-y-4 pt-4">
                <div>
                  <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                    Question / Title
                  </label>
                  <input
                    type="text"
                    required
                    value={pollTitle}
                    onChange={(e) => setPollTitle(e.target.value)}
                    placeholder="e.g. Choose Saturday Dinner Special Dish"
                    className={`w-full px-3 py-2 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] ${
                      isDark
                        ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                        : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-heading font-semibold mb-1 text-[#8B8B92]">
                    Context (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={pollDesc}
                    onChange={(e) => setPollDesc(e.target.value)}
                    placeholder="Reason for change..."
                    className={`w-full px-3 py-2 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] resize-none ${
                      isDark
                        ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                        : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113] placeholder-[#8B8B92]'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-heading font-semibold mb-2 text-[#8B8B92]">
                    Options (Min 2, Max 5)
                  </label>
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          value={opt}
                          onChange={(e) => handleOptionChange(idx, e.target.value)}
                          placeholder={`Option ${idx + 1}`}
                          className={`flex-1 px-3 py-1.5 rounded-lg text-xs border focus:outline-none focus:border-[#C08A3E] ${
                            isDark
                              ? 'bg-[#0A0A0C] border-[#232327] text-[#F5F5F5]'
                              : 'bg-[#FAFAFA] border-[#E4E4E7] text-[#111113]'
                          }`}
                        />
                        {pollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemovePollOption(idx)}
                            className="p-1.5 text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {pollOptions.length < 5 && (
                    <button
                      type="button"
                      onClick={handleAddPollOption}
                      className="mt-2 text-xs text-[#C08A3E] hover:underline font-heading font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPollModalOpen(false)}
                    className={`px-4 py-2 text-xs font-heading font-semibold border rounded-lg cursor-pointer ${
                      isDark
                        ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                        : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPublishingPoll}
                    className="px-4 py-2 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish Poll</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
