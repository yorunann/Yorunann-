import React from 'react';
import { Hourglass } from 'lucide-react';
import { GameClock } from '../types';
import { FINAL_INNING_LABEL, useGameClock } from '../utils/gameClock';

interface GameClockBadgeProps {
  clock: GameClock | undefined;
  language: 'en' | 'zh' | 'ja';
  /** bar: strip inside the default / lineup scoreboard. pill: tab above the broadcast scorebug. chip: compact (phone remote). */
  variant: 'bar' | 'pill' | 'chip';
  className?: string;
  style?: React.CSSProperties;
}

/** Remaining game time, or a pulsing "final inning" notice once it reaches zero. Renders nothing when the clock is off. */
export const GameClockBadge: React.FC<GameClockBadgeProps> = ({ clock, language, variant, className = '', style }) => {
  const view = useGameClock(clock);
  if (!view.enabled) return null;

  const expired = view.isExpired;
  const content = expired ? FINAL_INNING_LABEL[language] : view.text;
  const paused = !view.isRunning && !expired;

  if (variant === 'bar') {
    return (
      <div
        className={`w-full flex items-center justify-center gap-2 py-1 shrink-0 font-display font-bold leading-none select-none ${
          expired ? 'bg-amber-500 text-black animate-pulse' : 'bg-slate-950/60 text-yellow-400'
        } ${className}`}
        style={style}
      >
        {!expired && <Hourglass className={`w-4 h-4 sm:w-5 sm:h-5 ${paused ? 'opacity-40' : ''}`} />}
        <span className={`text-2xl sm:text-3xl lg:text-4xl tabular-nums ${paused ? 'opacity-60' : ''}`}>{content}</span>
      </div>
    );
  }

  if (variant === 'pill') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg font-display font-bold leading-none select-none border border-b-0 border-white/20 backdrop-blur-xl shadow-lg ${
          expired ? 'bg-amber-500 text-black animate-pulse' : 'bg-slate-900/70 text-yellow-400'
        } ${className}`}
        style={style}
      >
        {!expired && <Hourglass size={14} className={paused ? 'opacity-40' : ''} />}
        <span className="tabular-nums">{content}</span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono font-bold text-[11px] leading-none ${
        expired ? 'bg-amber-500 text-black animate-pulse' : 'bg-slate-800 text-yellow-400 border border-slate-700'
      } ${className}`}
      style={style}
    >
      {!expired && <Hourglass size={10} className={paused ? 'opacity-40' : ''} />}
      {content}
    </span>
  );
};
