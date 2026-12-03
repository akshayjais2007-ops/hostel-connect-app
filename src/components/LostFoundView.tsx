import React, { useState, useEffect, useMemo } from 'react';
import {
  PackageSearch,
  Search,
  Plus,
  HelpCircle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { LostFoundItem, LostFoundCategory, LostFoundType, UserRole } from '../types';
import { LostFoundCard } from './LostFoundCard';
import { PostLostFoundModal } from './PostLostFoundModal';
import { LostFoundDetailModal } from './LostFoundDetailModal';
import {
  subscribeToLostFound,
  markLostFoundItemClaimed,
  deleteLostFoundItem,
} from '../services/lostFoundService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';

interface Props {
  userRole?: UserRole;
}

export const LostFoundView: React.FC<Props> = () => {
  const { isDark } = useTheme();
  const { setPrimaryAction } = useNavigation();

  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'All' | 'Lost' | 'Found' | 'Resolved'>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LostFoundCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postInitialType, setPostInitialType] = useState<LostFoundType>('Lost');
  const [selectedItem, setSelectedItem] = useState<LostFoundItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<LostFoundItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToLostFound((all) => {
      setItems(all);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const openPostModal = (type: LostFoundType) => {
    setPostInitialType(type);
    setIsPostModalOpen(true);
  };

  // Register contextual action for top bar
  useEffect(() => {
    setPrimaryAction({
      label: 'Post Item',
      icon: <Plus className="w-3.5 h-3.5" />,
      onClick: () => openPostModal('Lost'),
    });
    return () => setPrimaryAction(null);
  }, [setPrimaryAction]);

  const handleMarkClaimed = async (item: LostFoundItem, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await markLostFoundItemClaimed(item.id);
    } catch (err) {
      console.error('Failed to mark item claimed:', err);
    }
  };

  const handleRemove = (item: LostFoundItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setItemToDelete(item);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await deleteLostFoundItem(itemToDelete.id);
      setItemToDelete(null);
    } catch (err) {
      console.error('Failed to delete item:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter === 'Lost' && item.type !== 'Lost') return false;
      if (typeFilter === 'Found' && item.type !== 'Found') return false;
      if (typeFilter === 'Resolved' && item.status !== 'Resolved') return false;

      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.userName.toLowerCase().includes(query) ||
          (item.userRoom && item.userRoom.toLowerCase().includes(query))
        );
      }

      return true;
    });
  }, [items, typeFilter, categoryFilter, searchQuery]);

  const lostCount = items.filter((i) => i.type === 'Lost' && i.status !== 'Resolved').length;
  const foundCount = items.filter((i) => i.type === 'Found' && i.status !== 'Resolved').length;
  const resolvedCount = items.filter((i) => i.status === 'Resolved').length;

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
            Community Registry · Campus Hostel
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1
              className={`text-xl sm:text-2xl font-heading font-semibold tracking-tight ${
                isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
              }`}
            >
              Lost & Found Items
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
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  {lostCount}
                </strong>{' '}
                Lost
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  {foundCount}
                </strong>{' '}
                Found
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono-data border ${
                  isDark
                    ? 'bg-[#131316] border-[#232327] text-[#8B8B92]'
                    : 'bg-white border-[#E4E4E7] text-[#6B6B72]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                <strong className={isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}>
                  {resolvedCount}
                </strong>{' '}
                Claimed
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openPostModal('Lost')}
            className={`py-1.5 px-3 rounded-lg border text-xs font-heading font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] hover:border-[#8B8B92]'
                : 'bg-white border-[#E4E4E7] text-[#111113] hover:border-[#8B8B92]'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#C08A3E]" />
            <span>I Lost</span>
          </button>

          <button
            type="button"
            onClick={() => openPostModal('Found')}
            className="py-1.5 px-3 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>I Found</span>
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8B8B92] absolute left-3.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by item name, room, location, keywords..."
              className={`w-full pl-9 pr-8 py-2 rounded-lg border text-xs focus:outline-none focus:border-[#C08A3E] transition-colors ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] placeholder-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#111113] placeholder-[#6B6B72]'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2 text-[#8B8B92] hover:text-[#111113] dark:hover:text-[#F5F5F5]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Status / Type Filters: Visually lighter row with text / underline */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-1 max-w-full">
            {(['All', 'Lost', 'Found', 'Resolved'] as const).map((t) => {
              const isSelected = typeFilter === t;
              const count =
                t === 'All' ? items.length : t === 'Lost' ? lostCount : t === 'Found' ? foundCount : resolvedCount;
              const label = t === 'Resolved' ? 'Claimed' : t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`text-xs font-heading font-semibold transition-colors cursor-pointer whitespace-nowrap pb-1 border-b ${
                    isSelected
                      ? 'text-[#C08A3E] border-[#C08A3E]'
                      : isDark
                      ? 'text-[#8B8B92] border-transparent hover:text-[#F5F5F5]'
                      : 'text-[#6B6B72] border-transparent hover:text-[#111113]'
                  }`}
                >
                  {label} ({count})
                </button>
              );
            })}
          </div>

          {/* Category Filter Chips - Lighter secondary row */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-heading font-semibold text-[#8B8B92] mr-1 uppercase tracking-wider shrink-0">
              Category:
            </span>
            {(['All', 'Electronics', 'Clothing & Footwear', 'Documents & IDs', 'Keys & Wallets', 'Books & Stationery', 'Other'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`py-1 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#C08A3E]/15 text-[#C08A3E] font-heading font-semibold'
                      : isDark
                      ? 'text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Items Grid - Unboxed: directly on page background */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-8 h-8 border-2 border-[#C08A3E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#8B8B92]">Loading reported items...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-20 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-[#C08A3E]/10 flex items-center justify-center text-[#C08A3E] mb-3">
            <PackageSearch className="w-6 h-6" />
          </div>
          <h3 className={`font-heading text-base font-semibold mb-1.5 ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
            No Items Found
          </h3>
          <p className="text-xs max-w-sm text-[#8B8B92] leading-relaxed mb-6">
            {typeFilter === 'Lost'
              ? 'No active lost items reported. That’s great news!'
              : typeFilter === 'Found'
              ? 'No found articles currently listed.'
              : 'Try changing your search terms or filter selection.'}
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => openPostModal('Lost')}
              className={`py-1.5 px-3.5 rounded-lg border text-xs font-heading font-semibold cursor-pointer ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] hover:border-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#111113] hover:border-[#8B8B92]'
              }`}
            >
              Report Lost Item
            </button>
            <button
              type="button"
              onClick={() => openPostModal('Found')}
              className="py-1.5 px-3.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs cursor-pointer shadow-xs"
            >
              Report Found Item
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <LostFoundCard
              key={item.id}
              item={item}
              onClick={() => setSelectedItem(item)}
              onMarkClaimed={(e) => handleMarkClaimed(item, e)}
              onRemove={(e) => handleRemove(item, e)}
            />
          ))}
        </div>
      )}

      {/* Post Modal */}
      <PostLostFoundModal
        isOpen={isPostModalOpen}
        onClose={() => setIsPostModalOpen(false)}
        initialType={postInitialType}
      />

      {/* Detail Modal */}
      <LostFoundDetailModal
        item={selectedItem}
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
      />

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm border rounded-2xl p-6 transition-colors ${
              isDark ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]' : 'bg-white border-[#E4E4E7] text-[#111113]'
            }`}
          >
            <div className="text-center space-y-3">
              <div className="w-10 h-10 rounded-xl bg-black/5 dark:bg-white/5 text-[#8B8B92] flex items-center justify-center mx-auto">
                <Trash2 className="w-5 h-5" />
              </div>

              <h3 className="font-heading text-base font-semibold">Remove Lost & Found Listing?</h3>
              <p className="text-xs text-[#8B8B92] leading-relaxed">
                Are you sure you want to remove the post for <strong>"{itemToDelete.title}"</strong>? This action cannot be undone.
              </p>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemToDelete(null)}
                  disabled={isDeleting}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-heading font-semibold cursor-pointer ${
                    isDark
                      ? 'border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5]'
                      : 'border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113]'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs cursor-pointer transition-colors"
                >
                  {isDeleting ? 'Removing...' : 'Confirm Remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
