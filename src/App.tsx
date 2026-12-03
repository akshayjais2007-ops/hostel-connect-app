/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { StudentView } from './components/StudentView';
import { StaffView } from './components/StaffView';
import { AdminView } from './components/AdminView';
import { RoleSelectionModal } from './components/RoleSelectionModal';
import { SOSModal } from './components/SOSModal';
import { NoticeBoardModal } from './components/NoticeBoardModal';
import { HostelSettingsModal } from './components/HostelSettingsModal';
import { AppSplashScreen } from './components/AppSplashScreen';
import { ensureInitialSampleData } from './services/sampleSeedService';

const HOSTEL_STORAGE_KEY = 'hostel_connect_name';

export const sanitizeHostelName = (name: string | null | undefined): string => {
  if (!name) return 'Horizon Hostel';
  // Strip any accidental counter or badge values like +1, +2, etc. that might have been saved into the hostel name
  const cleaned = name
    .replace(/\s*\+\s*\d+\s*/g, ' ')
    .replace(/\s+Connect$/i, '')
    .trim();
  return cleaned || 'Horizon Hostel';
};

const MainApp: React.FC = () => {
  const { currentUser, userProfile, loading, needsRoleSetup } = useAuth();
  const { isDark } = useTheme();
  const { activeTab } = useNavigation();
  const [hostelName, setHostelName] = useState<string>(() => {
    const saved = localStorage.getItem(HOSTEL_STORAGE_KEY);
    const cleaned = sanitizeHostelName(saved);
    if (saved && saved !== cleaned) {
      localStorage.setItem(HOSTEL_STORAGE_KEY, cleaned);
    }
    return cleaned;
  });

  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return !sessionStorage.getItem('horizon_hostel_splash_done');
  });

  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [isNoticeBoardOpen, setIsNoticeBoardOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRoleEditOpen, setIsRoleEditOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      ensureInitialSampleData(userProfile);
    }
  }, [currentUser, userProfile]);

  const handleSplashComplete = () => {
    sessionStorage.setItem('horizon_hostel_splash_done', 'true');
    setShowSplash(false);
  };

  const handleUpdateHostelName = (newName: string) => {
    const cleaned = sanitizeHostelName(newName);
    setHostelName(cleaned);
    localStorage.setItem(HOSTEL_STORAGE_KEY, cleaned);
  };

  if (loading && !showSplash) {
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center gap-3 transition-colors ${
          isDark ? 'bg-[#17181C] text-[#8B8B92]' : 'bg-[#FAFAFA] text-[#6B6B72]'
        }`}
      >
        <div className="w-10 h-10 border-2 border-[#C08A3E] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-heading font-semibold tracking-wide">
          Connecting to {hostelName} Connect...
        </span>
      </div>
    );
  }

  // Not signed in
  if (!currentUser) {
    return (
      <>
        {showSplash && (
          <AppSplashScreen
            hostelName={hostelName}
            onComplete={handleSplashComplete}
          />
        )}
        <LoginView hostelName={hostelName} />
      </>
    );
  }

  const role = userProfile?.role || 'student';

  return (
    <>
      {showSplash && (
        <AppSplashScreen
          hostelName={hostelName}
          onComplete={handleSplashComplete}
        />
      )}
      <div
        className={`min-h-screen flex flex-col transition-colors duration-150 ${
          isDark ? 'bg-[#17181C] text-[#EDEDEF]' : 'bg-[#FAFAFA] text-[#111113]'
        }`}
      >
      {/* Top Navbar: Simplified with Wordmark on left, Contextual Action, Theme Toggle, Bell, Role, Avatar on right */}
      <Navbar
        hostelName={hostelName}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenRoleEdit={() => setIsRoleEditOpen(true)}
      />

      {/* Main Layout Container with Persistent Left Sidebar + Main Content */}
      <div className="flex-1 flex w-full">
        {/* Persistent Left Sidebar: Collapses to mobile bottom nav, with Emergency SOS fixed at bottom */}
        <Sidebar onOpenSOS={() => setIsSOSOpen(true)} />

        {/* Main Content Area: 150ms purposeful crossfade when switching tabs */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 pb-24 md:pb-8 w-full max-w-7xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${role}_${activeTab}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeInOut' }}
              className="w-full"
            >
              {role === 'student' && (
                <StudentView
                  hostelName={hostelName}
                  onOpenSOS={() => setIsSOSOpen(true)}
                />
              )}

              {role === 'staff' && <StaffView />}

              {role === 'admin' && <AdminView hostelName={hostelName} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mandatory First-Time Role & Room Selection Modal */}
      <RoleSelectionModal
        isOpen={needsRoleSetup}
        hostelName={hostelName}
        allowCancel={false}
      />

      {/* Manual Role & Room Edit Modal */}
      <RoleSelectionModal
        isOpen={isRoleEditOpen}
        hostelName={hostelName}
        onClose={() => setIsRoleEditOpen(false)}
        allowCancel={true}
      />

      {/* Emergency SOS Modal */}
      <SOSModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        hostelName={hostelName}
      />

      {/* Notice Board Modal */}
      <NoticeBoardModal
        isOpen={isNoticeBoardOpen}
        onClose={() => setIsNoticeBoardOpen(false)}
        hostelName={hostelName}
      />

      {/* Hostel Branding / Rename Modal */}
      <HostelSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentHostelName={hostelName}
        onSave={handleUpdateHostelName}
      />
    </div>
    </>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NavigationProvider>
          <MainApp />
        </NavigationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
