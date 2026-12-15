import React from 'react';
import { AnimationData, HrAnimationStyle } from '../types';
import { AutoScalingText } from './AutoScalingText';

interface HomeRunAnimationOverlayProps {
  animation: AnimationData;
  styleVariant?: HrAnimationStyle;
  variant: 'broadcast' | 'fullscreen' | 'preview';
  language: 'en' | 'zh' | 'ja';
  teamName: string;
  playerName: string;
  teamColor: string;
}

const getHrLabels = (type: AnimationData['type'], language: 'en' | 'zh' | 'ja') => {
  const mainTitle =
    type === 'homerun'
      ? language === 'zh'
        ? '陽春砲'
        : language === 'ja'
        ? 'ソロホームラン'
        : 'HOMERUN!'
      : type === '2-run-homer'
      ? language === 'zh'
        ? '兩分砲'
        : language === 'ja'
        ? '2ランホームラン'
        : '2-RUN HOMER!'
      : type === '3-run-homer'
      ? language === 'zh'
        ? '三分砲'
        : language === 'ja'
        ? '3ランホームラン'
        : '3-RUN HOMER!'
      : language === 'zh'
      ? '滿貫砲'
      : language === 'ja'
      ? '満塁ホームラン'
      : 'GRAND SLAM!';

  const subTitle =
    type === 'homerun'
      ? 'SOLO HOME RUN'
      : type === '2-run-homer'
      ? '2-RUN HOME RUN'
      : type === '3-run-homer'
      ? '3-RUN HOME RUN'
      : 'GRAND SLAM';

  return { mainTitle, subTitle };
};

