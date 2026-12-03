import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Home,
  Wrench,
  Utensils,
  Megaphone,
  PackageSearch,
  WashingMachine,
  Sparkles,
  ShieldAlert,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { useUnreadNotices } from '../hooks/useUnreadNotices';
import { useActiveSOSAlerts } from '../hooks/useActiveSOSAlerts';

interface Props {
  onOpenSOS: () => void;
}

export const Sidebar: React.FC<Props> = ({ onOpenSOS }) => {
  const { userProfile } = useAuth();
  const { isDark } = useTheme();
  const { activeTab, setActiveTab, isSidebarCollapsed, toggleSidebar } = useNavigation();
  const { unreadCount: unreadNoticesCount } = useUnreadNotices();
  const { activeCount: activeSOSCount } = useActiveSOSAlerts();

  const [hoveredTooltip, setHoveredTooltip] = useState<{
    label: string;
    badge?: string | number | null;
    top: number;
  } | null>(null);

  const role = userProfile?.role || 'student';

  const navItems = [
    {
      id: 'home',
      label: 'Home',
      shortLabel: 'Home',
      icon: Home,
      badge: null,
    },
    {
      id: 'maintenance',
      label: role === 'staff' ? 'Tasks & Maintenance' : 'Maintenance',
      shortLabel: 'Tasks',
      icon: Wrench,
      badge: null,
    },
    {
      id: 'mess',
      label: role === 'admin' ? 'Mess & Trends' : 'Mess & Menu',
      shortLabel: 'Mess',
      icon: Utensils,
      badge: null,
    },
    {
      id: 'notices',
      label: 'Notices',
      shortLabel: 'Notices',
      icon: Megaphone,
      badge: unreadNoticesCount > 0 ? (unreadNoticesCount > 9 ? '9+' : unreadNoticesCount) : null,
      badgeColor: 'bg-[#C08A3E] text-white',
    },
    {
      id: 'lostfound',
      label: 'Lost & Found',
      shortLabel: 'Lost & Found',
      icon: PackageSearch,
      badge: null,
    },
    ...(role === 'admin'
      ? [
          {
            id: 'alerts',
            label: 'Live Alerts',
            shortLabel: 'Alerts',
            icon: ShieldAlert,
            badge: activeSOSCount > 0 ? activeSOSCount : null,
            badgeColor: 'bg-red-600 text-white animate-pulse',
          },
        ]
      : [
          {
            id: 'laundry',
            label: 'Laundry',
            shortLabel: 'Laundry',
            icon: WashingMachine,
            badge: null,
          },
          {
            id: 'housekeeping',
            label: 'Housekeeping',
            shortLabel: 'Rooms',
            icon: Sparkles,
            badge: null,
          },
        ]),
  ];

  const handleMouseEnter = (
    e: React.MouseEvent<HTMLElement>,
    label: string,
    badge?: string | number | null
  ) => {
    if (!isSidebarCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredTooltip({
      label,
      badge,
      top: rect.top + rect.height / 2,
    });
  };

  const handleMouseLeave = () => {
    setHoveredTooltip(null);
  };

  return (
    <>
      {/* Desktop Persistent Left Sidebar: Collapsible with ~200ms smooth width animation */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r transition-[width] duration-200 ease-in-out sticky top-[3.65rem] h-[calc(100vh-3.65rem)] z-30 ${
          isSidebarCollapsed ? 'w-16' : 'w-60 lg:w-64'
        } ${
          isDark
            ? 'bg-[#17181C] border-[#232327]'
            : 'bg-[#FAFAFA] border-[#E4E4E7]'
        }`}
      >
        {/* Top Header with small chevron toggle button near top of sidebar, below logo */}
        <div
          className={`h-12 flex items-center px-3 border-b shrink-0 transition-colors duration-150 ${
            isSidebarCollapsed ? 'justify-center' : 'justify-between'
          } ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}
        >
          {!isSidebarCollapsed && (
            <span className="text-[10px] font-heading font-semibold uppercase tracking-wider text-[#8B8B92] truncate select-none">
              Operations
            </span>
          )}

          <button
            type="button"
            onClick={toggleSidebar}
            onMouseEnter={(e) =>
              handleMouseEnter(
                e,
                isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
              )
            }
            onMouseLeave={handleMouseLeave}
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#232327] hover:border-[#8B8B92] bg-[#131316] text-[#8B8B92] hover:text-[#F5F5F5]'
                : 'border-[#E4E4E7] hover:border-[#8B8B92] bg-white text-[#6B6B72] hover:text-[#111113]'
            }`}
            title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5 text-[#C08A3E]" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5 text-current" />
            )}
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 py-3 px-2 space-y-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                onMouseEnter={(e) => handleMouseEnter(e, item.label, item.badge)}
                onMouseLeave={handleMouseLeave}
                className={`w-full relative flex items-center rounded-xl font-heading font-semibold text-xs lg:text-sm transition-colors duration-150 cursor-pointer ${
                  isSidebarCollapsed
                    ? 'justify-center h-10 px-0'
                    : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'text-[#C08A3E]'
                    : isDark
                    ? 'text-[#8B8B92] hover:text-[#F5F5F5] hover:bg-[#131316]'
                    : 'text-[#6B6B72] hover:text-[#111113] hover:bg-white'
                }`}
                title={isSidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
              >
                {/* Sliding active highlight */}
                {isActive && (
                  <motion.div
                    layoutId="active-sidebar-pill"
                    className="absolute inset-0 rounded-xl bg-[#C08A3E]/10 border border-[#C08A3E]/30 shadow-xs pointer-events-none"
                    transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                  />
                )}

                <div
                  className={`flex items-center min-w-0 z-10 ${
                    isSidebarCollapsed ? 'justify-center' : 'gap-3'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive ? 'text-[#C08A3E]' : 'text-current'
                    }`}
                  />
                  {!isSidebarCollapsed && (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  )}
                </div>

                {/* Collapsed dot badge */}
                {isSidebarCollapsed && item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`absolute top-1.5 right-2 w-2 h-2 rounded-full z-10 ${
                      item.badgeColor?.includes('bg-red') ? 'bg-red-500 animate-pulse' : 'bg-[#C08A3E]'
                    }`}
                  />
                )}

                {/* Expanded full badge */}
                {!isSidebarCollapsed && item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono-data text-[10px] font-bold shrink-0 z-10 ${
                      item.badgeColor || 'bg-[#C08A3E] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom fixed Emergency SOS Button: Stays clearly visible in collapsed state too (icon only, still red) */}
        <div
          className={`p-2.5 border-t shrink-0 ${
            isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'
          }`}
        >
          <button
            type="button"
            onClick={onOpenSOS}
            onMouseEnter={(e) => handleMouseEnter(e, 'Emergency SOS')}
            onMouseLeave={handleMouseLeave}
            className={`w-full group flex items-center rounded-xl bg-red-600/10 hover:bg-red-600 border border-red-500/30 text-red-500 hover:text-white transition-all duration-150 cursor-pointer font-heading font-semibold text-xs tracking-wide shadow-sm ${
              isSidebarCollapsed
                ? 'justify-center h-10 px-0'
                : 'justify-between px-3.5 py-2.5'
            }`}
            title="Emergency SOS: Trigger Distress Beacon"
            aria-label="Emergency SOS"
          >
            <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
              <AlertOctagon className="w-4 h-4 text-red-500 group-hover:text-white shrink-0 animate-pulse" />
              {!isSidebarCollapsed && <span>Emergency SOS</span>}
            </div>
            {!isSidebarCollapsed && (
              <span className="w-2 h-2 rounded-full bg-red-500 group-hover:bg-white animate-ping" />
            )}
          </button>
        </div>
      </aside>

      {/* Floating Hover Tooltip in Collapsed State (Fixed so it is never clipped by sidebar overflow) */}
      {isSidebarCollapsed && hoveredTooltip && (
        <div
          className="hidden md:flex fixed z-50 items-center pointer-events-none transition-opacity duration-150"
          style={{
            left: '4.75rem',
            top: `${hoveredTooltip.top}px`,
            transform: 'translateY(-50%)',
          }}
        >
          {/* Arrow */}
          <div
            className={`w-0 h-0 border-y-4 border-y-transparent border-r-4 ${
              isDark ? 'border-r-[#131316]' : 'border-r-white'
            }`}
          />
          {/* Tooltip Content */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-heading font-semibold shadow-lg whitespace-nowrap ${
              hoveredTooltip.label.includes('SOS')
                ? 'bg-red-600 text-white border-red-500'
                : isDark
                ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
                : 'bg-white border-[#E4E4E7] text-[#111113]'
            }`}
          >
            <span>{hoveredTooltip.label}</span>
            {hoveredTooltip.badge !== null && hoveredTooltip.badge !== undefined && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full font-mono-data text-[10px] font-bold bg-[#C08A3E] text-white">
                {hoveredTooltip.badge}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar: Collapsed on mobile widths with SOS item */}
      <nav
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md px-1 py-1.5 flex items-center justify-around transition-colors ${
          isDark
            ? 'bg-[#17181C]/95 border-[#232327]'
            : 'bg-[#FAFAFA]/95 border-[#E4E4E7]'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-0.5 rounded-lg transition-colors relative cursor-pointer ${
                isActive
                  ? 'text-[#C08A3E]'
                  : isDark
                  ? 'text-[#8B8B92]'
                  : 'text-[#6B6B72]'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="active-mobile-pill"
                  className="absolute inset-0 rounded-lg bg-[#C08A3E]/15 -z-10"
                  transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                />
              )}
              <Icon className="w-4 h-4 z-10" />
              <span className="text-[10px] font-heading font-semibold mt-0.5 truncate max-w-[56px] z-10">
                {item.shortLabel}
              </span>
              {item.badge !== null && item.badge !== undefined && (
                <span className="absolute top-0 right-2 w-2 h-2 rounded-full bg-[#C08A3E] z-10" />
              )}
            </button>
          );
        })}

        {/* Mobile SOS button */}
        <button
          type="button"
          onClick={onOpenSOS}
          className="flex flex-col items-center justify-center py-1 px-1.5 rounded-lg text-red-500 cursor-pointer"
          title="Emergency SOS"
        >
          <AlertOctagon className="w-4 h-4 animate-pulse text-red-500" />
          <span className="text-[10px] font-heading font-bold mt-0.5">SOS</span>
        </button>
      </nav>
    </>
  );
};
