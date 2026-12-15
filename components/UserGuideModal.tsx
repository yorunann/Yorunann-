import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Settings,
  Users,
  MonitorPlay,
  Play,
  ArrowLeftRight,
  Wrench,
  LayoutTemplate,
  FileSpreadsheet,
  Sparkles,
  Info,
  ArrowLeft,
  Instagram,
  Github,
  ExternalLink,
} from 'lucide-react';

export type TourStepPrepareKey =
  | 'resize-handle'
  | 'font-zoom'
  | 'header-settings'
  | 'settings-language'
  | 'settings-original-mode'
  | 'roster-count'
  | 'roster-paste'
  | 'roster-paste-inside'
  | 'roster-name'
  | 'roster-logo'
  | 'roster-colors'
  | 'roster-swap'
  | 'roster-game-info'
  | 'project-extend'
  | 'project-drag'
  | 'project-fullscreen'
  | 'game-inc-dec'
  | 'game-auto-k-bb'
  | 'game-hits'
  | 'game-hr'
  | 'game-onbase'
  | 'game-advance'
  | 'game-outs'
  | 'game-auto-inning'
  | 'game-manual-inning'
  | 'game-undo'
  | 'game-redo'
  | 'sub-console'
  | 'sub-player'
  | 'sub-position'
  | 'tool-shortcuts'
  | 'tool-timer'
  | 'mode-lineup'
  | 'mode-rhe'
  | 'record-edit-pa'
  | 'record-pbp'
  | 'record-save'
  | 'record-excel'
  | 'record-json'
  | 'other-obs'
  | 'other-remote'
  | 'other-scoresheet';

interface TourLink {
  label: string;
  url: string;
  icon: 'ig' | 'github';
}

interface TourStep {
  prepareKey: TourStepPrepareKey;
  targets?: string[];
  title: { zh: string; en: string; ja: string };
  description: { zh: string; en: string; ja: string };
  badge?: { zh: string; en: string; ja: string };
  links?: TourLink[];
}

interface GuideCategory {
  id: string;
  number: string;
  title: { zh: string; en: string; ja: string };
  subtitle: { zh: string; en: string; ja: string };
  icon: React.ComponentType<{ className?: string; size?: number }>;
  accent: string;
  steps: TourStep[];
}

