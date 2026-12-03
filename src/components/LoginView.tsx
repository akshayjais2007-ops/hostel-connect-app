import React, { useState } from 'react';
import {
  GraduationCap,
  Wrench,
  WashingMachine,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme, ThemeToggle } from '../context/ThemeContext';
import { Hero3DLogo } from './Hero3DLogo';

interface Props {
  hostelName: string;
}

export const LoginView: React.FC<Props> = ({ hostelName }) => {
  const { signInWithGoogle } = useAuth();
  const { isDark } = useTheme();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const cleanHostelName = (hostelName || 'Horizon Hostel')
    .replace(/\s*\+\s*\d+\s*/g, ' ')
    .replace(/\s+Connect$/i, '')
    .trim() || 'Horizon Hostel';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window === 'undefined') return;
    const x = (e.clientX / window.innerWidth - 0.5) * 2;
    const y = (e.clientY / window.innerHeight - 0.5) * 2;
    setMouseOffset({ x, y });
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request'
      ) {
        return;
      }
      if (err?.code === 'auth/popup-blocked') {
        setError('Popup was blocked by your browser. Please allow popups for this site and try again.');
      } else {
        setError('Sign in with Google encountered an issue. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={`min-h-screen flex flex-col items-center justify-between p-4 sm:p-6 relative overflow-hidden transition-colors duration-150 ${
        isDark ? 'bg-[#0A0A0C] text-[#F5F5F5]' : 'bg-[#FAFAFA] text-[#111113]'
      }`}
    >
      {/* Ambient Background Treatments */}
      {/* 1. Fine dot pattern across full background (underneath) */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px)'
            : 'radial-gradient(rgba(0, 0, 0, 0.07) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          opacity: isDark ? 0.35 : 0.45,
        }}
      />

      {/* 2. Bold Atmospheric Glow Treatment with Drifting Motion & Mouse Responsiveness */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* Main Brass-Amber Atmospheric Glow: Spans top half of viewport, extends visibly down to cards */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate3d(${mouseOffset.x * 24}px, ${mouseOffset.y * 18}px, 0)`,
            transition: 'transform 0.4s cubic-bezier(0.1, 0.4, 0.2, 1)',
          }}
        >
          <div
            className="absolute top-[-40px] sm:top-[-60px] left-1/2 w-[760px] h-[580px] sm:w-[1040px] sm:h-[760px] rounded-[50%] blur-[65px] sm:blur-[85px] animate-glow-drift will-change-transform"
            style={{
              background: isDark
                ? 'radial-gradient(ellipse 70% 65% at 50% 35%, rgba(245, 170, 50, 0.50) 0%, rgba(212, 145, 45, 0.40) 35%, rgba(180, 110, 25, 0.22) 65%, transparent 85%)'
                : 'radial-gradient(ellipse 70% 65% at 50% 35%, rgba(235, 145, 30, 0.44) 0%, rgba(215, 130, 20, 0.32) 36%, rgba(195, 110, 15, 0.18) 65%, transparent 85%)',
            }}
          />
        </div>

        {/* Secondary Cool-Toned Glow (Slate/Blue-Grey): Strongly visible in both light & dark mode */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            transform: `translate3d(${-mouseOffset.x * 16}px, ${-mouseOffset.y * 14}px, 0)`,
            transition: 'transform 0.5s cubic-bezier(0.1, 0.4, 0.2, 1)',
          }}
        >
          <div
            className="absolute -bottom-16 -right-16 sm:-bottom-12 sm:right-[5%] w-[420px] h-[420px] sm:w-[580px] sm:h-[580px] rounded-full blur-[65px] sm:blur-[80px] animate-cool-drift will-change-transform"
            style={{
              background: isDark
                ? 'radial-gradient(circle, rgba(90, 145, 215, 0.30) 0%, rgba(60, 105, 170, 0.18) 42%, rgba(30, 55, 100, 0.07) 70%, transparent 85%)'
                : 'radial-gradient(circle, rgba(40, 115, 220, 0.30) 0%, rgba(65, 135, 225, 0.18) 42%, rgba(100, 160, 235, 0.08) 70%, transparent 85%)',
            }}
          />
        </div>
      </div>

      {/* 3. Ambient Floating Motes / Embers (8 soft drifting particles in amber & slate) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        {/* Mote 1: Warm amber, left */}
        <div
          className="absolute left-[14%] top-[65%] w-2 h-2 rounded-full blur-[2px] animate-mote-1 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(245, 170, 50, 0.65)' : 'rgba(215, 130, 20, 0.55)' }}
        />
        {/* Mote 2: Slate blue, center-left */}
        <div
          className="absolute left-[26%] top-[50%] w-2.5 h-2.5 rounded-full blur-[3px] animate-mote-2 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(148, 163, 184, 0.60)' : 'rgba(60, 120, 210, 0.50)' }}
        />
        {/* Mote 3: Warm amber, upper-left */}
        <div
          className="absolute left-[34%] top-[30%] w-1.5 h-1.5 rounded-full blur-[1.5px] animate-mote-3 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(245, 185, 70, 0.70)' : 'rgba(225, 140, 25, 0.60)' }}
        />
        {/* Mote 4: Warm amber, right of center */}
        <div
          className="absolute left-[68%] top-[45%] w-2 h-2 rounded-full blur-[2px] animate-mote-4 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(245, 170, 50, 0.65)' : 'rgba(215, 130, 20, 0.55)' }}
        />
        {/* Mote 5: Slate blue, lower right */}
        <div
          className="absolute left-[82%] top-[70%] w-2.5 h-2.5 rounded-full blur-[3px] animate-mote-5 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(125, 165, 225, 0.65)' : 'rgba(40, 115, 220, 0.55)' }}
        />
        {/* Mote 6: Warm amber, far right */}
        <div
          className="absolute left-[88%] top-[35%] w-1.5 h-1.5 rounded-full blur-[2px] animate-mote-6 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(245, 170, 50, 0.60)' : 'rgba(215, 130, 20, 0.50)' }}
        />
        {/* Mote 7: Slate blue, bottom center */}
        <div
          className="absolute left-[52%] top-[75%] w-2 h-2 rounded-full blur-[2.5px] animate-mote-7 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(70, 130, 210, 0.50)' }}
        />
        {/* Mote 8: Warm amber, near hero bottom */}
        <div
          className="absolute left-[44%] top-[58%] w-1.5 h-1.5 rounded-full blur-[2px] animate-mote-8 will-change-transform"
          style={{ backgroundColor: isDark ? 'rgba(245, 185, 70, 0.65)' : 'rgba(225, 140, 25, 0.55)' }}
        />
      </div>

      {/* 4. Subtle tactile noise/grain texture overlay (3-4% opacity) */}
      <div
        className="pointer-events-none absolute inset-0 z-[1] select-none"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")',
          opacity: isDark ? 0.038 : 0.028,
        }}
      />

      {/* 5. Vignette: Soft edge darkening (dark mode) / lightening (light mode) */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse at center, transparent 45%, rgba(10, 10, 12, 0.50) 100%)'
            : 'radial-gradient(ellipse at center, transparent 50%, rgba(250, 250, 250, 0.60) 100%)',
        }}
      />

      {/* Top right Theme Toggle */}
      <div className="absolute top-5 right-5 z-20">
        <ThemeToggle />
      </div>

      {/* Spacer to push content down gently */}
      <div className="w-full h-2" />

      {/* Center Main Sign-In Card & Logo */}
      <div className="max-w-md w-full text-center relative z-10 space-y-6 my-auto pt-6">
        {/* 3D Hero Element with Real Depth, Specular Sheen, Dynamic Shadow, and Float */}
        <Hero3DLogo />

        {/* Wordmark and single plain subheading */}
        <div>
          <h1
            className={`font-heading text-3xl sm:text-4xl font-semibold tracking-tight ${
              isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'
            }`}
          >
            {cleanHostelName}{' '}<span className="text-[#C08A3E]">Connect</span>
          </h1>

          <p
            className={`text-sm mt-2 leading-relaxed max-w-sm mx-auto ${
              isDark ? 'text-[#8B8B92]' : 'text-[#6B6B72]'
            }`}
          >
            The unified portal for students, maintenance technicians, and hostel wardens.
          </p>
        </div>

        {error && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium text-left ${
              isDark
                ? 'bg-[#131316] border-red-500/40 text-red-400'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {error}
          </div>
        )}

        {/* Role Previews with visual hierarchy: Student primary, staff/warden secondary */}
        <div className="space-y-2 text-left">
          {/* Student - Visually primary option */}
          <div
            className={`p-3.5 rounded-xl border transition-colors ${
              isDark
                ? 'bg-[#131316] border-[#232327]'
                : 'bg-white border-[#E4E4E7]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#C08A3E]/15 text-[#C08A3E]">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <div className={`font-heading text-sm font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                    Student Resident
                  </div>
                  <div className="text-xs text-[#8B8B92] dark:text-[#8B8B92]">
                    File maintenance requests, book laundry & review mess meals
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-heading font-semibold text-[#C08A3E] uppercase tracking-wider hidden sm:inline-block">
                Primary
              </span>
            </div>
          </div>

          {/* Secondary roles: Staff & Warden in compact row */}
          <div className="grid grid-cols-2 gap-2">
            <div
              className={`p-3 rounded-xl border ${
                isDark
                  ? 'bg-[#131316] border-[#232327]'
                  : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Wrench className="w-4 h-4 text-[#8B8B92]" />
                <span className={`text-xs font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                  Staff
                </span>
              </div>
              <p className="text-[11px] text-[#8B8B92] dark:text-[#8B8B92] leading-snug">
                Manage work orders & floor calls
              </p>
            </div>

            <div
              className={`p-3 rounded-xl border ${
                isDark
                  ? 'bg-[#131316] border-[#232327]'
                  : 'bg-white border-[#E4E4E7]'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-[#8B8B92]" />
                <span className={`text-xs font-heading font-semibold ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                  Warden
                </span>
              </div>
              <p className="text-[11px] text-[#8B8B92] dark:text-[#8B8B92] leading-snug">
                Assign tasks & post notices
              </p>
            </div>
          </div>
        </div>

        {/* Google Sign In Card */}
        <div
          className={`p-6 rounded-2xl border space-y-4 ${
            isDark
              ? 'bg-[#131316] border-[#232327]'
              : 'bg-white border-[#E4E4E7]'
          }`}
        >
          <button
            type="button"
            onClick={handleSignIn}
            disabled={isSigningIn}
            className="w-full py-3.5 px-4 rounded-xl font-heading font-semibold text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer bg-[#C08A3E] hover:bg-[#AA7732] text-[#0A0A0C] disabled:opacity-60 shadow-xs"
          >
            {isSigningIn ? (
              <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="w-4 h-4 ml-1 opacity-70" />
              </>
            )}
          </button>

          <p className="text-xs text-[#6B7280]">
            First-time sign-ins will select their hostel role and room number.
          </p>
        </div>

        {/* Feature row (below sign-in card): What this app actually does */}
        <div className="pt-1">
          <div
            className={`grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 py-2.5 px-3 rounded-xl border transition-colors ${
              isDark
                ? 'bg-[#121215]/80 border-[#202026] text-[#8B8B92]'
                : 'bg-white/80 border-[#E4E4E7] text-[#6B6B72]'
            }`}
          >
            <div className="flex items-center gap-2 justify-center py-1">
              <Wrench className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium tracking-tight">Report Issues</span>
            </div>
            <div className="flex items-center gap-2 justify-center py-1">
              <WashingMachine className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium tracking-tight">Book Laundry</span>
            </div>
            <div className="flex items-center gap-2 justify-center py-1">
              <Megaphone className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium tracking-tight">Get Notices</span>
            </div>
            <div className="flex items-center gap-2 justify-center py-1">
              <ShieldAlert className="w-3.5 h-3.5 text-[#C08A3E] shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium tracking-tight">Emergency SOS</span>
            </div>
          </div>
        </div>

        {/* Understated capability note */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-[#6B7280]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#C08A3E]" /> Real-time status sync
          </span>
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#C08A3E]" /> Instant notification alerts
          </span>
        </div>
      </div>

      {/* Footer: Quiet line at bottom of the page */}
      <footer className="mt-8 pb-3 text-center text-xs tracking-wide relative z-10 text-[#6B7280] dark:text-[#52525B]">
        Horizon Hostel Connect · Campus Hostel Operations
      </footer>
    </div>
  );
};
