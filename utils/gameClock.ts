import { useEffect, useState } from 'react';
import { GameClock } from '../types';

export const DEFAULT_GAME_CLOCK_MINUTES = 90;

export const createGameClock = (minutes: number = DEFAULT_GAME_CLOCK_MINUTES): GameClock => {
  const durationMs = Math.max(1, Math.round(minutes)) * 60_000;
  return { enabled: true, durationMs, remainingMs: durationMs, startedAt: null };
};

export const getGameClockRemainingMs = (clock: GameClock, now: number = Date.now()): number => {
  if (clock.startedAt === null) return Math.max(0, clock.remainingMs);
  return Math.max(0, clock.remainingMs - (now - clock.startedAt));
};

/** 1:30:00 for an hour or more, otherwise 45:00 / 0:59. Rounds up so 0:00 means really over. */
export const formatGameClock = (ms: number): string => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

export const FINAL_INNING_LABEL = {
  zh: '最後一局',
  en: 'FINAL INNING',
  ja: '最終回',
} as const;

export interface GameClockView {
  enabled: boolean;
  isRunning: boolean;
  isExpired: boolean;
  remainingMs: number;
  text: string;
}

/**
 * Live view of the game clock. Re-renders the caller about 4x a second while
 * running, using this device's own clock, so no per-second network sync is needed.
 */
export function useGameClock(clock: GameClock | undefined): GameClockView {
  const isRunning = !!clock?.enabled && clock.startedAt !== null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isRunning) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [isRunning, clock?.startedAt, clock?.remainingMs]);

  if (!clock?.enabled) {
    return { enabled: false, isRunning: false, isExpired: false, remainingMs: 0, text: '' };
  }
  const remainingMs = getGameClockRemainingMs(clock, isRunning ? now : Date.now());
  return {
    enabled: true,
    isRunning: isRunning && remainingMs > 0,
    isExpired: remainingMs <= 0,
    remainingMs,
    text: formatGameClock(remainingMs),
  };
}
