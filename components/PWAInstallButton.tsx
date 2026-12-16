import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  isExpanded?: boolean;
  language?: 'en' | 'zh' | 'ja';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  isExpanded = false,
  language = 'zh',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    const label =
      language === 'zh' ? '安裝 App' : language === 'ja' ? 'アプリ導入' : 'Install App';
    return (
      <>
        <div className="w-px h-6 bg-slate-700 mx-1"></div>
        <button
          onClick={install}
          className="p-1.5 rounded-md text-emerald-400 hover:text-white hover:bg-emerald-600/30 transition-colors flex items-center space-x-1 cursor-pointer"
          title={label}
        >
          <Download size={18} />
          {isExpanded && <span className="text-xs font-medium ml-1">{label}</span>}
        </button>
      </>
    );
  }

  if (isIOS) {
    const label =
      language === 'zh' ? '加入主畫面' : language === 'ja' ? 'ホーム追加' : 'Add to Home';
    return (
      <>
        <div className="w-px h-6 bg-slate-700 mx-1"></div>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="p-1.5 rounded-md text-emerald-400 hover:text-white hover:bg-emerald-600/30 transition-colors flex items-center space-x-1 cursor-pointer"
          title={label}
        >
          <Download size={18} />
          {isExpanded && <span className="text-xs font-medium ml-1">{label}</span>}
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-slate-800 border border-slate-600 p-5 shadow-2xl text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold">
                  {language === 'zh'
                    ? '安裝到 iPhone / iPad 主畫面'
                    : language === 'ja'
                    ? 'ホーム画面に追加'
                    : 'Install on iPhone / iPad'}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-3 text-sm text-slate-200">
                <div className="flex items-center gap-2.5 bg-slate-900/70 p-2.5 rounded-lg border border-slate-700">
                  <Share size={18} className="text-sky-400 shrink-0" />
                  <span>
                    {language === 'zh'
                      ? '1. 點擊 Safari 下方或右上的「分享」按鈕'
                      : language === 'ja'
                      ? '1. Safari の「共有」ボタンをタップ'
                      : '1. Tap the Share button in Safari'}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 bg-slate-900/70 p-2.5 rounded-lg border border-slate-700">
                  <PlusSquare size={18} className="text-emerald-400 shrink-0" />
                  <span>
                    {language === 'zh'
                      ? '2. 往下滑選擇「加入主畫面」即可像 App 一樣開啟'
                      : language === 'ja'
                      ? '2. 「ホーム画面に追加」を選択'
                      : '2. Scroll down and tap Add to Home Screen'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-slate-700 hover:bg-slate-600 py-2 text-sm font-bold text-white transition-colors"
              >
                {language === 'zh' ? '知道了' : language === 'ja' ? '閉じる' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
