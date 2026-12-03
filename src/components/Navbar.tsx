import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  GraduationCap,
  Wrench,
  ShieldCheck,
  ChevronDown,
  LogOut,
  SlidersHorizontal,
  DoorOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeToggle } from '../context/ThemeContext';
import { useNavigation } from '../context/NavigationContext';
import { UserRole } from '../types';
import { NotificationsPanel } from './NotificationsPanel';

interface Props {
  hostelName: string;
  onOpenSettings: () => void;
  onOpenRoleEdit: () => void;
}

export const Navbar: React.FC<Props> = ({
  hostelName,
  onOpenSettings,
  onOpenRoleEdit,
}) => {
  const { currentUser, userProfile, signOut, switchRoleForDemo } = useAuth();
  const { isDark } = useTheme();
  const { primaryAction, isSidebarCollapsed, toggleSidebar } = useNavigation();

  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (roleDropdownRef.current && !roleDropdownRef.current.contains(e.target as Node)) {
        setIsRoleMenuOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const currentRole = userProfile?.role || 'student';

  const roleConfig: Record<
    UserRole,
    { label: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    student: {
      label: 'Resident Student',
      icon: GraduationCap,
    },
    staff: {
      label: 'Maintenance Staff',
      icon: Wrench,
    },
    admin: {
      label: 'Hostel Warden',
      icon: ShieldCheck,
    },
  };

  const activeRoleData = roleConfig[currentRole];
  const ActiveRoleIcon = activeRoleData.icon;

  // Clean wordmark name to remove any rogue merged counter/badge values (e.g., '+1')
  const cleanHostelName = (hostelName || 'Horizon Hostel')
    .replace(/\s*\+\s*\d+\s*/g, ' ')
    .replace(/\s+Connect$/i, '')
    .trim() || 'Horizon Hostel';

  return (
    <header
      className={`sticky top-0 z-40 w-full backdrop-blur-md border-b px-3 sm:px-6 py-2.5 transition-colors duration-150 ${
        isDark
          ? 'bg-[#17181C]/95 border-[#232327]'
          : 'bg-[#FAFAFA]/95 border-[#E4E4E7]'
      }`}
    >
      <div className="w-full flex items-center justify-between gap-3">
        {/* Left: Wordmark / Logo + Sidebar Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#C08A3E] text-[#0A0A0C] flex items-center justify-center font-bold shrink-0 shadow-xs">
            <Building2 className="w-4 h-4" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span
                className={`font-heading font-semibold text-sm sm:text-base tracking-tight ${
                  isDark ? 'text-[#EDEDEF]' : 'text-[#111113]'
                }`}
              >
                {cleanHostelName}{' '}<span className="text-[#C08A3E]">Connect</span>
              </span>
            </div>
            <div className="text-[10px] text-[#8B8B92] dark:text-[#8B8B92] leading-none">
              Hostel Operations
            </div>
          </div>

          {/* Desktop Toggle chevron next to the logo */}
          <button
            type="button"
            onClick={toggleSidebar}
            className={`hidden md:inline-flex items-center justify-center p-1.5 ml-1 rounded-lg border transition-colors cursor-pointer ${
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

        {/* Right Header: Contextual action, theme toggle, notification bell, role switcher, avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Contextual Primary Action Button */}
          {primaryAction && (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="px-3 sm:px-3.5 py-1.5 rounded-lg bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] font-heading font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              {primaryAction.icon}
              <span className="hidden sm:inline">{primaryAction.label}</span>
              <span className="sm:hidden">{primaryAction.label.replace('Report Issue', 'Report').replace('Book Slot', 'Book').replace('Post Item', 'Post')}</span>
            </button>
          )}

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Notification Bell */}
          <NotificationsPanel />

          {/* Role Switcher */}
          <div className="relative" ref={roleDropdownRef}>
            <button
              type="button"
              onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg border flex items-center gap-1.5 sm:gap-2 text-xs font-heading font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#131316] border-[#232327] text-[#F5F5F5] hover:border-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] text-[#111113] hover:border-[#8B8B92]'
              }`}
              title="Click to switch role view"
            >
              <ActiveRoleIcon className="w-3.5 h-3.5 text-[#C08A3E]" />
              <span className="hidden md:inline">{activeRoleData.label}</span>
              <span className="md:hidden uppercase text-[10px] font-mono-data">{currentRole}</span>
              <ChevronDown className="w-3 h-3 text-[#8B8B92]" />
            </button>

            <AnimatePresence>
              {isRoleMenuOpen && (
                <div
                  className={`absolute right-0 mt-2 w-52 rounded-xl p-1.5 border z-50 space-y-1 shadow-lg ${
                    isDark
                      ? 'bg-[#131316] border-[#232327]'
                      : 'bg-white border-[#E4E4E7]'
                  }`}
                >
                  <div className="px-2.5 py-1 text-[10px] font-heading font-semibold uppercase tracking-wider text-[#8B8B92]">
                    Switch View
                  </div>

                  {(['student', 'staff', 'admin'] as UserRole[]).map((role) => {
                    const rData = roleConfig[role];
                    const Icon = rData.icon;
                    const isSelected = currentRole === role;

                    return (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          switchRoleForDemo(role);
                          setIsRoleMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-heading font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? isDark
                              ? 'bg-[#0A0A0C] text-[#C08A3E]'
                              : 'bg-[#FAFAFA] text-[#C08A3E]'
                            : isDark
                            ? 'text-[#F5F5F5] hover:bg-[#0A0A0C]'
                            : 'text-[#111113] hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#C08A3E]' : 'text-[#8B8B92]'}`} />
                          <span>{rData.label}</span>
                        </div>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E]" />}
                      </button>
                    );
                  })}

                  <div className={`pt-1 mt-1 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRoleMenuOpen(false);
                        onOpenRoleEdit();
                      }}
                      className={`w-full px-2.5 py-1.5 text-left text-xs font-heading font-semibold rounded-lg transition-colors cursor-pointer ${
                        isDark
                          ? 'text-[#8B8B92] hover:text-[#F5F5F5] hover:bg-[#0A0A0C]'
                          : 'text-[#6B6B72] hover:text-[#111113] hover:bg-[#FAFAFA]'
                      }`}
                    >
                      Configure Details...
                    </button>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Profile / Avatar Menu */}
          <div className="relative" ref={profileDropdownRef}>
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className={`flex items-center gap-1.5 p-1 pl-1.5 pr-1.5 rounded-lg border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#131316] border-[#232327] hover:border-[#8B8B92]'
                  : 'bg-white border-[#E4E4E7] hover:border-[#8B8B92]'
              }`}
              title="User Account"
            >
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'User'}
                  className="w-6 h-6 rounded-md object-cover"
                />
              ) : (
                <div
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-heading font-semibold ${
                    isDark
                      ? 'bg-[#0A0A0C] text-[#F5F5F5]'
                      : 'bg-[#FAFAFA] text-[#111113]'
                  }`}
                >
                  {currentUser?.displayName?.charAt(0) || 'U'}
                </div>
              )}
              <ChevronDown className="w-3 h-3 text-[#8B8B92]" />
            </button>

            <AnimatePresence>
              {isProfileMenuOpen && (
                <div
                  className={`absolute right-0 mt-2 w-60 rounded-xl p-2.5 border z-50 space-y-1.5 shadow-lg ${
                    isDark
                      ? 'bg-[#131316] border-[#232327]'
                      : 'bg-white border-[#E4E4E7]'
                  }`}
                >
                  <div className={`p-2 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                    <div className="font-heading font-semibold text-xs truncate">
                      {userProfile?.displayName || currentUser?.displayName || 'Resident User'}
                    </div>
                    <div className="text-[10px] text-[#8B8B92] truncate mt-0.5">
                      {currentUser?.email}
                    </div>
                    {userProfile?.roomNumber && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-[#C08A3E]">
                        <DoorOpen className="w-3 h-3" />
                        <span>Room: <strong className="font-mono-data">{userProfile.roomNumber}</strong></span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenSettings();
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-heading font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      isDark
                        ? 'text-[#F5F5F5] hover:bg-[#0A0A0C]'
                        : 'text-[#111113] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#8B8B92]" />
                    <span>Hostel Settings</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      onOpenRoleEdit();
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-heading font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                      isDark
                        ? 'text-[#F5F5F5] hover:bg-[#0A0A0C]'
                        : 'text-[#111113] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <DoorOpen className="w-3.5 h-3.5 text-[#8B8B92]" />
                    <span>Change Room / Role</span>
                  </button>

                  <div className={`pt-1 border-t ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
                    <button
                      type="button"
                      onClick={() => signOut()}
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs font-heading font-semibold flex items-center gap-2 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};