const GUIDE_CATEGORIES: GuideCategory[] = [
  {
    id: 'settings',
    number: '01',
    title: { zh: '設定', en: 'Settings', ja: '設定' },
    subtitle: { zh: '畫面比例・字體・語言・模式', en: 'Layout, zoom, language & mode', ja: '画面比率・文字・言語・モード' },
    icon: Settings,
    accent: 'from-blue-500/20 to-indigo-500/20 text-blue-600 border-blue-200 hover:border-blue-400',
    steps: [
      {
        prepareKey: 'resize-handle',
        targets: ['resize-handle'],
        title: { zh: '(1) 畫面比例', en: '(1) Split Ratio', ja: '(1) 画面比率' },
        description: {
          zh: '拖曳預覽畫面與控制台之間的中線，即可自由調整左右兩側的寬度比例。',
          en: 'Drag the vertical divider between the scoreboard preview and control panel to resize both sides.',
          ja: 'プレビューと操作パネルの境界線をドラッグして、左右の幅比率を自由に調整できます。',
        },
        badge: { zh: '左右拖曳中線', en: 'Drag Divider', ja: '境界線をドラッグ' },
      },
      {
        prepareKey: 'font-zoom',
        targets: ['controls-panel'],
        title: { zh: '(2) 字體大小', en: '(2) Font & UI Scale', ja: '(2) 文字サイズ' },
        description: {
          zh: '按住 Ctrl 鍵並滑動滑鼠滾輪（Ctrl + 滾輪），即可直接放大或縮小操作介面與字體大小（Mac 為 Cmd + +/-）。',
          en: 'Hold Ctrl and scroll your mouse wheel (Ctrl + Wheel) to zoom the entire interface and text size.',
          ja: 'Ctrlキーを押しながらマウスホイールを回す（Ctrl + ホイール）ことで、文字と画面サイズを拡大・縮小できます。',
        },
        badge: { zh: 'Ctrl + 滾輪', en: 'Ctrl + Scroll', ja: 'Ctrl + ホイール' },
      },
      {
        prepareKey: 'header-settings',
        targets: ['header-settings-btn'],
        title: { zh: '(3) 右上角設定鍵', en: '(3) Top-Right Settings', ja: '(3) 右上の設定ボタン' },
        description: {
          zh: '點擊右上角齒輪圖示即可開啟系統設定，調整控制台與計分板語言及棒球規則模式。',
          en: 'Click the gear icon in the top-right corner to open System Settings.',
          ja: '右上の歯車アイコンをクリックするとシステム設定が開きます。',
        },
      },
      {
        prepareKey: 'settings-language',
        targets: ['settings-language'],
        title: { zh: '(4) 語言', en: '(4) Language', ja: '(4) 言語' },
        description: {
          zh: '支援繁體中文、English、日本語三語系，且「控制台」與「計分板顯示畫面」可分開獨立設定語言。',
          en: 'Set Console Operator Language and Scoreboard Display Language independently (ZH / EN / JA).',
          ja: '操作盤とスコアボード表示の言語（繁體中文・English・日本語）を別々に設定できます。',
        },
      },
      {
        prepareKey: 'settings-original-mode',
        targets: ['settings-original-mode'],
        title: { zh: '(5) 原始棒球模式', en: '(5) Original Baseball Mode', ja: '(5) リアル野球モード' },
        description: {
          zh: '關閉時依預設自動推進壘包；開啟後每次安打或出局（壘上有人時）會跳出視窗讓您精準指定每位跑者的去向（進壘／得分／出局）。',
          en: 'When enabled, each play with runners on base prompts you to resolve where each runner advanced, scored, or was put out.',
          ja: 'オンにすると、走者がいるプレイごとに各走者の進塁・生還・アウトを細かく指定できます。',
        },
      },
    ],
  },
  {
    id: 'roster-info',
    number: '02',
    title: { zh: '名單、比賽資訊', en: 'Roster & Info', ja: '名簿・試合情報' },
    subtitle: { zh: '人數・匯入・隊徽・主客・資訊', en: 'Lineup, import, logo & colors', ja: '人数・取込・ロゴ・色・情報' },
    icon: Users,
    accent: 'from-emerald-500/20 to-teal-500/20 text-emerald-600 border-emerald-200 hover:border-emerald-400',
    steps: [
      {
        prepareKey: 'roster-count',
        targets: ['roster-lineup-add'],
        title: { zh: '(1) 更改人數', en: '(1) Adjust Roster Size', ja: '(1) 人数の変更' },
        description: {
          zh: '在打線或板凳區點擊「+ 新增」即可增加球員，也能隨時刪除或移至板凳，不限制必須為 9 棒。調整完成記得點擊「更新資訊」。',
          en: 'Click "+ Add" in Lineup or Bench to adjust player count freely (no 9-player limit). Remember to click Update Info.',
          ja: '打順・ベンチの「+ 新增」から選手人数を自由に追加・削除できます。変更後は「情報更新」を押してください。',
        },
      },
      {
        prepareKey: 'roster-paste',
        targets: ['roster-paste-import'],
        title: { zh: '(2) 貼上匯入', en: '(2) Paste Import Button', ja: '(2) 貼付インポート' },
        description: {
          zh: '點擊「貼上匯入」按鈕即可開啟批次名單解析視窗，從 LINE、記事本或 Excel 直接複製整份打線與板凳名單！',
          en: 'Click Paste Import to open the batch roster parser window and import lineups from notes, chat, or Excel.',
          ja: '「貼付インポート」ボタンを押すと、メモやExcelの名簿を一括貼り付けできる専用ウィンドウが開きます。',
        },
      },
      {
        prepareKey: 'roster-paste-inside',
        targets: ['roster-paste-modal'],
        title: { zh: '(3) 貼上匯入使用方法', en: '(3) How to Use Paste Import', ja: '(3) 貼付インポートの使い方' },
        description: {
          zh: '① 在上方輸入框貼上文字（或點「讀取剪貼簿」），支援自動識別守備位置、背號、姓名與打擊率（寫「板凳 / BN」會自動放入板凳區）。② 在下方「匯入預覽」即時微調欄位，或切到「現有名單」批次刪除。③ 點「清空名單後匯入」覆蓋整隊，或「直接接續現有名單」加在後方。',
          en: '1. Paste text (or click Paste Clipboard) above — positions, numbers, names & AVG are auto-detected. 2. Review/edit rows in Preview Import or manage Current Players. 3. Click Clear & Import to replace, or Append to add.',
          ja: '①上の欄にテキストを貼付（守備・背番号・名前・打率を自動認識）。②下の「プレビュー」で微調整し、「現在の選手」タブで一括削除も可能。③「クリアしてインポート」または「追加」で確定します。',
        },
        badge: { zh: '支援換行・逗號・頓號分隔', en: 'Auto-Parse', ja: '自動解析' },
      },
      {
        prepareKey: 'roster-name',
        targets: ['roster-team-name'],
        title: { zh: '(4) 隊伍名稱', en: '(4) Team Name', ja: '(4) チーム名' },
        description: {
          zh: '在此輸入主／客隊顯示名稱或簡稱，改完後按「更新資訊」即會同步套用到所有計分板畫面。',
          en: 'Enter the team abbreviation or display name here and click Update Info to apply.',
          ja: 'チーム名または略称を入力し、「情報更新」を押すとスコアボードに反映されます。',
        },
      },
      {
        prepareKey: 'roster-logo',
        targets: ['roster-team-logo'],
        title: { zh: '(5) 隊徽', en: '(5) Team Logo', ja: '(5) チームロゴ' },
        description: {
          zh: '點擊上傳圖片圖示可匯入隊徽並進行裁切，若為去背 PNG 也可勾選「無邊框與底色模式」。',
          en: 'Upload and crop a team logo image. Transparent PNGs also support a clean no-border mode.',
          ja: 'ロゴ画像をアップロードしてトリミングできます。透過PNG向けの枠なし表示にも対応。',
        },
      },
      {
        prepareKey: 'roster-colors',
        targets: ['roster-team-colors'],
        title: { zh: '(6) 顏色', en: '(6) Team & Base Colors', ja: '(6) チーム・ベース色' },
        description: {
          zh: '可分別設定「隊伍代表色」（影響背景、特效與全壘打動畫）以及「壘包亮燈顏色」。',
          en: 'Customize both Team Color (backgrounds & HR animations) and Base Color (occupied base highlights).',
          ja: 'チームカラー（背景やHR演出）とベース点灯色をそれぞれカスタマイズできます。',
        },
      },
      {
        prepareKey: 'roster-swap',
        targets: ['roster-swap-teams'],
        title: { zh: '(7) 主客交換', en: '(7) Swap Home / Away', ja: '(7) 先攻・後攻入替' },
        description: {
          zh: '點擊「主客隊交換」即可一鍵對調主客隊位置與編輯面板順序。',
          en: 'Click Swap Teams to swap Away and Home teams across the scoreboard and editor.',
          ja: '「攻守交替 / Swap Teams」でホームとアウェイを一括入れ替えできます。',
        },
      },
      {
        prepareKey: 'roster-game-info',
        targets: ['roster-game-info'],
        title: { zh: '(8) 比賽資訊', en: '(8) Game Info', ja: '(8) 試合情報' },
        description: {
          zh: '展開「Game Info 比賽資訊」可新增、編輯或刪除賽事名稱、場次、日期等顯示文字。',
          en: 'Expand Game Info to add or edit league name, game ID, date, or custom broadcast tags.',
          ja: '試合情報を展開して、大会名・日付・試合番号などの表示テキストを編集できます。',
        },
      },
    ],
  },
  {
    id: 'project',
    number: '03',
    title: { zh: 'Project 模式', en: 'Project Mode', ja: 'Projectモード' },
    subtitle: { zh: '延伸螢幕・視窗拖曳・全螢幕', en: 'Dual screen, window drag & fullscreen', ja: '拡張画面・ドラッグ・全画面' },
    icon: MonitorPlay,
    accent: 'from-violet-500/20 to-purple-500/20 text-violet-600 border-violet-200 hover:border-violet-400',
    steps: [
      {
        prepareKey: 'project-extend',
        targets: ['header-project-btn'],
        title: { zh: '(1) 延伸螢幕設定', en: '(1) Extended Display', ja: '(1) 拡張ディスプレイ' },
        description: {
          zh: '連接第二台螢幕或現場大螢幕後，請先將電腦顯示模式設為「延伸」（Windows 按 Win + P 選擇延伸），控制台與觀眾畫面就能分開顯示。',
          en: 'Connect a second display or stadium screen and set your OS display mode to "Extend" (Win + P on Windows).',
          ja: 'サブモニターや球場スクリーンを接続し、OSの表示設定を「拡張」（Win + P）にします。',
        },
        badge: { zh: 'Win + P 延伸顯示', en: 'Extend Screen', ja: '拡張モード' },
      },
      {
        prepareKey: 'project-drag',
        targets: ['header-project-btn'],
        title: { zh: '(2) 開網頁、拖曳', en: '(2) Open Window & Drag', ja: '(2) 別窓を開いてドラッグ' },
        description: {
          zh: '點擊上方工具列的「Project」圖示會開啟獨立的計分板網頁視窗；將該視窗拖曳到延伸的第二螢幕上，所有比分與動畫皆會即時同步。',
          en: 'Click Project to pop out a standalone scoreboard window, then drag it onto your second monitor. Everything syncs in real time.',
          ja: 'Projectボタンで独立した表示ウィンドウが開きます。そのままサブモニターへドラッグするとリアルタイム同期されます。',
        },
      },
      {
        prepareKey: 'project-fullscreen',
        targets: ['header-fullscreen-btn'],
        title: { zh: '(3) 全螢幕', en: '(3) Fullscreen', ja: '(3) 全画面表示' },
        description: {
          zh: '拖過去後點擊右上角「全螢幕」按鈕（或在投影視窗內按全螢幕鈕／雙擊左上標題），即可滿版呈現乾淨計分板。',
          en: 'Click the Fullscreen button (or double-click the header title) to fill the entire display cleanly.',
          ja: '全画面ボタンを押すか、投影ウィンドウ側を全画面にすると綺麗にスコアボードを表示できます。',
        },
      },
    ],
  },
  {
    id: 'gameplay',
    number: '04',
    title: { zh: '比賽進行', en: 'Gameplay', ja: '試合進行' },
    subtitle: { zh: '球數・安打・全壘打・換局・Undo', en: 'Counts, hits, HR, innings & undo', ja: 'カウント・安打・HR・交代・戻す' },
    icon: Play,
    accent: 'from-amber-500/20 to-orange-500/20 text-amber-600 border-amber-200 hover:border-amber-400',
    steps: [
      {
        prepareKey: 'game-inc-dec',
        targets: ['game-count-ball', 'game-count-strike', 'game-count-out', 'game-count-extra'],
        title: { zh: '(1) 增加減少', en: '(1) Increment / Decrement', ja: '(1) 増減コントロール' },
        description: {
          zh: '點擊「壞球 / 好球 / 出局」主按鈕可 +1，右側「-」按鈕或對主按鈕按右鍵可 -1；下方亦可「重置好壞球」或記錄「界外球」。',
          en: 'Click Ball/Strike/Out to add 1, or click "-" / right-click to subtract 1. Use Reset Count or Foul below as needed.',
          ja: 'ボール・ストライク・アウトを押すと+1、右の「-」または右クリックで-1。カウントリセットやファウルも使用可能です。',
        },
      },
      {
        prepareKey: 'game-auto-k-bb',
        targets: ['game-count-ball', 'game-count-strike'],
        title: { zh: '(2) 自動三振、自動四壞', en: '(2) Auto Strikeout & Walk', ja: '(2) 自動三振・自動四球' },
        description: {
          zh: '記到第 3 顆好球會自動判定三振：播放 K 動畫、出局數 +1 並自動切換下一位打者；記到第 4 顆壞球則自動四壞上壘、推進強迫進壘跑者並換下一棒。',
          en: '3rd Strike automatically triggers K animation, +1 Out, and Next Batter. 4th Ball automatically walks the batter and advances forced runners.',
          ja: '3ストライクで自動的に三振（K演出・アウト+1・次打者）、4ボールで自動的に四球出塁・進塁・次打者へ進みます。',
        },
      },
      {
        prepareKey: 'game-hits',
        targets: ['game-hit-btn'],
        title: { zh: '(3) 安打', en: '(3) Hits (1B / 2B / 3B)', ja: '(3) 安打 (1B / 2B / 3B)' },
        description: {
          zh: '點擊「一壘安 / 二壘安 / 三壘安」會自動記錄打席、推進跑者、累加安打與得分，並換到下一位打者。',
          en: 'Click 1B, 2B, or 3B to log the hit, advance runners, update hits/score, and move to the next batter.',
          ja: '単打・二塁打・三塁打をクリックすると、走者進塁・安打/得点加算・次打者への切り替えを自動処理します。',
        },
      },
      {
        prepareKey: 'game-hr',
        targets: ['game-hr'],
        title: { zh: '(4) 全壘打', en: '(4) Home Run', ja: '(4) ホームラン' },
        description: {
          zh: '點擊「HR」按鈕會依壘上人數計算得分並觸發專屬全壘打動畫；長按 0.5 秒可鎖定慶祝畫面，再點一下即可退場。',
          en: 'Click HR to score all runners and play the Home Run animation. Hold 0.5s to lock celebration; click again to exit.',
          ja: 'HRボタンで全員生還と専用ホームラン演出を発動します。0.5秒長押しで演出を固定でき、再クリックで終了します。',
        },
      },
      {
        prepareKey: 'game-onbase',
        targets: ['game-onbase'],
        title: { zh: '(5) 上壘', en: '(5) On-Base', ja: '(5) 出塁' },
        description: {
          zh: '支援四壞、敬遠、觸身、失誤上壘、暴投不死三振 (K+WP) 與捕逸不死三振 (K+PB)，點選即可直接紀錄上壘。',
          en: 'Record walks (BB), intentional walks (IBB), HBP, reach on error, or dropped 3rd strikes (K+WP / K+PB).',
          ja: '四球・敬遠・死球・失策・振り逃げ（K+WP / K+PB）などの出塁を素早く記録できます。',
        },
      },
      {
        prepareKey: 'game-advance',
        targets: ['game-advance'],
        title: { zh: '(6) 進壘', en: '(6) Runner Advance', ja: '(6) 進塁' },
        description: {
          zh: '發生「暴投 (WP)」、「捕逸 (PB)」或「犯規 (BK)」時使用此區按鈕，系統會推進壘上跑者並在逐打席紀錄中標記事件。',
          en: 'Use WP, PB, or BK when runners advance without a hit or walk; events are also logged into Play-by-Play.',
          ja: '暴投(WP)・捕逸(PB)・ボーク(BK)で走者が進塁した際に使用します。打席内イベントとしても記録されます。',
        },
      },
      {
        prepareKey: 'game-outs',
        targets: ['game-outs'],
        title: { zh: '(7) 出局', en: '(7) Outs', ja: '(7) アウト' },
        description: {
          zh: '可點擊高飛、滾地或開啟「打者出局」選單（含高飛犧牲打、犧牲短打、雙殺、野選、三振等），自動累加出局數並輪替打者。',
          en: 'Record Flyout, Groundout, or open Batter Out options (SF, SH, Double Play, FC, K) to log outs and advance the order.',
          ja: 'フライ・ゴロ、または打者アウト詳細（犠飛・犠打・併殺・野選・三振）を記録し、自動で次の打者へ進みます。',
        },
      },
      {
        prepareKey: 'game-auto-inning',
        targets: ['game-count-out'],
        title: { zh: '(8) 三出局自動換局', en: '(8) Auto Inning Switch at 3 Outs', ja: '(8) 3アウト自動チェンジ' },
        description: {
          zh: '當該半局累積達 3 出局時，系統會自動清空好壞球與壘包狀態、切換攻守半局並保留兩隊棒次進度。',
          en: 'Reaching 3 outs automatically clears counts and bases and advances to the next half-inning.',
          ja: '3アウトになると、カウントと走者を自動クリアして次のイニング表裏へ切り替わります。',
        },
      },
      {
        prepareKey: 'game-manual-inning',
        targets: ['game-inning'],
        title: { zh: '(9) 手動換局', en: '(9) Manual Inning Control', ja: '(9) 手動イニング変更' },
        description: {
          zh: '可直接輸入局數數字，或點擊「換局 +」前進下一半局、點擊「-」退回上一半局。',
          en: 'Edit the inning number directly, or click "+" / "-" to step forward or backward by half-inning.',
          ja: 'イニング数を直接入力するか、「+」「-」ボタンで手動で半イニングを前後させられます。',
        },
      },
      {
        prepareKey: 'game-undo',
        targets: ['game-undo'],
        title: { zh: '(10) Undo（復原）', en: '(10) Undo', ja: '(10) 元に戻す (Undo)' },
        description: {
          zh: '按錯按鈕沒關係！可直接點擊控制台「復原」按鈕，或使用鍵盤快捷鍵 Ctrl + Z 回到上一步狀態。',
          en: 'Made a mistake? Click the Undo button or press Ctrl + Z to revert the last action.',
          ja: '操作を間違えても、「戻す」ボタンまたはキーボードの Ctrl + Z ですぐに直前の状態へ戻せます。',
        },
        badge: { zh: '直接點擊 或 Ctrl + Z', en: 'Click or Ctrl + Z', ja: 'クリック / Ctrl + Z' },
      },
      {
        prepareKey: 'game-redo',
        targets: ['game-redo'],
        title: { zh: '(11) Redo（重做）', en: '(11) Redo', ja: '(11) やり直す (Redo)' },
        description: {
          zh: '不小心多按了一次復原？點擊「重做」按鈕（或按 Ctrl + Y）即可恢復剛才取消的操作。',
          en: 'Reverted one step too far? Click Redo (or press Ctrl + Y) to restore the undone action.',
          ja: '戻しすぎた場合は、「やり直す」ボタンまたは Ctrl + Y でやり直せます。',
        },
        badge: { zh: '直接點擊 或 Ctrl + Y', en: 'Click or Ctrl + Y', ja: 'クリック / Ctrl + Y' },
      },
    ],
  },
  {
    id: 'substitution',
    number: '05',
    title: { zh: '換人', en: 'Substitutions', ja: '選手交代' },
    subtitle: { zh: '控制台代打換投・名單・守位', en: 'Pinch hit, pitcher & positions', ja: '代打・投手交代・守備位置' },
    icon: ArrowLeftRight,
    accent: 'from-rose-500/20 to-pink-500/20 text-rose-600 border-rose-200 hover:border-rose-400',
    steps: [
      {
        prepareKey: 'sub-console',
        targets: ['sub-matchup'],
        title: { zh: '(1) 控制台代打、換投', en: '(1) Console Pinch-Hit & Pitching Change', ja: '(1) 操作盤からの代打・投手交代' },
        description: {
          zh: '在控制台「現正投打對決」卡片中，透過下拉選單即可直接從板凳挑選投手或代打／代跑球員上場，並會自動記入換人紀錄。',
          en: 'Use the dropdowns in Current Matchup to bring in a relief pitcher or pinch hitter directly from the bench.',
          ja: '「現在の対決」カードのプルダウンから、ベンチの投手や代打をワンステップで交代出場させられます。',
        },
      },
      {
        prepareKey: 'sub-player',
        targets: ['roster-lineup-section'],
        title: { zh: '(2) 更換人員', en: '(2) Swap or Replace Players', ja: '(2) 選手の入れ替え' },
        description: {
          zh: '切換到「比賽資訊與名單」後，點擊打線或板凳任一球員列即可反白選取，再點另一位球員即可直接互換（或拖曳左側 ⋮⋮ 排序、點 ✎ 編輯）。',
          en: 'In Teams & Info, click any player row to select them, then click another lineup/bench player to swap them immediately.',
          ja: '名簿タブで選手行をクリックして選択し、別の選手をクリックすると即座に入れ替えできます（ドラッグ並替も可）。',
        },
      },
      {
        prepareKey: 'sub-position',
        targets: ['roster-lineup-section'],
        title: { zh: '(3) 更換守備位置', en: '(3) Swap Defensive Positions', ja: '(3) 守備位置の交換・変更' },
        description: {
          zh: '在打線中直接點擊某位球員右側的守備位置標籤（如 SS、CF），再點擊另一位球員的守位即可互換守備位置；雙擊守位文字則可直接輸入修改。',
          en: 'Click a player\'s position tag (e.g. SS) and click another player\'s position tag to swap positions, or double-click to type a new one.',
          ja: '選手右側の守備位置（SSなど）をクリックして別の選手の守備位置を押すと交換、ダブルクリックで直接編集できます。',
        },
      },
    ],
  },
  {
    id: 'tools',
    number: '06',
    title: { zh: '小工具', en: 'Tools', ja: '便利ツール' },
    subtitle: { zh: '快捷鍵・投球計時器', en: 'Keyboard shortcuts & timer', ja: 'ショートカット・タイマー' },
    icon: Wrench,
    accent: 'from-cyan-500/20 to-sky-500/20 text-cyan-600 border-cyan-200 hover:border-cyan-400',
    steps: [
      {
        prepareKey: 'tool-shortcuts',
        targets: ['header-shortcuts-btn'],
        title: { zh: '(1) 快捷鍵', en: '(1) Keyboard Shortcuts', ja: '(1) ショートカットキー' },
        description: {
          zh: '點擊右上角鍵盤圖示可自訂所有好壞球、出局、安打、全壘打與復原等快捷鍵，讓您視線不離開球場也能高速盲操作記分。',
          en: 'Click the keyboard icon to customize hotkeys for counts, hits, outs, HR, and undo for fast eyes-free operation.',
          ja: 'キーボードアイコンからカウント・安打・HR・Undoなどのショートカットを自由に設定でき、素早く操作できます。',
        },
      },
      {
        prepareKey: 'tool-timer',
        targets: ['tool-timer'],
        title: { zh: '(2) 計時器', en: '(2) Pitch Timer', ja: '(2) ピッチクロック' },
        description: {
          zh: '展開控制台下方的「Settings & Timer」即可設定秒數、開始／暫停倒數、重置計時器，也能用右側眼睛圖示控制是否在計分板顯示。',
          en: 'Expand Settings & Timer to configure seconds, Start/Stop, Reset, or toggle timer visibility on the scoreboard.',
          ja: '「設定とタイマー」を展開して秒数設定、開始・停止、リセット、および表示のオン・オフが行えます。',
        },
      },
    ],
  },
  {
    id: 'display-modes',
    number: '07',
    title: { zh: '多種顯示模式(補充)', en: 'Display Modes', ja: '表示モード(補足)' },
    subtitle: { zh: '打線模式・局間模式', en: 'Lineup view & RHE summary', ja: '打順モード・RHEモード' },
    icon: LayoutTemplate,
    accent: 'from-purple-500/20 to-fuchsia-500/20 text-purple-600 border-purple-200 hover:border-purple-400',
    steps: [
      {
        prepareKey: 'mode-lineup',
        targets: ['mode-lineup'],
        title: { zh: '(1) 打線模式（平常比賽進行的畫面）', en: '(1) Lineup Mode', ja: '(1) 打順モード（通常試合進行）' },
        description: {
          zh: '適合賽前公布先發陣容或平常比賽進行時使用！畫面兩側會完整顯示主客隊打線與守位，中央同步呈現即時比分、打者近況、投手數據與好壞球燈號。',
          en: 'Ideal for live game progress and pre-game intros: displays both full lineups alongside live count, diamond, and batter/pitcher status.',
          ja: '試合進行中や試合前に両チームのスタメン・守備位置と、中央のスコア・カウント・投打状況を同時に表示します。',
        },
      },
      {
        prepareKey: 'mode-rhe',
        targets: ['mode-rhe'],
        title: { zh: '(2) 局間模式（賽中可以切換的畫面）', en: '(2) RHE / Inning Mode', ja: '(2) RHEモード（イニング間）' },
        description: {
          zh: '半局結束或比賽中換局空檔時，可切換為局間模式展示完整九局比分表與 R（得分）、H（安打）、E（失誤）統計。',
          en: 'Switch to RHE mode between half-innings to display the full inning-by-inning linescore and R/H/E totals.',
          ja: 'イニング間の攻守交替時に切り替えることで、全イニングのスコア表とR・H・E統計を大きく見やすく表示できます。',
        },
      },
    ],
  },
  {
    id: 'records',
    number: '08',
    title: { zh: '記錄表', en: 'Game Records', ja: '試合記録表' },
    subtitle: { zh: '更正結果・逐打席・存檔・匯出', en: 'Edit AB, Play-by-Play, Save & Export', ja: '打席訂正・一球速報・保存・出力' },
    icon: FileSpreadsheet,
    accent: 'from-green-500/20 to-emerald-500/20 text-green-600 border-green-200 hover:border-green-400',
    steps: [
      {
        prepareKey: 'record-edit-pa',
        targets: ['record-edit-pa'],
        title: { zh: '(1) 打席結果更正', en: '(1) Correct At-Bat Outcome', ja: '(1) 打席結果の訂正' },
        description: {
          zh: '在「攻守紀錄表」的球員打席結果歷程中，直接點擊任意打席標籤，即可於右側面板快速更正成正確的安打／出局／保送結果，數據會自動重算。',
          en: 'Click any at-bat pill in the Box Score table to replace its outcome from the right palette; stats recalculate automatically.',
          ja: 'ボックススコアの打席履歴バッジをクリックすると、右側のパレットから正しい結果へ即座に訂正できます。',
        },
      },
      {
        prepareKey: 'record-pbp',
        targets: ['record-pbp-panel'],
        title: { zh: '(2) 逐打席紀錄', en: '(2) Play-by-Play Log', ja: '(2) 打席別詳細ログ' },
        description: {
          zh: '切換到「逐打席紀錄」分頁可依局數瀏覽每打席的棒次、打席結果、結束好壞球燈號與壘包狀態；點擊卡片可展開查看投手、跑壘推進與事件。',
          en: 'View every plate appearance with inning filters, count lights, bases, and click any card to expand pitcher & runner details.',
          ja: '各打席の結果・カウントランプ・塁状況をイニング別に確認でき、カードをクリックすると投手や走者進塁も展開できます。',
        },
      },
      {
        prepareKey: 'record-save',
        targets: ['record-archive-box'],
        title: { zh: '(3) 存檔', en: '(3) Save Game Archive', ja: '(3) 記録の保存' },
        description: {
          zh: '在「存檔紀錄簿」分頁可輸入比賽標題與備註並將本場比賽保存於瀏覽器中，日後隨時一鍵「載入至計分板」繼續或回顧。',
          en: 'Save the current match with a title and notes in Saved Archive, and reload it back to the scoreboard anytime.',
          ja: 'タイトルとメモを入力して現在の試合を保存でき、後からいつでもスコアボードへ再読み込みできます。',
        },
      },
      {
        prepareKey: 'record-excel',
        targets: ['record-export-excel'],
        title: { zh: '(4) 匯出 Excel', en: '(4) Export Excel (.xlsx)', ja: '(4) Excel出力 (.xlsx)' },
        description: {
          zh: '點擊即可下載包含「攻守紀錄表 (Box Score)」與「逐打席紀錄 (Play-by-Play)」雙工作表的 .xlsx Excel 檔案，方便賽後整理統計。',
          en: 'Download an .xlsx workbook containing both Box Score and Play-by-Play worksheets.',
          ja: '「ボックススコア」と「打席別記録」の2シートを含むExcelファイル(.xlsx)をワンクリックで出力できます。',
        },
      },
      {
        prepareKey: 'record-json',
        targets: ['record-export-json'],
        title: { zh: '(5) 匯出 JSON', en: '(5) Export / Import JSON', ja: '(5) JSON出力・取込' },
        description: {
          zh: '可將整場比賽的完整陣容、比分、數據與逐打席資料備份成 .json 檔案，也能於此處隨時重新匯入還原整場紀錄。',
          en: 'Back up the entire game dataset as a .json file or re-import it later on any device.',
          ja: '試合データ全体をJSONファイルとしてバックアップし、別のPCや後日にそのまま復元できます。',
        },
      },
    ],
  },
  {
    id: 'others',
    number: '09',
    title: { zh: '其他功能', en: 'More Features', ja: 'その他機能' },
    subtitle: { zh: 'OBS 轉播・手機遙控・Scorebook', en: 'OBS, Remote & Scorebook sync', ja: 'OBS・遠隔操作・連携' },
    icon: Sparkles,
    accent: 'from-orange-500/20 to-red-500/20 text-orange-600 border-orange-200 hover:border-orange-400',
    steps: [
      {
        prepareKey: 'other-obs',
        targets: ['header-obs-btn'],
        title: { zh: '(1) OBS 透明圖層', en: '(1) OBS Browser Overlay', ja: '(1) OBS 透過オーバーレイ' },
        description: {
          zh: '點擊上方「OBS」按鈕即可複製 100% 透明背景的 1920×1080 瀏覽器來源網址，支援轉播計分卡、先發打線與數據字卡即時疊加在直播畫面！',
          en: 'Click OBS to generate a transparent 1920×1080 Browser Source URL for scorebug, lineups, and broadcast stat cards.',
          ja: 'OBSボタンから完全背景透過の1920×1080ブラウザソースURLを取得でき、配信画面にそのまま重ねられます。',
        },
      },
      {
        prepareKey: 'other-remote',
        targets: ['header-remote-btn'],
        title: { zh: '(2) 遙控模式', en: '(2) Mobile Remote Control', ja: '(2) スマホ遠隔操作' },
        description: {
          zh: '點擊手機圖示開啟遙控連線視窗，用手機掃描 QR Code 或輸入房間代碼，就能把手機變身無線記分遙控器，在場邊輕鬆記分並即時同步。',
          en: 'Click the phone icon and scan the QR code or enter the room code to control the scoreboard wirelessly from your phone.',
          ja: 'スマホアイコンからQRコードを読み取るかルーム番号を入力すると、スマホを無線リモコンとして操作できます。',
        },
      },
      {
        prepareKey: 'other-scoresheet',
        targets: ['header-scoresheet-btn'],
        title: { zh: '(3) 同步 Scorebook（開發中）', en: '(3) Scorebook Sync (WIP)', ja: '(3) Scorebook 同期（開発中）' },
        description: {
          zh: '實驗性連線功能（持續開發中）：可連結外部電子記錄表網址，即時同步雙方先發名單、棒次與比賽進度。',
          en: 'Experimental (in development): connect an external electronic scoresheet to sync lineups and game state live.',
          ja: '開発中の機能です：外部の電子スコアシートURLを連携し、スタメンや進行状況をリアルタイム同期します。',
        },
        badge: { zh: '開發中 (Beta)', en: 'In Development', ja: '開発中' },
      },
    ],
  },
  {
    id: 'info',
    number: '10',
    title: { zh: '資訊', en: 'Creator Info', ja: '制作・情報' },
    subtitle: { zh: '製作、設計與發想：Yorunann', en: 'Made & Designed by Yorunann', ja: '制作・デザイン：Yorunann' },
    icon: Info,
    accent: 'from-slate-500/20 to-zinc-500/20 text-slate-700 border-slate-300 hover:border-slate-500',
    steps: [],
  },
];

