import React from 'react';
import { getLanguageDirection, t } from '../game/i18n';
import type { AppLanguage } from '../game/types';

interface TitleScreenProps {
  language: AppLanguage;
  onStart: () => void;
  onOpenSettings: () => void;
  onInteractAudio?: () => void;
}

const IraqMapShieldCrest: React.FC<{ className?: string }> = ({ className = 'w-16 h-18' }) => (
  <svg
    viewBox="0 0 92 104"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="titleShieldGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="42%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#a16207" />
      </linearGradient>
      <linearGradient id="titleMapGold" x1="15%" y1="0%" x2="85%" y2="100%">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="55%" stopColor="#eab308" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
      <linearGradient id="titleShieldBg" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#14171d" />
        <stop offset="100%" stopColor="#07090d" />
      </linearGradient>
    </defs>

    {/* Outer heavy gold shield silhouette */}
    <path
      d="M46 4 L84 18 L84 54 C84 74 66 89 46 99 C26 89 8 74 8 54 L8 18 Z"
      fill="url(#titleShieldBg)"
      stroke="url(#titleShieldGold)"
      strokeWidth="4.4"
      strokeLinejoin="round"
    />
    {/* Crisp inner bevel rim */}
    <path
      d="M46 11 L77 23 L77 53 C77 69 62 82 46 91 C30 82 15 69 15 53 L15 23 Z"
      fill="none"
      stroke="rgba(253, 224, 71, 0.28)"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />

    {/* Sculpted Iraq Map Silhouette + Tigris/Euphrates detail */}
    <path
      d="M35 23 L48 24 L56 29 L55 37 L63 45 L62 55 L68 63 L66 71 L58 75 L46 72 L36 62 L24 52 L28 43 L34 36 L32 28 Z"
      fill="url(#titleMapGold)"
      stroke="#fef9c3"
      strokeWidth="0.95"
      strokeLinejoin="round"
    />
    <path
      d="M44 27 C45 36, 48 45, 51 54 C54 61, 59 67, 63 70"
      fill="none"
      stroke="rgba(12, 15, 22, 0.58)"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M36 33 C39 42, 44 52, 54 65"
      fill="none"
      stroke="rgba(12, 15, 22, 0.48)"
      strokeWidth="1.15"
      strokeLinecap="round"
    />
  </svg>
);

