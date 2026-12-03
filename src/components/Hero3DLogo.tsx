import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Building2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const Hero3DLogo: React.FC = () => {
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);

  // Tilt state in degrees
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isNear, setIsNear] = useState(false);
  const [canTilt, setCanTilt] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Check pointer capability (touch vs mouse) and prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(motionQuery.matches);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };
    motionQuery.addEventListener('change', handleMotionChange);

    // Only allow mouse tilt on devices with hover and fine pointer (not touch)
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    setCanTilt(hoverQuery.matches);

    const handleHoverChange = (e: MediaQueryListEvent) => {
      setCanTilt(e.matches);
    };
    hoverQuery.addEventListener('change', handleHoverChange);

    return () => {
      motionQuery.removeEventListener('change', handleMotionChange);
      hoverQuery.removeEventListener('change', handleHoverChange);
    };
  }, []);

  // Proximity & mousemove tracking
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!canTilt || reducedMotion || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // Distance from center (-1 to 1)
      const mouseX = (e.clientX - centerX) / (rect.width / 2);
      const mouseY = (e.clientY - centerY) / (rect.height / 2);

      // Max tilt of ±13 degrees
      const maxTilt = 13;
      const targetRotateY = Math.max(-maxTilt, Math.min(maxTilt, mouseX * maxTilt));
      const targetRotateX = Math.max(-maxTilt, Math.min(maxTilt, -mouseY * maxTilt));

      setTilt({ x: targetRotateX, y: targetRotateY });
      setIsNear(true);
    },
    [canTilt, reducedMotion]
  );

  const handleMouseLeave = useCallback(() => {
    if (!canTilt) return;
    setIsNear(false);
    setTilt({ x: 0, y: 0 });
  }, [canTilt]);

  // Specular sheen position based on tilt
  // When tilted left (y < 0), light catches the right edge, etc.
  const lightX = 50 + tilt.y * 3;
  const lightY = 50 - tilt.x * 3;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-center justify-center mx-auto cursor-default select-none py-2"
      style={{
        perspective: '900px',
        width: '180px',
        height: '110px',
      }}
      aria-label="Horizon Hostel Connect Logo"
    >
      {/* Gentle Floating Wrapper */}
      <div
        className={`relative flex flex-col items-center justify-center ${
          !reducedMotion && !isNear ? 'animate-hero-float' : ''
        }`}
        style={{
          transformStyle: 'preserve-3d',
          transition: isNear ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out',
        }}
      >
        {/* Physical 3D Object Card */}
        <div
          className={`relative w-20 h-20 rounded-2xl flex items-center justify-center border transition-[border-color,background-color] duration-150 ${
            isDark
              ? 'bg-[#151518] border-[#2E2E34] shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
              : 'bg-white border-[#E4E4E7] shadow-[0_8px_24px_rgba(0,0,0,0.08)]'
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transition: isNear ? 'transform 0.12s cubic-bezier(0.2, 0, 0.2, 1)' : 'transform 0.6s ease-out',
          }}
        >
          {/* Specular sheen layer that shifts with tilt */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none overflow-hidden transition-opacity duration-300"
            style={{
              opacity: isNear ? 0.85 : 0.35,
              background: `radial-gradient(circle at ${lightX}% ${lightY}%, ${
                isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.6)'
              } 0%, transparent 65%)`,
            }}
          />

          {/* Subtle rim highlight along the beveled border */}
          <div
            className="absolute inset-0 rounded-2xl pointer-events-none"
            style={{
              boxShadow: isDark
                ? 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.1), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.4)'
                : 'inset 0 1px 1px 0 rgba(255, 255, 255, 0.9), inset 0 -1px 1px 0 rgba(0, 0, 0, 0.05)',
            }}
          />

          {/* Elevated Brass Medallion in 3D Z-Space */}
          <div
            className="w-13 h-13 rounded-xl bg-gradient-to-br from-[#D49E50] via-[#C08A3E] to-[#A3712C] text-[#0A0A0C] flex items-center justify-center font-bold relative"
            style={{
              transform: 'translateZ(20px)',
              boxShadow: isDark
                ? '0 6px 14px -2px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 1px rgba(0,0,0,0.3)'
                : '0 6px 14px -2px rgba(192, 138, 62, 0.35), inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 1px rgba(0,0,0,0.2)',
            }}
          >
            {/* Building Icon with elevation and drop shadow */}
            <Building2
              className="w-7 h-7 text-[#0A0A0C] drop-shadow-[0_2px_3px_rgba(0,0,0,0.25)]"
              strokeWidth={2.2}
              style={{
                transform: 'translateZ(10px)',
              }}
            />
          </div>
        </div>

        {/* Soft Drop Shadow beneath the physical object that shifts subtly with tilt and float */}
        <div
          className="absolute -bottom-5 pointer-events-none transition-all duration-150"
          style={{
            width: '64px',
            height: '14px',
            borderRadius: '50%',
            filter: 'blur(7px)',
            backgroundColor: isDark ? 'rgba(0, 0, 0, 0.75)' : 'rgba(0, 0, 0, 0.16)',
            transform: `translateX(${-tilt.y * 1.4}px) translateY(${tilt.x * 0.8}px) scale(${
              isNear ? 0.95 : 1
            })`,
          }}
        />
      </div>
    </div>
  );
};