const AutoKBBWalkthroughDemo: React.FC<{ lang: 'zh' | 'en' | 'ja' }> = ({ lang }) => {
  // 0: 1S, 1: 2S, 2: K!, 3: K! hold, 4: 1B, 5: 2B, 6: 3B, 7: BB!, 8: BB! hold
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFrame(f => (f + 1) % 9);
    }, 900);
    return () => clearInterval(id);
  }, []);

  const isStrikePhase = frame <= 3;
  const strikes = frame === 0 ? 1 : frame === 1 ? 2 : isStrikePhase ? 3 : 0;
  const balls = !isStrikePhase ? Math.min(4, frame - 3) : 0;
  const isK = frame === 2 || frame === 3;
  const isBB = frame === 7 || frame === 8;

  const statusText = (() => {
    if (frame === 0) return lang === 'zh' ? '一好球 (1S)' : lang === 'ja' ? '1ストライク' : 'Strike 1';
    if (frame === 1) return lang === 'zh' ? '兩好球 (2S)' : lang === 'ja' ? '2ストライク' : 'Strike 2';
    if (isK) return lang === 'zh' ? '三振！播放 K 動畫・出局 +1・自動換人' : lang === 'ja' ? '三振！K演出・アウト+1・次打者' : 'Strikeout (K)! Out +1 & Next Batter';
    if (frame === 4) return lang === 'zh' ? '一壞球 (1B)' : lang === 'ja' ? '1ボール' : 'Ball 1';
    if (frame === 5) return lang === 'zh' ? '兩壞球 (2B)' : lang === 'ja' ? '2ボール' : 'Ball 2';
    if (frame === 6) return lang === 'zh' ? '三壞球 (3B)' : lang === 'ja' ? '3ボール' : 'Ball 3';
    return lang === 'zh' ? '四壞！打者上一壘・強迫進壘・自動換人' : lang === 'ja' ? '四球！一塁へ出塁・次打者へ' : 'Walk (BB)! Runner to 1B & Next Batter';
  })();

  return (
    <div className="rounded-xl bg-slate-950/90 border border-slate-700/80 p-3 space-y-2.5 select-none">
      {/* Phase Toggle Pills */}
      <div className="flex items-center justify-between gap-2 text-[10px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFrame(0)}
            className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
              isStrikePhase
                ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
            }`}
          >
            {lang === 'zh' ? '演示：自動三振' : lang === 'ja' ? '実演：自動三振' : 'Demo: Auto K'}
          </button>
          <button
            type="button"
            onClick={() => setFrame(4)}
            className={`px-2 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
              !isStrikePhase
                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
            }`}
          >
            {lang === 'zh' ? '演示：自動四壞' : lang === 'ja' ? '実演：自動四球' : 'Demo: Auto BB'}
          </button>
        </div>
        <span className="text-slate-500 font-mono">{isStrikePhase ? 'STRIKE' : 'BALL'}</span>
      </div>

      {/* Live B/S/O + Mini Diamond Visual */}
      <div className="flex items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-2">
        <div className="space-y-1.5">
          {/* B row */}
          <div className="flex items-center gap-1.5">
            <span className="w-3 text-[11px] font-black font-mono text-emerald-400">B</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3].map(i => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    i < balls
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399] scale-110'
                      : 'bg-slate-700/80 border border-slate-600/60'
                  }`}
                />
              ))}
            </div>
          </div>
          {/* S row */}
          <div className="flex items-center gap-1.5">
            <span className="w-3 text-[11px] font-black font-mono text-amber-400">S</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2].map(i => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    i < strikes
                      ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24] scale-110'
                      : 'bg-slate-700/80 border border-slate-600/60'
                  }`}
                />
              ))}
            </div>
          </div>
          {/* O row */}
          <div className="flex items-center gap-1.5">
            <span className="w-3 text-[11px] font-black font-mono text-rose-400">O</span>
            <div className="flex items-center gap-1">
              {[0, 1].map(i => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-200 ${
                    isK && i === 0
                      ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e] scale-110'
                      : 'bg-slate-700/80 border border-slate-600/60'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Center Result Callout + Mini Base Diamond */}
        <div className="flex items-center gap-2.5">
          {isK ? (
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/60 text-rose-300 font-black text-xs tracking-wider animate-pulse">
              K {lang === 'zh' ? '三振' : lang === 'ja' ? '三振' : 'OUT'}
            </span>
          ) : isBB ? (
            <span className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-300 font-black text-xs tracking-wider animate-pulse">
              BB {lang === 'zh' ? '保送' : lang === 'ja' ? '四球' : 'WALK'}
            </span>
          ) : (
            <span className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-mono font-bold text-xs">
              {balls}-{strikes}
            </span>
          )}

          {/* Mini 1B/2B/3B diamond */}
          <svg viewBox="0 0 36 32" className="w-8 h-7 shrink-0" aria-hidden="true">
            <rect
              x="14"
              y="3"
              width="8"
              height="8"
              transform="rotate(45 18 7)"
              className="fill-slate-800 stroke-slate-600"
              strokeWidth="1.5"
            />
            <rect
              x="4"
              y="13"
              width="8"
              height="8"
              transform="rotate(45 8 17)"
              className="fill-slate-800 stroke-slate-600"
              strokeWidth="1.5"
            />
            <rect
              x="24"
              y="13"
              width="8"
              height="8"
              transform="rotate(45 28 17)"
              className={isBB ? 'fill-amber-400 stroke-amber-200' : 'fill-slate-800 stroke-slate-600'}
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>

      {/* Step Status Caption */}
      <div
        className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border text-center transition-colors ${
          isK
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            : isBB
            ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
            : isStrikePhase
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
        }`}
      >
        {statusText}
      </div>
    </div>
  );
};

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'en' | 'zh' | 'ja';
  onPrepareStep?: (stepKey: TourStepPrepareKey | null) => void;
}

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  language = 'zh',
  onPrepareStep,
}) => {
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [showInfoPage, setShowInfoPage] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const didScrollKeyRef = useRef<string>('');

  const lang = language === 'en' ? 'en' : language === 'ja' ? 'ja' : 'zh';
  const activeCategory = GUIDE_CATEGORIES.find(c => c.id === activeCategoryId) || null;
  const activeStep = activeCategory ? activeCategory.steps[stepIndex] || null : null;

  const handleCloseAll = useCallback(() => {
    setActiveCategoryId(null);
    setShowInfoPage(false);
    setStepIndex(0);
    setSpotlightRect(null);
    didScrollKeyRef.current = '';
    onPrepareStep?.(null);
    onClose();
  }, [onClose, onPrepareStep]);

  const handleBackToMenu = useCallback(() => {
    setActiveCategoryId(null);
    setShowInfoPage(false);
    setStepIndex(0);
    setSpotlightRect(null);
    didScrollKeyRef.current = '';
    onPrepareStep?.(null);
  }, [onPrepareStep]);

  // Reset when modal closes externally
  useEffect(() => {
    if (!isOpen) {
      setActiveCategoryId(null);
      setShowInfoPage(false);
      setStepIndex(0);
      setSpotlightRect(null);
      didScrollKeyRef.current = '';
    }
  }, [isOpen]);

  // Trigger layout preparation whenever activeStep changes
  useEffect(() => {
    if (!isOpen || !activeStep) return;
    onPrepareStep?.(activeStep.prepareKey);
  }, [isOpen, activeStep, onPrepareStep]);

  const measureTargets = useCallback((shouldScroll: boolean) => {
    if (!activeStep || !activeStep.targets || activeStep.targets.length === 0) {
      setSpotlightRect(null);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ w: vw, h: vh });

    const matched: HTMLElement[] = [];
    for (const targetKey of activeStep.targets) {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${targetKey}"]`));
      for (const el of nodes) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          matched.push(el);
        }
      }
    }

    if (matched.length === 0) {
      setSpotlightRect(null);
      return;
    }

    if (shouldScroll) {
      const firstEl = matched[0];
      const firstRect = firstEl.getBoundingClientRect();
      // Only scroll if out of view or inside a scrollable panel
      const isOutOfView = firstRect.top < 64 || firstRect.bottom > vh - 40;
      if (isOutOfView) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }
    }

    let minLeft = Infinity;
    let minTop = Infinity;
    let maxRight = -Infinity;
    let maxBottom = -Infinity;

    for (const el of matched) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      minLeft = Math.min(minLeft, r.left);
      minTop = Math.min(minTop, r.top);
      maxRight = Math.max(maxRight, r.right);
      maxBottom = Math.max(maxBottom, r.bottom);
    }

    if (!isFinite(minLeft)) {
      setSpotlightRect(null);
      return;
    }

    const pad = 8;
    const left = Math.max(6, minLeft - pad);
    const top = Math.max(6, minTop - pad);
    const right = Math.min(vw - 6, maxRight + pad);
    const bottom = Math.min(vh - 6, maxBottom + pad);
    const width = Math.max(16, right - left);
    const height = Math.max(16, bottom - top);

    setSpotlightRect({ left, top, right, bottom, width, height });
  }, [activeStep]);

  // Track target bounding rect smoothly as tabs/modals mount & scroll
  useEffect(() => {
    if (!isOpen || !activeStep) return;

    const scrollKey = `${activeCategoryId}:${stepIndex}`;
    const needsInitialScroll = didScrollKeyRef.current !== scrollKey;

    const runMeasure = (allowScroll: boolean) => {
      if (allowScroll && didScrollKeyRef.current !== scrollKey) {
        const hasAny = (activeStep.targets || []).some(t => {
          const el = document.querySelector<HTMLElement>(`[data-tour="${t}"]`);
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        if (hasAny) {
          didScrollKeyRef.current = scrollKey;
          measureTargets(true);
          return;
        }
      }
      measureTargets(false);
    };

    runMeasure(needsInitialScroll);
    const t1 = setTimeout(() => runMeasure(true), 60);
    const t2 = setTimeout(() => runMeasure(true), 180);
    const t3 = setTimeout(() => runMeasure(false), 360);
    const t4 = setTimeout(() => runMeasure(false), 550);

    const onScrollOrResize = () => measureTargets(false);
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [isOpen, activeCategoryId, stepIndex, activeStep, measureTargets]);

  // Keyboard navigation inside guide & spotlight
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (activeCategory || showInfoPage) {
          handleBackToMenu();
        } else {
          handleCloseAll();
        }
        return;
      }
      if (!activeCategory) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (stepIndex < activeCategory.steps.length - 1) {
          setStepIndex(s => s + 1);
        } else {
          handleBackToMenu();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (stepIndex > 0) {
          setStepIndex(s => s - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, activeCategory, showInfoPage, stepIndex, handleBackToMenu, handleCloseAll]);

  if (!isOpen) return null;

  // Compute smart position for the floating spotlight tooltip card so it sits on the dimmed region
  const getTooltipPosition = (): React.CSSProperties => {
    const cardW = Math.min(390, viewport.w - 24);
    const estH = activeStep?.prepareKey === 'game-auto-k-bb' ? 400 : 250;
    const margin = 16;

    if (!spotlightRect) {
      return {
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: `${cardW}px`,
      };
    }

    const { left, top, right, bottom, width, height } = spotlightRect;
    const spaceBelow = viewport.h - bottom;
    const spaceAbove = top;
    const spaceLeft = left;
    const spaceRight = viewport.w - right;

    // If highlighted area covers nearly the whole screen, pin nicely at bottom-right or bottom-center
    const coversMost = width > viewport.w * 0.72 && height > viewport.h * 0.65;
    if (coversMost) {
      return {
        right: `${margin}px`,
        bottom: `${margin + 12}px`,
        width: `${cardW}px`,
      };
    }

    // Prefer left or right if target is tall/narrow (like resize handle or tall side panel)
    if ((height > viewport.h * 0.45 || spaceLeft >= cardW + 32) && spaceLeft >= cardW + 24) {
      const clampedTop = Math.max(margin, Math.min(viewport.h - estH - margin, top + height / 2 - estH / 2));
      return {
        left: `${Math.max(margin, left - cardW - 16)}px`,
        top: `${clampedTop}px`,
        width: `${cardW}px`,
      };
    }

    if (spaceBelow >= estH + 24) {
      const centeredLeft = Math.max(margin, Math.min(viewport.w - cardW - margin, left + width / 2 - cardW / 2));
      return {
        left: `${centeredLeft}px`,
        top: `${Math.min(viewport.h - estH - margin, bottom + 14)}px`,
        width: `${cardW}px`,
      };
    }

    if (spaceAbove >= estH + 24) {
      const centeredLeft = Math.max(margin, Math.min(viewport.w - cardW - margin, left + width / 2 - cardW / 2));
      return {
        left: `${centeredLeft}px`,
        bottom: `${viewport.h - top + 14}px`,
        width: `${cardW}px`,
      };
    }

    if (spaceRight >= cardW + 24) {
      const clampedTop = Math.max(margin, Math.min(viewport.h - estH - margin, top + height / 2 - estH / 2));
      return {
        left: `${right + 16}px`,
        top: `${clampedTop}px`,
        width: `${cardW}px`,
      };
    }

    if (spaceLeft >= cardW + 24) {
      const clampedTop = Math.max(margin, Math.min(viewport.h - estH - margin, top + height / 2 - estH / 2));
      return {
        left: `${left - cardW - 16}px`,
        top: `${clampedTop}px`,
        width: `${cardW}px`,
      };
    }

    // Fallback: anchor opposite vertical half of target
    if (top + height / 2 < viewport.h / 2) {
      return {
        left: '50%',
        bottom: `${margin + 8}px`,
        transform: 'translateX(-50%)',
        width: `${cardW}px`,
      };
    }

    return {
      left: '50%',
      top: `${margin + 8}px`,
      transform: 'translateX(-50%)',
      width: `${cardW}px`,
    };
  };

  // MODE A: IMMERSIVE SPOTLIGHT TOUR
  if (activeCategory && activeStep) {
    const CatIcon = activeCategory.icon;
    const totalSteps = activeCategory.steps.length;
    const isLastStep = stepIndex === totalSteps - 1;

    return (
      <div className="fixed inset-0 z-[500] pointer-events-none select-none">
        {/* Fullscreen SVG Dimmed Backdrop with Cutout Mask */}
        <svg className="fixed inset-0 w-full h-full pointer-events-auto">
          <defs>
            <mask id="guide-spotlight-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {spotlightRect && (
                <rect
                  x={spotlightRect.left}
                  y={spotlightRect.top}
                  width={spotlightRect.width}
                  height={spotlightRect.height}
                  rx={12}
                  ry={12}
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(2, 6, 23, 0.78)"
            mask="url(#guide-spotlight-mask)"
          />
        </svg>

        {/* Glowing Ring around Highlighted UI Element */}
        {spotlightRect && (
          <div
            className="fixed z-[501] rounded-xl ring-2 ring-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.45)] pointer-events-none transition-all duration-200"
            style={{
              left: `${spotlightRect.left}px`,
              top: `${spotlightRect.top}px`,
              width: `${spotlightRect.width}px`,
              height: `${spotlightRect.height}px`,
            }}
          />
        )}

        {/* Explanation Tooltip Card placed in the dimmed area */}
        <motion.div
          key={`${activeCategory.id}-${stepIndex}`}
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          style={{ ...getTooltipPosition(), maxHeight: 'calc(100vh - 24px)' }}
          className="fixed z-[505] pointer-events-auto bg-slate-900/98 text-white border border-slate-700/90 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-md overflow-y-auto"
        >
          {/* Card Top Bar */}
          <div className="px-4 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                <CatIcon size={13} />
              </span>
              <span className="text-xs font-black text-amber-300 truncate">
                {activeCategory.number}. {activeCategory.title[lang]}
              </span>
              <span className="text-[11px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded shrink-0">
                {stepIndex + 1} / {totalSteps}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleBackToMenu}
                className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-1 transition-colors cursor-pointer"
                title={lang === 'zh' ? '返回 10 大指南目錄' : lang === 'ja' ? 'メニューへ戻る' : 'Back to Menu'}
              >
                <ArrowLeft size={12} />
                <span>{lang === 'zh' ? '目錄' : lang === 'ja' ? '一覧' : 'Menu'}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseAll}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title={lang === 'zh' ? '關閉指南' : lang === 'ja' ? '閉じる' : 'Close'}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Card Content */}
          <div className="p-4 space-y-3 select-text">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-base font-black text-white leading-snug">
                {activeStep.title[lang]}
              </h4>
              {activeStep.badge && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/35">
                  {activeStep.badge[lang]}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {activeStep.description[lang]}
            </p>

            {/* Animated Auto Strikeout & Auto Walk Demo */}
            {activeStep.prepareKey === 'game-auto-k-bb' && (
              <AutoKBBWalkthroughDemo lang={lang} />
            )}

            {/* Optional Creator Social Links */}
            {activeStep.links && activeStep.links.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-2">
                {activeStep.links.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all shadow-sm ${
                      lnk.icon === 'ig'
                        ? 'bg-gradient-to-r from-pink-600/85 to-purple-600/85 hover:from-pink-500 hover:to-purple-500 border-pink-400/50 text-white'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-white'
                    }`}
                  >
                    {lnk.icon === 'ig' ? <Instagram size={15} /> : <Github size={15} />}
                    <span>{lnk.label}</span>
                    <ExternalLink size={12} className="opacity-75" />
                  </a>
                ))}
              </div>
            )}

            {/* Step Progress Dots */}
            {totalSteps > 1 && (
              <div className="flex items-center gap-1 pt-1 flex-wrap">
                {activeCategory.steps.map((st, idx) => (
                  <button
                    key={st.prepareKey}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === stepIndex
                        ? 'w-5 bg-amber-400'
                        : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                    title={st.title[lang]}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Card Footer Navigation */}
          <div className="px-4 py-2.5 bg-slate-950/75 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStepIndex(s => Math.max(0, s - 1))}
              disabled={stepIndex === 0}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
              <span>{lang === 'zh' ? '上一步' : lang === 'ja' ? '前へ' : 'Prev'}</span>
            </button>

            <div className="flex items-center gap-2">
              {!isLastStep ? (
                <button
                  type="button"
                  onClick={() => setStepIndex(s => Math.min(totalSteps - 1, s + 1))}
                  className="px-4 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-colors cursor-pointer"
                >
                  <span>{lang === 'zh' ? '下一步' : lang === 'ja' ? '次へ' : 'Next'}</span>
                  <ChevronRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBackToMenu}
                  className="px-4 py-1.5 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span>{lang === 'zh' ? '完成' : lang === 'ja' ? '完了' : 'Done'}</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // MODE B: ONE-PAGE 5x2 GUIDE MENU (or INLINE INFO PAGE)
  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[490] flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm"
        onClick={handleCloseAll}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.18 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex justify-between items-center px-5 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
            <div className="flex items-center gap-2.5">
              {showInfoPage ? (
                <button
                  type="button"
                  onClick={() => setShowInfoPage(false)}
                  className="w-9 h-9 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title={lang === 'en' ? 'Back to Guide' : lang === 'ja' ? 'ガイド一覧へ戻る' : '返回指南目錄'}
                >
                  <ArrowLeft size={19} />
                </button>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <BookOpen size={19} />
                </div>
              )}
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                  {showInfoPage
                    ? (lang === 'en' ? '10. Creator Info' : lang === 'ja' ? '10. 制作・情報' : '10. 資訊')
                    : (lang === 'en' ? 'Interactive User Guide' : lang === 'ja' ? 'インタラクティブ操作ガイド' : '使用指南與互動導覽')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {showInfoPage
                    ? (lang === 'en' ? 'Creator credits & external links' : lang === 'ja' ? '制作クレジット・リンク' : '製作資訊與相關連結')
                    : lang === 'en'
                    ? 'Select any topic below to start a step-by-step spotlight walkthrough'
                    : lang === 'ja'
                    ? '下の10項目から選ぶと、該当箇所をハイライトして手順を案内します'
                    : '直接點選下方任一項目，系統將自動切換畫面並以聚光燈逐步引導教學'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseAll}
              className="p-2 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-full transition-colors cursor-pointer"
              title={lang === 'en' ? 'Close' : lang === 'ja' ? '閉じる' : '關閉'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {showInfoPage ? (
            /* INLINE INFO PAGE */
            <div className="p-6 sm:p-10 overflow-y-auto flex-1 bg-slate-50/40 flex items-center justify-center">
              <div className="w-full max-w-md bg-white border-2 border-slate-200 rounded-3xl shadow-sm p-6 sm:p-8 text-center space-y-6">
                <div className="w-20 h-20 mx-auto rounded-full overflow-hidden border-2 border-slate-200 shadow-md bg-white">
                  <img
                    src="/assets/aistudio/FB_IMG_1733142158662_0115ce6e.jpg"
                    alt="Yorunann"
                    className="w-full h-full object-cover object-top"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-base sm:text-lg font-black text-slate-900">
                    {lang === 'en'
                      ? 'Created & Designed by Yorunann'
                      : lang === 'ja'
                      ? '制作・デザイン：Yorunann'
                      : '製作、設計與發想：Yorunann'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-4 pt-1">
                  <a
                    href="https://www.instagram.com/yorunann/"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Instagram @yorunann"
                    aria-label="Instagram @yorunann"
                    className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95"
                  >
                    <Instagram size={26} />
                  </a>
                  <a
                    href="https://github.com/yorunann"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="GitHub @yorunann"
                    aria-label="GitHub @yorunann"
                    className="w-14 h-14 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-md transition-transform hover:scale-105 active:scale-95"
                  >
                    <Github size={26} />
                  </a>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex flex-col items-center gap-2">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-sm font-semibold text-slate-500">
                      {lang === 'en'
                        ? 'Special Thanks: TCBA台灣瓶蓋棒球協會'
                        : lang === 'ja'
                        ? 'スペシャルサンクス：TCBA台灣瓶蓋棒球協會'
                        : '特別感謝：TCBA台灣瓶蓋棒球協會'}
                    </span>
                    <a
                      href="https://www.instagram.com/tcba_official2025?dmpr=ajd2NTJpZm9oZjBp"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Instagram @tcba_official2025"
                      aria-label="Instagram @tcba_official2025"
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0"
                    >
                      <Instagram size={16} />
                    </a>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <span className="text-sm font-semibold text-slate-500">
                      {lang === 'en'
                        ? 'Technical Support: Good9tTo9t'
                        : lang === 'ja'
                        ? '技術サポート：Good9tTo9t'
                        : '技術支援：Good9tTo9t'}
                    </span>
                    <a
                      href="https://github.com/Good9tTo9t"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="GitHub @Good9tTo9t"
                      aria-label="GitHub @Good9tTo9t"
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0"
                    >
                      <Github size={16} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* 5x2 One-Page Grid */
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50/40">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-3.5">
                {GUIDE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  if (cat.id === 'info') {
                    return (
                      <div
                        key={cat.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setShowInfoPage(true)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setShowInfoPage(true);
                          }
                        }}
                        className="group relative flex flex-col justify-between text-left p-3.5 sm:p-4 rounded-2xl bg-white border-2 border-slate-300 hover:border-slate-500 transition-all duration-150 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer min-h-[132px] sm:min-h-[146px]"
                      >
                        <div className="flex items-start justify-between w-full gap-2">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-500/20 to-zinc-500/20 text-slate-700 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                            <Icon size={20} />
                          </div>
                          <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
                            {cat.number}
                          </span>
                        </div>

                        <div className="mt-2.5 space-y-1">
                          <div className="font-black text-sm sm:text-[15px] text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
                            {cat.title[lang]}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-600 leading-snug">
                            {cat.subtitle[lang]}
                          </p>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-2">
                          <a
                            href="https://www.instagram.com/yorunann/"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="Instagram @yorunann"
                            aria-label="Instagram @yorunann"
                            className="flex-1 h-8 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white flex items-center justify-center shadow-sm transition-transform hover:scale-[1.03] active:scale-95"
                          >
                            <Instagram size={16} />
                          </a>
                          <a
                            href="https://github.com/yorunann"
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="GitHub @yorunann"
                            aria-label="GitHub @yorunann"
                            className="flex-1 h-8 rounded-xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-sm transition-transform hover:scale-[1.03] active:scale-95"
                          >
                            <Github size={16} />
                          </a>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setShowInfoPage(false);
                        setActiveCategoryId(cat.id);
                        setStepIndex(0);
                      }}
                      className={`group relative flex flex-col justify-between text-left p-3.5 sm:p-4 rounded-2xl bg-white border-2 transition-all duration-150 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 cursor-pointer min-h-[132px] sm:min-h-[146px] ${cat.accent.split(' ').filter(c => c.startsWith('border-') || c.startsWith('hover:')).join(' ')}`}
                    >
                      <div className="flex items-start justify-between w-full gap-2">
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${cat.accent.split(' ').filter(c => !c.startsWith('border-') && !c.startsWith('hover:')).join(' ')}`}>
                          <Icon size={20} />
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">
                          {cat.number}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1">
                        <div className="font-black text-sm sm:text-[15px] text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
                          {cat.title[lang]}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                          {cat.subtitle[lang]}
                        </p>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-400 group-hover:text-blue-600 transition-colors">
                        <span>
                          {lang === 'en'
                            ? `${cat.steps.length} steps`
                            : lang === 'ja'
                            ? `${cat.steps.length} ステップ`
                            : `${cat.steps.length} 個步驟`}
                        </span>
                        <ChevronRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span>
              {showInfoPage
                ? (lang === 'en' ? 'Click Back or press Esc to return to the guide menu.' : lang === 'ja' ? '「戻る」または Esc でガイド一覧に戻ります。' : '點擊返回圖示或按 Esc 可回到指南目錄。')
                : lang === 'en'
                ? 'Tip: Use ← / → arrow keys during spotlight tour, Esc to return.'
                : lang === 'ja'
                ? 'ヒント：案内中は ← / → キーでステップ移動、Esc で一覧に戻ります。'
                : '小提示：導覽中可使用鍵盤 ← / → 切換步驟，按 Esc 返回目錄。'}
            </span>
            <div className="flex items-center gap-2">
              {showInfoPage && (
                <button
                  type="button"
                  onClick={() => setShowInfoPage(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Back' : lang === 'ja' ? '戻る' : '返回目錄'}
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseAll}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold transition-colors cursor-pointer"
              >
                {lang === 'en' ? 'Close' : lang === 'ja' ? '閉じる' : '關閉'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