const GearIconSvg: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.02 7.02 0 0 0-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58ZM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6Z" />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  language,
  onStart,
  onOpenSettings,
  onInteractAudio,
}) => {
  const dir = getLanguageDirection(language);
  const isLtr = dir === 'ltr';
  const titleText = t(language, 'titleGameName');
  const startLabel = t(language, 'startGame');
  const settingsLabel = t(language, 'settings');

  // Chamfer polygon matching reference image: slanted left edge `/` on RTL, mirrored on LTR
  const primaryPts = isLtr
    ? '1.5,1.5 335,1.5 358.5,58.5 1.5,58.5'
    : '25,1.5 358.5,1.5 358.5,58.5 1.5,58.5';

  return (
    <div
      dir={dir}
      onPointerDown={onInteractAudio}
      className="title-screen-wrap pointer-events-auto absolute inset-0 z-20 overflow-hidden bg-[#0b0e14]"
    >
      {/* Full-bleed Baghdad sunset military parade artwork — vivid and unobstructed */}
      <img
        src="/assets/aistudio/file_00000000f69c821087f1678671b6d30c_324c087a.png"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-[28%_center] sm:object-center select-none pointer-events-none"
      />

      {/* Subtle edge vignette only for crisp text legibility without darkening the sunset artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 86% 24%, rgba(8,10,15,0.42) 0%, rgba(8,10,15,0.14) 24%, rgba(0,0,0,0) 48%)',
        }}
      />

      {/* Mobile portrait bottom edge readability scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,10,14,0.45) 0%, rgba(8,10,14,0) 28%, rgba(8,10,14,0) 68%, rgba(8,10,14,0.72) 100%)',
        }}
      />

      {/* Reference-Matched Right-Edge Overlay */}
      <div className="relative z-10 w-full h-full">
        {/* TOP-RIGHT: Shield Emblem + Double Horizontal Gold Bars + Title Below Bar */}
        <div
          className="title-enter-1 absolute top-[8%] sm:top-[12%] md:top-[13%] right-0 left-0 sm:left-auto flex flex-col items-end pr-3 sm:pr-6 md:pr-9 pl-4"
          dir="rtl"
        >
          <div className="relative flex items-start justify-end gap-2.5 sm:gap-3.5 max-w-full">
            {/* Double golden horizontal bars extending cleanly left & right from behind the shield */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[22px] sm:top-[30px] md:top-[34px] -right-6 sm:-right-10 w-[265px] sm:w-[370px] md:w-[440px] flex flex-col gap-[5px] z-0"
            >
              <div
                className="h-[3.5px] sm:h-[4px] w-full rounded-full shadow-[0_0_12px_rgba(251,191,36,0.75)]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(251,191,36,0) 0%, rgba(251,191,36,0.85) 38%, #fef08a 75%, #f59e0b 100%)',
                }}
              />
              <div
                className="h-[1.5px] w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(245,158,11,0) 6%, rgba(245,158,11,0.75) 45%, #fde047 85%, #d97706 100%)',
                }}
              />
            </div>

            {/* Title positioned cleanly just underneath the left extension of the double gold bars */}
            <h1
              className={`relative z-10 font-display-ar font-black tracking-tight mt-[30px] sm:mt-[42px] md:mt-[48px] select-none ${
                isLtr
                  ? 'text-2xl sm:text-3xl md:text-[2.35rem] leading-[1.08]'
                  : 'text-[1.9rem] sm:text-[2.65rem] md:text-[3.15rem] leading-[1.08]'
              }`}
              style={{
                backgroundImage: 'linear-gradient(180deg, #ffffff 18%, #e2e8f0 74%, #cbd5e1 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.95)) drop-shadow(0 1px 2px rgba(0,0,0,0.9))',
              }}
            >
              {titleText}
            </h1>

            {/* Standalone Gold-Rimmed Iraq Shield Crest (no dark box background) */}
            <div className="relative z-10 shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.88)]">
              <IraqMapShieldCrest className="title-logo-svg w-14 h-16 sm:w-[74px] sm:h-[84px] md:w-[86px] md:h-[98px]" />
            </div>
          </div>
        </div>

        {/* LOWER-RIGHT: Two Wide Chamfered Action Bars (Start Game + Settings) */}
        <div
          className="title-enter-2 absolute bottom-[12%] sm:bottom-[15%] md:bottom-[17%] right-4 left-4 sm:left-auto sm:right-6 md:right-9 w-auto sm:w-[310px] md:w-[356px] flex flex-col gap-3 sm:gap-3.5"
        >
          {/* Primary Gold Chamfered CTA */}
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractAudio?.();
              onStart();
            }}
            className="group relative w-full h-[52px] sm:h-[56px] md:h-[60px] flex items-center cursor-pointer transition-transform duration-150 hover:scale-[1.015] active:scale-[0.985]"
          >
            <svg
              viewBox="0 0 360 60"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full drop-shadow-[0_6px_20px_rgba(0,0,0,0.55)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="startBarGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="32%" stopColor="#f5be18" />
                  <stop offset="100%" stopColor="#ca8a04" />
                </linearGradient>
                <radialGradient id="startBarHighlight" cx="38%" cy="6%" r="55%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.75)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
              </defs>
              <polygon
                points={primaryPts}
                fill="url(#startBarGold)"
                stroke="#fef08a"
                strokeWidth="1.5"
              />
              <polygon points={primaryPts} fill="url(#startBarHighlight)" />
            </svg>

            <span className="relative z-10 w-full grid grid-cols-[28px_1fr_28px] items-center px-5 sm:px-6">
              {/* Icon sits on right edge in RTL (first grid cell in dir=rtl) and left in LTR */}
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#090b0f] justify-self-center transition-transform duration-150 group-hover:scale-110"
                fill="currentColor"
                aria-hidden="true"
              >
                <polygon points="6,3.5 20.5,12 6,20.5" />
              </svg>
              <span className="font-display-ar text-lg sm:text-[1.35rem] font-black text-[#090b0f] tracking-wide text-center">
                {startLabel}
              </span>
              <span aria-hidden="true" />
            </span>
          </button>

          {/* Secondary Dark Charcoal Silver-Bordered Chamfered Button */}
          <button
            type="button"
            data-open-settings="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractAudio?.();
              onOpenSettings();
            }}
            className="group relative w-full h-[52px] sm:h-[56px] md:h-[60px] flex items-center cursor-pointer transition-transform duration-150 hover:scale-[1.015] active:scale-[0.985]"
          >
            <svg
              viewBox="0 0 360 60"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
              aria-hidden="true"
            >
              <polygon
                points={primaryPts}
                fill="rgba(14, 17, 23, 0.82)"
                stroke="rgba(226, 232, 240, 0.72)"
                strokeWidth="1.6"
              />
            </svg>

            <span className="relative z-10 w-full grid grid-cols-[28px_1fr_28px] items-center px-5 sm:px-6 text-white group-hover:text-amber-200 transition-colors">
              <GearIconSvg className="w-5 h-5 sm:w-6 sm:h-6 justify-self-center transition-transform duration-300 group-hover:rotate-45" />
              <span className="font-display-ar text-base sm:text-xl font-bold tracking-wide text-center">
                {settingsLabel}
              </span>
              <span aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
