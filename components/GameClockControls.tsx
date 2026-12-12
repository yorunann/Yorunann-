import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Eye, EyeOff, Hourglass, X } from 'lucide-react';
import { GameState, ActionType } from '../types';
import { DEFAULT_GAME_CLOCK_MINUTES, FINAL_INNING_LABEL, useGameClock } from '../utils/gameClock';

interface GameClockControlsProps {
  state: GameState;
  dispatch: (action: ActionType) => void;
  language: 'en' | 'zh' | 'ja';
  variant?: 'light' | 'dark';
}

const T = {
  title: { zh: '比賽時間倒數', en: 'Game Time Limit', ja: '試合時間' },
  enable: { zh: '啟用', en: 'Enable', ja: '有効化' },
  minutes: { zh: '分鐘', en: 'min', ja: '分' },
  set: { zh: '設定', en: 'Set', ja: '設定' },
  start: { zh: '開始', en: 'Start', ja: '開始' },
  pause: { zh: '暫停', en: 'Pause', ja: '一時停止' },
  reset: { zh: '重設為設定時長', en: 'Reset to full duration', ja: 'リセット' },
  obsShown: { zh: '計分板 / OBS 顯示中（點擊隱藏）', en: 'Shown on scoreboard / OBS (click to hide)', ja: 'スコアボード / OBS：表示中' },
  obsHidden: { zh: '計分板 / OBS 已隱藏（點擊顯示）', en: 'Hidden on scoreboard / OBS (click to show)', ja: 'スコアボード / OBS：非表示' },
  disable: { zh: '關閉比賽時間', en: 'Turn off game clock', ja: '試合時間をオフ' },
} as const;

export const GameClockControls: React.FC<GameClockControlsProps> = ({ state, dispatch, language, variant = 'light' }) => {
  const clock = state.gameClock;
  const view = useGameClock(clock);
  const durationMin = clock ? Math.round(clock.durationMs / 60000) : DEFAULT_GAME_CLOCK_MINUTES;
  const [minutesInput, setMinutesInput] = useState(String(durationMin));
  useEffect(() => setMinutesInput(String(durationMin)), [durationMin]);

  const showOnBroadcast = state.meta.broadcastShowGameClock ?? true;
  const dark = variant === 'dark';
  const t = (k: keyof typeof T) => T[k][language];

  const box = dark
    ? 'bg-slate-800/60 border border-slate-700 rounded-xl p-2.5 space-y-2'
    : 'bg-white p-2 rounded border shadow-sm space-y-2';
  const label = dark ? 'text-[11px] font-bold text-slate-300' : 'block text-xs text-gray-500 font-bold';
  const input = dark
    ? 'w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-600 text-white font-mono text-sm'
    : 'border p-1 rounded w-16 text-sm font-mono text-slate-900 bg-white';
  const subtleBtn = dark
    ? 'px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold active:scale-95 transition-all'
    : 'px-2 py-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-bold';

  const applyMinutes = () => {
    const m = parseInt(minutesInput, 10);
    if (!Number.isFinite(m) || m <= 0) {
      setMinutesInput(String(durationMin));
      return;
    }
    dispatch({ type: 'GAME_CLOCK', op: 'setDuration', minutes: Math.min(m, 600) });
  };

  const minutesField = (
    <div className="flex items-center gap-1">
      <input
        type="number"
        min={1}
        max={600}
        className={input}
        value={minutesInput}
        onChange={(e) => setMinutesInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') applyMinutes(); }}
      />
      <span className={dark ? 'text-[11px] text-slate-400' : 'text-xs text-gray-500'}>{t('minutes')}</span>
    </div>
  );

  const header = (
    <div className="flex items-center justify-between">
      <span className={`${label} flex items-center gap-1`}>
        <Hourglass size={12} /> {t('title')}
      </span>
      {view.enabled && (
        <button
          className={dark ? 'text-slate-500 hover:text-slate-200' : 'text-gray-400 hover:text-gray-700'}
          onClick={() => dispatch({ type: 'GAME_CLOCK', op: 'disable' })}
          title={t('disable')}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );

  if (!view.enabled) {
    return (
      <div className={box}>
        {header}
        <div className="flex items-center gap-2">
          {minutesField}
          <button
            className={`flex-1 py-1.5 rounded-lg text-white text-xs font-bold active:scale-95 transition-all ${dark ? 'bg-blue-600 hover:bg-blue-500' : 'bg-blue-500 hover:bg-blue-600'}`}
            onClick={applyMinutes}
          >
            {t('enable')}
          </button>
        </div>
      </div>
    );
  }

  const displayClass = view.isExpired
    ? 'bg-amber-500 text-black border-amber-300 animate-pulse'
    : dark
      ? 'bg-slate-900/90 border-slate-700 text-white'
      : 'bg-slate-900 border-slate-700 text-white';

  return (
    <div className={box}>
      {header}
      <div className="flex items-center gap-2">
        <div className={`px-3 py-1.5 rounded-lg border font-mono font-black text-lg text-center min-w-[92px] shrink-0 ${displayClass}`}>
          {view.isExpired ? FINAL_INNING_LABEL[language] : view.text}
        </div>
        <button
          className={`flex-1 py-2 rounded-lg text-white font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all ${
            view.isRunning ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
          } ${view.isExpired ? 'opacity-40 pointer-events-none' : ''}`}
          onClick={() => dispatch({ type: 'GAME_CLOCK', op: view.isRunning ? 'pause' : 'start' })}
        >
          {view.isRunning ? <Pause size={14} /> : <Play size={14} />}
          {view.isRunning ? t('pause') : t('start')}
        </button>
        <button
          className={`p-2 rounded-lg shrink-0 ${dark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
          onClick={() => dispatch({ type: 'GAME_CLOCK', op: 'reset' })}
          title={t('reset')}
        >
          <RotateCcw size={14} />
        </button>
        <button
          className={`p-2 rounded-lg shrink-0 border transition-colors ${
            showOnBroadcast
              ? (dark ? 'bg-blue-600/30 border-blue-400 text-blue-200' : 'bg-blue-100 border-blue-300 text-blue-800')
              : (dark ? 'bg-slate-800 border-slate-600 text-slate-500' : 'bg-white border-gray-300 text-gray-500')
          }`}
          onClick={() => dispatch({ type: 'UPDATE_META', field: 'broadcastShowGameClock', value: !showOnBroadcast })}
          title={showOnBroadcast ? t('obsShown') : t('obsHidden')}
        >
          {showOnBroadcast ? <Eye size={14} /> : <EyeOff size={14} />}
        </button>
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        {[-5, -1, 1, 5].map((m) => (
          <button
            key={m}
            className={subtleBtn}
            onClick={() => dispatch({ type: 'GAME_CLOCK', op: 'adjust', deltaMs: m * 60000 })}
          >
            {m > 0 ? `+${m}` : m}{language === 'en' ? 'm' : '分'}
          </button>
        ))}
        <div className="flex-1" />
        {minutesField}
        <button className={subtleBtn} onClick={applyMinutes} title={t('set')}>
          {t('set')}
        </button>
      </div>
    </div>
  );
};
