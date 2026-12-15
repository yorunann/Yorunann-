import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Settings as SettingsIcon, Check, Languages, Monitor, SlidersHorizontal, Compass } from 'lucide-react';

export type LanguageCode = 'en' | 'zh' | 'ja';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  consoleLanguage?: LanguageCode;
  scoreboardLanguage?: LanguageCode;
  language?: LanguageCode;
  onConsoleLanguageChange?: (lang: LanguageCode) => void;
  onScoreboardLanguageChange?: (lang: LanguageCode) => void;
  originalBaseballMode?: boolean;
  onToggleOriginalBaseballMode?: (value: boolean) => void;
}

const LANGUAGE_OPTIONS: { code: LanguageCode; label: string; sub: string }[] = [
  { code: 'zh', label: '繁體中文', sub: 'Traditional Chinese' },
  { code: 'en', label: 'English', sub: '英文' },
  { code: 'ja', label: '日本語', sub: 'Japanese' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  consoleLanguage,
  scoreboardLanguage,
  language = 'zh',
  onConsoleLanguageChange,
  onScoreboardLanguageChange,
  originalBaseballMode = false,
  onToggleOriginalBaseballMode,
}) => {
  if (!isOpen) return null;

  const currentConsoleLang = consoleLanguage || language || 'zh';
  const currentScoreboardLang = scoreboardLanguage || language || 'zh';

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex justify-between items-center px-5 py-4 border-b bg-slate-50 shrink-0">
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
              <SettingsIcon className="w-5 h-5 text-blue-600" />
              <span>
                {currentConsoleLang === 'en' ? 'System Settings' : currentConsoleLang === 'zh' ? '系統設定' : 'システム設定'}
              </span>
            </h2>
            <button 
              onClick={onClose} 
              className="p-1.5 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-full transition-colors cursor-pointer"
              title={currentConsoleLang === 'en' ? 'Close' : currentConsoleLang === 'zh' ? '關閉' : '閉じる'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">

            {/* Language Settings Section */}
            <div data-tour="settings-language" className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Languages className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    {currentConsoleLang === 'en' 
                      ? 'Language Settings (Independent)' 
                      : currentConsoleLang === 'zh' 
                      ? '語言設定 (控制台與計分板分開設定)' 
                      : '言語設定 (操作盤とスコアボードを個別に設定)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {currentConsoleLang === 'en'
                      ? 'You can set console operation and scoreboard broadcast in different languages.'
                      : currentConsoleLang === 'zh'
                      ? '控制台操作介面與計分板展示畫面語言獨立分離，可依不同場合自由搭配。'
                      : '操作画面とスコアボード表示の言語を別々にカスタマイズできます。'}
                  </p>
                </div>
              </div>

              {/* 1. Console Language */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                    <span>
                      {currentConsoleLang === 'en' ? 'Console Operator Language' : currentConsoleLang === 'zh' ? '控制台操作介面語言' : '操作盤の表示言語'}
                    </span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {currentConsoleLang === 'en' ? 'Buttons & Modals' : currentConsoleLang === 'zh' ? '影響按鈕、選單與彈窗' : 'ボタン・各種メニュー'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map(opt => {
                    const isSelected = currentConsoleLang === opt.code;
                    return (
                      <button
                        key={`console-${opt.code}`}
                        type="button"
                        onClick={() => onConsoleLanguageChange && onConsoleLanguageChange(opt.code)}
                        className={`py-2 px-3 rounded-lg text-left transition-all border cursor-pointer relative flex flex-col justify-center ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm ring-2 ring-blue-500/40'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs sm:text-sm whitespace-nowrap shrink-0">{opt.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                        </div>
                        <span className={`text-[10px] truncate ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Scoreboard Language */}
              <div className="space-y-2 pt-2 border-t border-slate-200/70">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      {currentConsoleLang === 'en' ? 'Scoreboard Display Language' : currentConsoleLang === 'zh' ? '計分板顯示語言' : 'スコアボード表示言語'}
                    </span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {currentConsoleLang === 'en' ? 'Board & OBS Overlay' : currentConsoleLang === 'zh' ? '影響大螢幕、投影與 OBS 圖層' : '投影・OBS実況'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map(opt => {
                    const isSelected = currentScoreboardLang === opt.code;
                    return (
                      <button
                        key={`scoreboard-${opt.code}`}
                        type="button"
                        onClick={() => onScoreboardLanguageChange && onScoreboardLanguageChange(opt.code)}
                        className={`py-2 px-3 rounded-lg text-left transition-all border cursor-pointer relative flex flex-col justify-center ${
                          isSelected
                            ? 'bg-amber-600 text-white border-amber-600 shadow-sm ring-2 ring-amber-500/40'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs sm:text-sm whitespace-nowrap shrink-0">{opt.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                        </div>
                        <span className={`text-[10px] truncate ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Informative Tip */}
              <div className="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5 text-[11px] text-amber-900">
                <p className="leading-relaxed">
                  {currentConsoleLang === 'en'
                    ? 'Tip: You can comfortably operate in English or Traditional Chinese while broadcasting the Scoreboard in Japanese or English!'
                    : currentConsoleLang === 'zh'
                    ? '小技巧：您可以一邊使用繁體中文操作控制台，一邊將計分板設定為英文或日文進行實況轉播！'
                    : 'ヒント：日本語で操作しながら、スコアボードを英語にして実況配信や大型モニター投影を行うことも可能です！'}
                </p>
              </div>
            </div>

            {/* Original Baseball Mode Switch Section */}
            <div data-tour="settings-original-mode" className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 transition-all hover:border-amber-300">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                        {currentConsoleLang === 'en'
                          ? 'Original Baseball Mode'
                          : currentConsoleLang === 'zh'
                          ? '原始棒球模式'
                          : 'リアル野球モード'}
                      </h4>
                      <span className={`text-xs font-semibold ${
                        originalBaseballMode ? 'text-amber-700' : 'text-slate-500'
                      }`}>
                        ·{' '}
                        {originalBaseballMode
                          ? (currentConsoleLang === 'en' ? 'Active' : currentConsoleLang === 'zh' ? '已開啟' : 'ON')
                          : (currentConsoleLang === 'en' ? 'Default Auto' : currentConsoleLang === 'zh' ? '預設自動推進' : '自動進塁')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      {currentConsoleLang === 'en'
                        ? 'When enabled, each hit or play with runners on base prompts where each runner went (advance, scored, or out). Walks/HBP/IBB do not prompt.'
                        : currentConsoleLang === 'zh'
                        ? '關閉時（預設）：打者跑幾個壘包，壘上跑者就自動推進幾個壘。開啟後：每次發生安打或出局 Play（且壘上有人時），都會詢問每位跑者的去向（進壘／得分／出局）；四壞、觸身等保送則不詢問。'
                        : '有効にすると、走者がいる打球プレイごとに各走者の進塁・生還・アウトを確認します（四死球・敬遠は確認しません）。'}
                    </p>
                  </div>
                </div>

                {/* Toggle Switch */}
                <button
                  type="button"
                  onClick={() => onToggleOriginalBaseballMode && onToggleOriginalBaseballMode(!originalBaseballMode)}
                  className={`relative inline-flex h-6 w-11 flex-none shrink-0 mt-0.5 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 ${
                    originalBaseballMode ? 'bg-amber-600' : 'bg-slate-300'
                  }`}
                  role="switch"
                  aria-checked={originalBaseballMode}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      originalBaseballMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="px-5 py-3 border-t bg-slate-50 flex justify-end items-center shrink-0">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {currentConsoleLang === 'en' ? 'Done' : currentConsoleLang === 'zh' ? '完成' : '完了'}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