const getBrightDiamondColor = (color: string): string => {
  const trimmed = (color || '').trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed);
  if (!hexMatch) return trimmed || '#60a5fa';

  let hex = hexMatch[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);

  // Perceived brightness (0..1)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.45) return `#${hex}`;

  // Convert RGB -> HSL to preserve team hue while lifting lightness for dark colors
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }

  if (s < 0.08) {
    // Near-black / charcoal teams -> crisp luminous silver
    l = Math.max(l, 0.76);
  } else {
    s = Math.min(0.9, Math.max(s, 0.72));
    l = Math.min(0.74, Math.max(l, 0.62 + (0.45 - lum) * 0.16));
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const rOut = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const gOut = Math.round(hue2rgb(p, q, h) * 255);
  const bOut = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);

  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(rOut)}${toHex(gOut)}${toHex(bOut)}`;
};

export const HomeRunAnimationOverlay: React.FC<HomeRunAnimationOverlayProps> = ({
  animation,
  styleVariant = 'launch-arc',
  variant,
  language,
  teamName,
  playerName,
  teamColor,
}) => {
  const isCompact = variant === 'broadcast' || variant === 'preview';
  const isBroadcast = variant === 'broadcast';
  const isPreview = variant === 'preview';
  const safeColor = teamColor || '#3b82f6';
  const brightDiamondColor = getBrightDiamondColor(safeColor);
  const { mainTitle, subTitle } = getHrLabels(animation.type, language);

  const outerAnimStyle = animation.isLocked
    ? 'none'
    : animation.isExiting
    ? 'hrFadeOut 0.5s ease-in-out forwards'
    : 'hrFadeOut 0.5s ease-in-out 4.5s forwards';

  const containerOutroStyle = animation.isLocked
    ? 'none'
    : animation.isExiting
    ? 'hrOutroContainer 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards'
    : 'hrOutroContainer 0.5s cubic-bezier(0.4, 0, 0.2, 1) 4.5s forwards';

  const titleColorClass =
    animation.type === 'homerun'
      ? 'text-white'
      : animation.type === '2-run-homer'
      ? 'text-yellow-200'
      : animation.type === '3-run-homer'
      ? 'text-orange-400'
      : 'text-transparent bg-clip-text bg-gradient-to-b from-red-500 via-amber-400 to-yellow-200';

  const renderSharedKeyframes = () => (
    <style>{`
      @keyframes hrFadeOut {
        0% { opacity: 1; }
        100% { opacity: 0; }
      }
      @keyframes hrOutroContainer {
        0% { opacity: 1; transform: scale(1); }
        100% { opacity: 0; transform: scale(0.92); }
      }
      @keyframes hrShiftDownBroadcast {
        0% { transform: translateY(0); }
        100% { transform: translateY(16px); }
      }
      @keyframes hrShiftDownPreview {
        0% { transform: translateY(0); }
        100% { transform: translateY(20px); }
      }
      @keyframes hrShiftDownFullscreen {
        0% { transform: translateY(0); }
        100% { transform: translateY(40px); }
      }
      @keyframes hrExpandCircle {
        0% { width: 0; height: 0; opacity: 0.85; }
        100% { width: 150vw; height: 150vw; opacity: 0; }
      }
      @keyframes hrRevealUp {
        0% { transform: translateY(100%); opacity: 0; }
        100% { transform: translateY(0); opacity: 1; }
      }
      @keyframes hrPopScale {
        0% { transform: scale(0.5); opacity: 0; }
        70% { transform: scale(1.1); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }
      /* Style 2: Stadium Flash (Broadcast Slash) */
      @keyframes hrSlashBeam {
        0% { transform: translateX(-130%) skewX(-22deg); opacity: 0; }
        20% { opacity: 0.95; }
        100% { transform: translateX(150%) skewX(-22deg); opacity: 0; }
      }
      @keyframes hrBannerSlam {
        0% { transform: translateX(-28%) scale(1.22) skewX(-12deg); opacity: 0; }
        60% { transform: translateX(2%) scale(0.98) skewX(-12deg); opacity: 1; }
        100% { transform: translateX(0) scale(1) skewX(-12deg); opacity: 1; }
      }
      @keyframes hrSheenSweep {
        0% { transform: translateX(-140%) skewX(-20deg); opacity: 0; }
        25% { opacity: 0.8; }
        100% { transform: translateX(220%) skewX(-20deg); opacity: 0; }
      }
      @keyframes hrRailLeft {
        0% { transform: translateX(-110%) skewX(-12deg); opacity: 0; }
        100% { transform: translateX(0) skewX(-12deg); opacity: 1; }
      }
      @keyframes hrRailRight {
        0% { transform: translateX(110%) skewX(-12deg); opacity: 0; }
        100% { transform: translateX(0) skewX(-12deg); opacity: 1; }
      }
      @keyframes hrNameplateIn {
        0% { transform: translateY(18px) skewX(-12deg); opacity: 0; }
        100% { transform: translateY(0) skewX(-12deg); opacity: 1; }
      }
      @keyframes hrSpeedStreak {
        0% { transform: translateX(-100%); opacity: 0; }
        35% { opacity: 0.7; }
        100% { transform: translateX(120%); opacity: 0; }
      }
      /* Style 3: Launch Arc & Diamond Fireworks */
      @keyframes hrArcPathDraw {
        0% { stroke-dashoffset: 360; opacity: 0.35; }
        35% { opacity: 1; }
        100% { stroke-dashoffset: 0; opacity: 1; }
      }
      @keyframes hrArcDimAfterBase {
        0% { opacity: 1; }
        100% { opacity: 0.3; }
      }
      @keyframes hrBaseDiamondBurst {
        0% { transform: rotate(45deg) scale(0.18); opacity: 0; }
        24% { opacity: 0.56; }
        70% { opacity: 0.36; }
        100% { transform: rotate(45deg) scale(1.85); opacity: 0; }
      }
      @keyframes hrBaseCenterFlash {
        0% { transform: rotate(45deg) scale(0.3); opacity: 0; }
        25% { transform: rotate(45deg) scale(1.25); opacity: 0.6; }
        100% { transform: rotate(45deg) scale(0.5); opacity: 0; }
      }
      @keyframes hrDiamondShockwaveHold {
        0% { transform: rotate(45deg) scale(0.25); opacity: 0; }
        20% { opacity: 0.92; }
        100% { transform: rotate(45deg) scale(2.2); opacity: 0.55; }
      }
      @keyframes hrDiamondBreathe {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      @keyframes hrSparkRayOut {
        0% { transform: rotate(var(--ray-deg)) translateY(0) scaleY(0.2); opacity: 0; }
        22% { opacity: 1; }
        100% { transform: rotate(var(--ray-deg)) translateY(var(--ray-dist)) scaleY(1); opacity: 0; }
      }
      @keyframes hrDiamondPulseHold {
        0% { transform: rotate(45deg) scale(0.7); opacity: 0; }
        100% { transform: rotate(45deg) scale(1); opacity: 0.22; }
      }
      @keyframes hrStampPop {
        0% { transform: scale(1.65); opacity: 0; }
        65% { transform: scale(0.96); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .hr-anim-root * {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
        }
      }
    `}</style>
  );

  /* =====================================================================
   * STYLE 2: STADIUM FLASH (Broadcast Slash / Kinetic Skew Banner)
   * ===================================================================== */
  if (styleVariant === 'stadium-flash') {
    const bubbleKey = animation.bubbleKey || 0;
    return (
      <div
        className="hr-anim-root absolute inset-0 z-[100] flex items-center justify-center pointer-events-none overflow-hidden bg-slate-950/90 backdrop-blur-md"
        style={{ animation: outerAnimStyle }}
      >
        {renderSharedKeyframes()}
        {/* Team ambient radial glow */}
        <div
          className="absolute inset-0 opacity-45"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${safeColor}66 0%, transparent 68%)`,
          }}
        />

        <div
          className="relative flex flex-col items-center justify-center w-full h-full overflow-hidden"
          style={{ animation: containerOutroStyle }}
        >
          {/* High-speed horizontal light streaks */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[16, 36, 62, 82].map((topPct, idx) => (
              <div
                key={`streak-${idx}-${bubbleKey}`}
                className="absolute left-0 right-0 h-[2px]"
                style={{
                  top: `${topPct}%`,
                  background: `linear-gradient(90deg, transparent, ${idx % 2 === 0 ? safeColor : '#facc15'}, transparent)`,
                  animation: `hrSpeedStreak ${1.1 + idx * 0.22}s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.16}s both`,
                }}
              />
            ))}
          </div>

          {/* Initial diagonal beam slash */}
          <div
            key={`slash-${bubbleKey}`}
            className="absolute inset-y-0 w-1/3 pointer-events-none"
            style={{
              background: `linear-gradient(90deg, transparent, ${safeColor}cc, #ffffffcc, transparent)`,
              animation: 'hrSlashBeam 1.15s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />

          {/* Main Broadcast Slash Container */}
          <div
            className={`relative z-10 flex flex-col items-center w-full ${
              isBroadcast ? 'px-3' : isPreview ? 'px-4' : 'px-6 max-w-5xl'
            }`}
          >
            {/* Top accent rail */}
            <div
              className={`${
                isBroadcast ? 'w-3/4 h-[3px] mb-1' : isPreview ? 'w-4/5 h-1 mb-1.5' : 'w-full max-w-3xl h-1.5 mb-3'
              } rounded-sm`}
              style={{
                background: `linear-gradient(90deg, transparent, ${safeColor}, #ffffff)`,
                animation: 'hrRailLeft 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.18s both',
              }}
            />

            {/* Skewed Hero Banner */}
            <div
              className={`relative overflow-hidden border border-white/20 shadow-2xl ${
                isBroadcast
                  ? 'px-5 py-1.5 max-w-[92%]'
                  : isPreview
                  ? 'px-7 py-2 max-w-[90%]'
                  : 'px-12 py-5 max-w-4xl w-full'
              }`}
              style={{
                background: `linear-gradient(115deg, rgba(15,23,42,0.96) 0%, ${safeColor}55 52%, rgba(15,23,42,0.96) 100%)`,
                animation: 'hrBannerSlam 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both',
              }}
            >
              {/* Crisp team-color inner edge */}
              <div
                className={`absolute left-0 top-0 bottom-0 ${isCompact ? 'w-1.5' : 'w-3'}`}
                style={{ backgroundColor: safeColor }}
              />
              {/* Glossy sheen sweep (repeats on bubbleKey when locked) */}
              <div
                key={`sheen-${bubbleKey}`}
                className="absolute inset-y-0 w-1/3 pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
                  animation: 'hrSheenSweep 1.4s cubic-bezier(0.16, 1, 0.3, 1) 0.85s both',
                }}
              />

              <div
                className="relative flex flex-col items-center text-center uppercase tracking-tight"
                style={{
                  fontFamily: '"LINE Seed JP", "Noto Sans TC", "Inter", sans-serif',
                  fontWeight: 900,
                  transform: 'skewX(12deg)',
                }}
              >
                <div className="w-full">
                  <AutoScalingText
                    text={mainTitle}
                    content={
                      <span
                        className={`whitespace-nowrap break-keep leading-none select-none inline-block drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
                          isBroadcast
                            ? 'text-3xl'
                            : isPreview
                            ? 'text-4xl'
                            : 'text-5xl sm:text-7xl md:text-8xl xl:text-[9.5rem]'
                        } ${titleColorClass}`}
                      >
                        {mainTitle}
                      </span>
                    }
                    align="center"
                  />
                </div>
                {(language === 'zh' || language === 'ja') && (
                  <div className={`w-full ${isCompact ? 'mt-0.5' : 'mt-1.5'}`}>
                    <AutoScalingText
                      text={subTitle}
                      content={
                        <span
                          className={`whitespace-nowrap break-keep tracking-[0.22em] select-none inline-block opacity-90 ${
                            isBroadcast
                              ? 'text-[10px]'
                              : isPreview
                              ? 'text-xs'
                              : 'text-lg sm:text-2xl md:text-3xl'
                          } ${titleColorClass}`}
                        >
                          {subTitle}
                        </span>
                      }
                      align="center"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Bottom accent rail */}
            <div
              className={`${
                isBroadcast ? 'w-3/4 h-[3px] mt-1' : isPreview ? 'w-4/5 h-1 mt-1.5' : 'w-full max-w-3xl h-1.5 mt-3'
              } rounded-sm`}
              style={{
                background: `linear-gradient(90deg, #facc15, ${safeColor}, transparent)`,
                animation: 'hrRailRight 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both',
              }}
            />

            {/* Lower Nameplate */}
            <div
              className={`flex items-center justify-center bg-slate-900/95 border border-white/15 shadow-lg ${
                isBroadcast
                  ? 'mt-1 px-3 py-0.5 max-w-[90%]'
                  : isPreview
                  ? 'mt-2 px-4 py-1 max-w-[90%]'
                  : 'mt-4 px-7 py-2 max-w-3xl'
              }`}
              style={{ animation: 'hrNameplateIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.95s both' }}
            >
              <div className="min-w-0 flex-1" style={{ transform: 'skewX(12deg)' }}>
                <AutoScalingText
                  text={teamName && playerName ? `${teamName} · ${playerName}` : teamName || playerName}
                  content={
                    <span
                      className={`inline-flex items-center justify-center gap-2 font-bold text-white uppercase tracking-wide whitespace-nowrap ${
                        isBroadcast ? 'text-xs' : isPreview ? 'text-sm' : 'text-xl md:text-3xl'
                      }`}
                    >
                      {teamName && <span>{teamName}</span>}
                      {teamName && playerName && <span className="opacity-40 font-light">·</span>}
                      {playerName && <span>{playerName}</span>}
                    </span>
                  }
                  align="center"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
   * STYLE 3: LAUNCH ARC & DIAMOND FIREWORKS
   * ===================================================================== */
  if (styleVariant === 'launch-arc') {
    const bubbleKey = animation.bubbleKey || 0;
    const sparkAngles = [25, 85, 145, 205, 265, 325];
    const sparkDist = isBroadcast ? '-54px' : isPreview ? '-78px' : '-200px';
    const baseSparkAngles = [45, 135, 225, 315];
    const baseSparkDist = isBroadcast ? '-28px' : isPreview ? '-44px' : '-108px';

    const rawBases: [boolean, boolean, boolean] =
      animation.bases ??
      (animation.type === 'grand-slam'
        ? [true, true, true]
        : animation.type === '3-run-homer'
        ? [true, true, false]
        : animation.type === '2-run-homer'
        ? [true, false, false]
        : [false, false, false]);

    // Screen-relative positions: 1B Right, 2B Top, 3B Left
    const baseScreenPositions: Record<0 | 1 | 2, { left: string; top: string }> = {
      0: { left: '76%', top: '53%' },
      1: { left: '50%', top: '23%' },
      2: { left: '24%', top: '53%' },
    };

    const occupiedBaseIndices = ([0, 1, 2] as const).filter((idx) => rawBases[idx]);
    const baseCount = occupiedBaseIndices.length;
    const arcDuration = 0.78;
    const beatStep = 0.22;
    // Start 1st mini-firework at 0.3s from arc start, matching Solo HR big firework timing
    const soloFinaleStart = 0.3;
    const firstBaseStart = soloFinaleStart;
    const baseStagger = beatStep;
    const baseBurstDuration = 0.65;
    const finaleStart =
      baseCount === 0 ? soloFinaleStart : firstBaseStart + baseCount * beatStep;
    const arcDimStart = Math.max(arcDuration, finaleStart);
    const shiftStart = finaleStart + 0.9;
    const revealStart = finaleStart + 1.1;

    return (
      <div
        className="hr-anim-root absolute inset-0 z-[100] flex items-center justify-center pointer-events-none overflow-hidden bg-gradient-to-t from-slate-950/95 via-slate-900/90 to-slate-950/95 backdrop-blur-md"
        style={{ animation: outerAnimStyle }}
      >
        {renderSharedKeyframes()}
        {/* Subtle night stadium spotlight */}
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${safeColor}77 0%, rgba(250, 204, 21, 0.14) 38%, transparent 72%)`,
          }}
        />

        <div
          className="relative flex flex-col items-center justify-center w-full h-full overflow-hidden"
          style={{ animation: containerOutroStyle }}
        >
          {/* SVG Parabolic Flight Trajectory Arc (plays once; dims when finale starts) */}
          <svg
            key="arc"
            viewBox="0 0 320 120"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ animation: `hrArcDimAfterBase 0.45s ease-out ${arcDimStart}s both` }}
          >
            <defs>
              <linearGradient id={`hrArcGrad-${variant}`} x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={safeColor} stopOpacity="0.2" />
                <stop offset="55%" stopColor="#fde047" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path
              d="M 18 112 Q 148 8 302 22"
              fill="none"
              stroke={`url(#hrArcGrad-${variant})`}
              strokeWidth={isCompact ? '2.5' : '3'}
              strokeLinecap="round"
              strokeDasharray="360"
              style={{ animation: `hrArcPathDraw ${arcDuration}s cubic-bezier(0.16, 1, 0.3, 1) forwards` }}
            />
          </svg>

          {/* Occupied-Base Single-Layer Mini-Diamond Fireworks (1B Right -> 2B Top -> 3B Left, play once) */}
          {baseCount > 0 && (
            <div key="base-bursts" className="absolute inset-0 pointer-events-none opacity-75">
              {occupiedBaseIndices.map((baseIdx, orderIdx) => {
                const pos = baseScreenPositions[baseIdx];
                const delay = firstBaseStart + orderIdx * baseStagger;
                return (
                  <div
                    key={`base-fw-${baseIdx}`}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                    style={{ left: pos.left, top: pos.top }}
                  >
                    {/* Base Flash Core */}
                    <div
                      className={`absolute ${isBroadcast ? 'w-1.5 h-1.5' : isPreview ? 'w-2 h-2' : 'w-2.5 h-2.5'}`}
                      style={{
                        backgroundColor: '#fde047',
                        boxShadow: `0 0 14px ${safeColor}`,
                        animation: `hrBaseCenterFlash ${baseBurstDuration * 0.7}s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s both`,
                      }}
                    />
                    {/* Single Thin Diamond Burst */}
                    <div
                      className={`absolute border ${
                        isBroadcast ? 'w-9 h-9' : isPreview ? 'w-12 h-12' : 'w-28 h-28 md:w-32 md:h-32'
                      }`}
                      style={{
                        borderColor: 'rgba(253, 224, 71, 0.85)',
                        animation: `hrBaseDiamondBurst ${baseBurstDuration}s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s both`,
                      }}
                    />
                    {/* 4 Corner Sparks */}
                    {baseSparkAngles.map((deg, sIdx) => (
                      <div
                        key={`base-spark-${baseIdx}-${sIdx}`}
                        className={`absolute origin-bottom rounded-full opacity-75 ${
                          isBroadcast ? 'w-[1.5px] h-2' : isPreview ? 'w-[1.5px] h-3' : 'w-[2px] h-6'
                        }`}
                        style={
                          {
                            background: sIdx % 2 === 0 ? '#fde047' : safeColor,
                            '--ray-deg': `${deg}deg`,
                            '--ray-dist': baseSparkDist,
                            animation: `hrSparkRayOut ${baseBurstDuration * 0.95}s cubic-bezier(0.16, 1, 0.3, 1) ${delay + 0.04}s both`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {/* Background Baseball Diamond Crest (freezes scale cleanly, breathes in opacity until reset) */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ animation: `hrDiamondBreathe 2.6s ease-in-out ${finaleStart + 0.85}s infinite` }}
          >
            <div
              key="diamond"
              className={`border border-amber-300/60 pointer-events-none ${
                isBroadcast ? 'w-16 h-16' : isPreview ? 'w-24 h-24' : 'w-64 h-64 md:w-80 md:h-80'
              }`}
              style={{
                boxShadow: `0 0 36px ${brightDiamondColor}66`,
                animation: `hrDiamondPulseHold 0.62s cubic-bezier(0.16, 1, 0.3, 1) ${finaleStart}s both`,
              }}
            />
          </div>

          {/* Big Final Double-Diamond Fireworks (diamonds pop once & breathe; only sparks repeat when locked) */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ animation: `hrDiamondBreathe 2.4s ease-in-out ${finaleStart + 0.8}s infinite` }}
            >
              <div
                className={`border ${isBroadcast ? 'w-14 h-14' : isPreview ? 'w-20 h-20' : 'w-48 h-48'}`}
                style={{
                  borderColor: 'rgba(253, 224, 71, 0.85)',
                  boxShadow: '0 0 18px rgba(253, 224, 71, 0.25)',
                  animation: `hrDiamondShockwaveHold 0.62s cubic-bezier(0.16, 1, 0.3, 1) ${finaleStart}s both`,
                }}
              />
            </div>
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ animation: `hrDiamondBreathe 2.4s ease-in-out ${finaleStart + 1.2}s infinite` }}
            >
              <div
                className={`border ${isBroadcast ? 'w-10 h-10' : isPreview ? 'w-14 h-14' : 'w-36 h-36'}`}
                style={{
                  borderColor: brightDiamondColor,
                  boxShadow: `0 0 22px ${brightDiamondColor}55`,
                  animation: `hrDiamondShockwaveHold 0.62s cubic-bezier(0.16, 1, 0.3, 1) ${finaleStart + 0.08}s both`,
                }}
              />
            </div>
            <div key={`sparks-${bubbleKey}`} className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {sparkAngles.map((deg, idx) => {
                const sparkDelay = (bubbleKey > 0 ? 0 : finaleStart) + (idx % 3) * 0.06;
                return (
                  <div
                    key={`spark-${idx}`}
                    className={`absolute origin-bottom rounded-full ${
                      isBroadcast ? 'w-[1.5px] h-3' : isPreview ? 'w-[2px] h-4' : 'w-[2.5px] h-9'
                    }`}
                    style={
                      {
                        background: idx % 2 === 0 ? '#fde047' : safeColor,
                        '--ray-deg': `${deg}deg`,
                        '--ray-dist': sparkDist,
                        animation: `hrSparkRayOut 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${sparkDelay}s both`,
                      } as React.CSSProperties
                    }
                  />
                );
              })}
            </div>
          </div>

          {/* Center Championship Typography & Classic Beat Reveal */}
          <div
            className={`relative z-10 flex flex-col items-center w-full ${
              isBroadcast ? 'px-3' : isPreview ? 'px-4' : 'px-6 max-w-4xl'
            }`}
            style={{
              animation: isBroadcast
                ? `hrShiftDownBroadcast 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${shiftStart}s forwards`
                : isPreview
                ? `hrShiftDownPreview 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${shiftStart}s forwards`
                : `hrShiftDownFullscreen 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) ${shiftStart}s forwards`,
            }}
          >
            {/* Team & Player Reveal Line (waits one beat after headline, matching classic) */}
            <div className={`absolute bottom-[100%] ${isBroadcast ? 'mb-1' : 'mb-2'} w-full flex justify-center`}>
              <div className={`overflow-hidden w-full ${isBroadcast ? 'max-w-xl' : ''}`}>
                <div
                  className="w-full px-4"
                  style={{ animation: `hrRevealUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${revealStart}s both` }}
                >
                  <AutoScalingText
                    text={teamName && playerName ? `${teamName} | ${playerName}` : teamName || playerName}
                    content={
                      <span
                        className={`inline-flex items-center justify-center font-bold text-white/95 uppercase tracking-wide ${
                          isBroadcast ? 'gap-2 text-lg' : isPreview ? 'gap-2 text-base' : 'gap-4 text-3xl md:text-5xl'
                        }`}
                      >
                        {teamName && (
                          <span
                            className="inline-block w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: safeColor }}
                          />
                        )}
                        {teamName && <span>{teamName}</span>}
                        {teamName && playerName && <span className="opacity-50 font-light shrink-0">|</span>}
                        {playerName && <span>{playerName}</span>}
                      </span>
                    }
                    align="center"
                  />
                </div>
              </div>
            </div>

            {/* Hero Stamp Headline */}
            <div
              className="flex flex-col items-center uppercase tracking-tighter text-center w-full"
              style={{
                fontFamily: '"LINE Seed JP", "Noto Sans TC", "Inter", sans-serif',
                fontWeight: 900,
                animation: `hrStampPop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) ${finaleStart}s both`,
              }}
            >
              <div className="w-full">
                <AutoScalingText
                  text={mainTitle}
                  content={
                    <span
                      className={`whitespace-nowrap break-keep leading-none select-none inline-block drop-shadow-[0_10px_28px_rgba(0,0,0,0.7)] ${
                        isBroadcast
                          ? 'text-3xl'
                          : isPreview
                          ? 'text-5xl'
                          : 'text-6xl sm:text-8xl md:text-[10rem] xl:text-[11.5rem]'
                      } ${titleColorClass}`}
                    >
                      {mainTitle}
                    </span>
                  }
                  align="center"
                />
              </div>

              {(language === 'zh' || language === 'ja') && (
                <div className={`w-full ${isBroadcast ? 'mt-0.5' : isPreview ? 'mt-1' : 'mt-2'}`}>
                  <AutoScalingText
                    text={subTitle}
                    content={
                      <span
                        className={`tracking-[0.24em] whitespace-nowrap break-keep select-none inline-block opacity-90 font-bold ${
                          isBroadcast ? 'text-[10px]' : isPreview ? 'text-xs' : 'text-xl sm:text-2xl md:text-4xl'
                        } ${titleColorClass}`}
                      >
                        {subTitle}
                      </span>
                    }
                    align="center"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================================
   * STYLE 1 (DEFAULT): CLASSIC SPOTLIGHT (Original Expanding Circle)
   * ===================================================================== */
  return (
    <div
      className={`hr-anim-root absolute inset-0 z-[100] flex items-center justify-center pointer-events-none overflow-hidden ${
        isBroadcast ? 'bg-black/80 backdrop-blur-sm' : 'bg-black/70 backdrop-blur-md'
      }`}
      style={{ animation: outerAnimStyle }}
    >
      {renderSharedKeyframes()}
      <div
        className="relative flex flex-col items-center justify-center w-full h-full"
        style={{ animation: containerOutroStyle }}
      >
        <div
          key={`bubble-${variant}-${animation.bubbleKey || 0}`}
          className="absolute rounded-full mix-blend-screen"
          style={{
            backgroundColor: safeColor,
            animation: 'hrExpandCircle 1s cubic-bezier(0.1, 0.8, 0.3, 1) forwards',
          }}
        />
        <div
          className={`relative z-10 flex flex-col items-center w-full ${
            isBroadcast ? 'px-4' : isPreview ? 'px-4' : 'max-w-4xl px-6'
          }`}
          style={{
            animation: isBroadcast
              ? 'hrShiftDownBroadcast 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 1.2s forwards'
              : isPreview
              ? 'hrShiftDownPreview 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 1.2s forwards'
              : 'hrShiftDownFullscreen 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 1.2s forwards',
          }}
        >
          <div className={`absolute bottom-[100%] ${isBroadcast ? 'mb-1' : 'mb-2'} w-full flex justify-center`}>
            <div className={`overflow-hidden w-full ${isBroadcast ? 'max-w-xl' : ''}`}>
              <div
                className="w-full px-4"
                style={{ animation: 'hrRevealUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) 1.4s both' }}
              >
                <AutoScalingText
                  text={teamName && playerName ? `${teamName} | ${playerName}` : teamName || playerName}
                  content={
                    <span
                      className={`inline-flex items-center justify-center font-bold text-white/90 uppercase tracking-wide ${
                        isBroadcast ? 'gap-2.5 text-xl' : isPreview ? 'gap-2 text-lg' : 'gap-4 text-3xl md:text-5xl'
                      }`}
                    >
                      {teamName && <span>{teamName}</span>}
                      {teamName && playerName && <span className="opacity-50 font-light shrink-0">|</span>}
                      {playerName && <span>{playerName}</span>}
                    </span>
                  }
                  align="center"
                />
              </div>
            </div>
          </div>

          <div
            className="flex flex-col items-center uppercase tracking-tighter text-center w-full"
            style={{
              fontFamily: '"LINE Seed JP", "Noto Sans TC", "Inter", sans-serif',
              fontWeight: 800,
              animation: 'hrPopScale 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) 0.3s both',
            }}
          >
            <div className={`w-full ${isBroadcast ? 'max-w-lg px-2' : isPreview ? 'max-w-md px-2' : 'max-w-5xl px-4'}`}>
              <AutoScalingText
                text={mainTitle}
                content={
                  <span
                    className={`whitespace-nowrap break-keep leading-none select-none inline-block ${
                      isBroadcast
                        ? 'text-4xl'
                        : isPreview
                        ? 'text-4xl sm:text-5xl'
                        : 'text-6xl sm:text-8xl md:text-[10rem] xl:text-[12rem]'
                    } ${
                      animation.type === 'homerun'
                        ? isBroadcast
                          ? 'text-white drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]'
                          : 'text-white drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]'
                        : animation.type === '2-run-homer'
                        ? isBroadcast
                          ? 'text-yellow-200 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]'
                          : 'text-yellow-200 drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]'
                        : animation.type === '3-run-homer'
                        ? isBroadcast
                          ? 'text-orange-400 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]'
                          : 'text-orange-400 drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]'
                        : isBroadcast
                        ? 'text-transparent bg-clip-text bg-gradient-to-b from-red-600 via-red-500 to-yellow-400 drop-shadow-[0_10px_20px_rgba(0,0,0,0.5)]'
                        : 'text-transparent bg-clip-text bg-gradient-to-b from-red-600 via-red-500 to-yellow-400 drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)]'
                    }`}
                  >
                    {mainTitle}
                  </span>
                }
                align="center"
              />
            </div>
            {(language === 'zh' || language === 'ja') && (
              <div
                className={`w-full ${
                  isBroadcast ? 'max-w-xs px-2 mt-1' : isPreview ? 'max-w-xs px-2 mt-1' : 'max-w-2xl px-4 mt-2 md:mt-4'
                }`}
              >
                <AutoScalingText
                  text={subTitle}
                  content={
                    <span
                      className={`tracking-widest opacity-90 whitespace-nowrap break-keep select-none inline-block ${
                        isBroadcast ? 'text-lg' : isPreview ? 'text-sm' : 'text-2xl sm:text-3xl md:text-5xl'
                      } ${
                        animation.type === 'homerun'
                          ? 'text-white'
                          : animation.type === '2-run-homer'
                          ? 'text-yellow-200'
                          : animation.type === '3-run-homer'
                          ? 'text-orange-400'
                          : 'text-transparent bg-clip-text bg-gradient-to-b from-red-600 via-red-500 to-yellow-400'
                      }`}
                    >
                      {subTitle}
                    </span>
                  }
                  align="center"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
