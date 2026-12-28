
import type { ScoresheetSnapshot } from './utils/scoresheetSync.ts';

export interface Player {
  id: string;
  name: string;
  number: string;
  stat: string; // e.g., "1-1" for batter, "P:60" for pitcher
  position?: string;
  atBats?: string[];
  avg?: string;
  ab?: number;
  hr?: number;
  ops?: string;
  inningsPitched?: string;
  battersFaced?: number;
  strikeouts?: number;
  pitchCount?: number;
  runs?: number;
  rbi?: number;
  hits?: number;
  walks?: number;
  earnedRuns?: number;
  hitsAllowed?: number;
  runsAllowed?: number;
  games?: number;
  gamesStarted?: number;
  wins?: number;
  losses?: number;
  era?: string;
  whip?: string;
  isStarter?: boolean;
  previousPlayers?: Player[];
}

export interface SavedGameRecord {
  id: string;
  title: string;
  date: string;
  awayTeamName: string;
  homeTeamName: string;
  awayScore: number;
  homeScore: number;
  totalInnings: number;
  gameState: GameState;
  createdAt: number;
  notes?: string;
}

export interface Team {
  name: string; // Abbreviation e.g. "LSP"
  fullName: string;
  score: number;
  hits: number;
  errors: number;
  inningScores: (number | null)[]; // null means not played yet
  color: string;
  baseColor?: string;
  logoUrl?: string;
  logoNoBorder?: boolean;
  lineup: Player[];
  bench: Player[];
  currentBatterIndex: number;
  pitcher: Player;
  pitcherHistory?: Player[];
}

export interface PitchInfo {
  type: string;
  speed: string;
  unit: string;
  spinRate: string;
}

export interface GameMeta {
  leagueName: string;
  date: string;
  gameId: string;
  broadcaster: string;
  gameInfos?: string[];
  broadcastMarginX?: number;
  broadcastMarginY?: number;
  broadcastScale?: number;
  broadcastWidth?: number;
  broadcastRightColumnWidth?: number;
  broadcastPlayerRowHeight?: number;
  broadcastTeamRowHeight?: number;
  broadcastScoreWidth?: number;
  broadcastInningWidth?: number;
  broadcastShowTimer?: boolean;
  broadcastShowPitchCount?: boolean;
  broadcastTeamNameSize?: number;
  broadcastPlayerNameSize?: number;
  broadcastScoreSize?: number;
  broadcastTimerSize?: number;
  broadcastInningSize?: number;
  broadcastLogoSize?: number;
  broadcastCountGap?: number;
  broadcastPlayerNumberStyle?: 'normal' | 'gray' | 'hidden';
  broadcastVisible?: boolean;
  broadcastAnimKey?: number;
  broadcastShowBatterAbCard?: boolean;
  broadcastShowBatterStatsCard?: boolean;
  broadcastShowPitcherStatsCard?: boolean;
  broadcastBatterAbX?: number;
  broadcastBatterAbY?: number;
  broadcastBatterAbScale?: number;
  broadcastBatterStatsX?: number;
  broadcastBatterStatsY?: number;
  broadcastBatterStatsScale?: number;
  broadcastPitcherStatsX?: number;
  broadcastPitcherStatsY?: number;
  broadcastPitcherStatsScale?: number;
  swapSides?: boolean;
  lineupPlayerNameSize?: number;
  lineupTeamNameSize?: number;
  lineupLogoSize?: number;
  settingsVersion?: number;
  originalBaseballMode?: boolean;
}

export type HrAnimationStyle = 'classic' | 'stadium-flash' | 'launch-arc';

export interface AnimationData {
  type: 'homerun' | '2-run-homer' | '3-run-homer' | 'grand-slam';
  playerName: string;
  teamName: string;
  teamColor: string;
  bases?: [boolean, boolean, boolean];
  bubbleKey?: number;
  isLocked?: boolean;
  isExiting?: boolean;
}

export interface SubstitutionDetail {
  subType: 'pinch_hit' | 'pitcher_change' | 'lineup_sub' | 'position_change';
  team: 'away' | 'home';
  teamName: string;
  playerId?: string;
  outgoingName: string;
  outgoingNumber: string;
  incomingName: string;
  incomingNumber: string;
  orderIndex?: number;
  position?: string;
  previousPosition?: string;
}

export type RunnerDestination = 1 | 2 | 3 | 4 | 'out';

export interface RunnerOutcomeInput {
  fromBase: 1 | 2 | 3;
  playerId?: string;
  toBase: RunnerDestination;
}

export interface RunnerMovement {
  playerId?: string;
  playerName: string;
  playerNumber?: string;
  fromBase: 0 | 1 | 2 | 3; // 0 = batter, 1 = 1B, 2 = 2B, 3 = 3B
  toBase: RunnerDestination;
}

export interface RunnerBaseMeta {
  pitcherId?: string;
  reachedOnError?: boolean;
  pbAdvances?: number;
}

export interface PlateAppearanceRecord {
  id: string;
  recordType?: 'pa' | 'sub';
  subDetail?: SubstitutionDetail;
  inning: number;
  isTop: boolean;
  paNumber: number; // Overall PA sequence number
  paInningNumber?: number; // PA sequence number within current half-inning
  battingTeam: 'away' | 'home';
  battingTeamName: string;
  pitchingTeam: 'away' | 'home';
  pitchingTeamName: string;
  batterId: string;
  batterName: string;
  batterNumber: string;
  batterOrder: number; // 1-indexed batting order (1-9)
  pitcherId?: string;
  pitcherName: string;
  pitcherNumber: string;
  outs: number; // 0, 1, 2
  bases: [boolean, boolean, boolean]; // [1B, 2B, 3B]
  balls: number;
  strikes: number;
  pitchesCount?: number;
  eventsDuringPa?: string[]; // e.g. ['暴投 (WP)', '捕逸 (PB)', '投手犯規 (BK)']
  runnerMovements?: RunnerMovement[];
  result: string; // e.g. '一安', '三振', '四壞', '全壘打(2)', '滾地', '犧飛', '犧打'
  rbi: number;
  runs: number;
  awayScore: number;
  homeScore: number;
  timestamp: number;
}

export interface GameState {
  awayTeam: Team;
  homeTeam: Team;
  
  // Inning
  inning: number;
  isTop: boolean; // true = top, false = bottom

  // Count
  balls: number;
  strikes: number;
  outs: number;

  // Runners (true = occupied)
  bases: [boolean, boolean, boolean]; // 1st, 2nd, 3rd
  baseRunners?: [string | null, string | null, string | null]; // IDs of players occupying 1st, 2nd, 3rd base
  baseRunnerMeta?: [RunnerBaseMeta | null, RunnerBaseMeta | null, RunnerBaseMeta | null];
  inningVirtualOuts?: number;
  pitcherVirtualOuts?: number;

  // Active Players
  pitcher: Player;

  // Pitch Data
  currentPitch: PitchInfo;

  // Timer
  timer: number;
  isTimerRunning: boolean;
  
  // Display Settings
  displayMode: 'default' | 'lineup' | 'rhe' | 'broadcast';
  animation: AnimationData | null;
  showPlayerStat: boolean;
  showBatterInfo: boolean;
  showPitcherInfo: boolean;
  showPitchInfo: boolean;
  showCount: boolean;
  showTimer: boolean;
  
  meta: GameMeta;
  strikeoutAnimationTrigger?: number;
  isAdjustmentMode?: boolean;
  initialTimer: number;

  // Play-by-Play & In-PA Tracking
  playByPlay?: PlateAppearanceRecord[];
  currentPaEvents?: string[];
}

export type ActionType = 
  | { type: 'INCREMENT_BALL' }
  | { type: 'DECREMENT_BALL' }
  | { type: 'INCREMENT_STRIKE' }
  | { type: 'DECREMENT_STRIKE' }
  | { type: 'FOUL_BALL' }
  | { type: 'TRIGGER_K' }
  | { type: 'INCREMENT_OUT' }
  | { type: 'DECREMENT_OUT' }
  | { type: 'RESET_COUNT' }
  | { type: 'TOGGLE_BASE'; baseIndex: 0 | 1 | 2 }
  | { type: 'ADD_SCORE'; team: 'home' | 'away'; amount: number }
  | { type: 'ADD_HIT'; team: 'home' | 'away'; amount?: number }
  | { type: 'RESET_SCORE' }
  | { type: 'RESET_GAME' }
  | { type: 'RESET_TEAM'; team: 'home' | 'away' }
  | { type: 'RESET_TEAM_SETTINGS' }
  | { type: 'SWAP_TEAMS' }
  | { type: 'WALK'; walkType?: '四球' | '四壞' | '觸身' | '不死三振' | '敬遠' | 'K+WP' | 'K+PB' | '失誤'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'SAC_FLY'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'SAC_BUNT'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'BATTER_OUT'; outType?: string; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'DOUBLE_PLAY'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'FIELDERS_CHOICE'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'SINGLE'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'DOUBLE'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'TRIPLE'; runnerOutcomes?: RunnerOutcomeInput[]; rbiOverride?: number }
  | { type: 'HOME_RUN' }
  | { type: 'WILD_PITCH'; subType?: 'WP' | 'PB' | 'BK'; runnerOutcomes?: RunnerOutcomeInput[] }
  | { type: 'SET_ANIMATION'; animation: AnimationData | null }
  | { type: 'NEXT_INNING' }
  | { type: 'PREVIOUS_HALF_INNING' }
  | { type: 'NEXT_FULL_INNING' }
  | { type: 'PREVIOUS_FULL_INNING' }
  | { type: 'SET_INNING'; value: number }
  | { type: 'UPDATE_PLAYER'; team: 'home' | 'away'; role: 'pitcher' | 'batter'; field: keyof Player; value: string }
  | { type: 'INCREMENT_PLAYER_STAT'; role: 'pitcher' | 'batter' }
  | { type: 'DECREMENT_PLAYER_STAT'; role: 'pitcher' | 'batter' }
  | { type: 'SET_PITCH_COUNT'; team?: 'home' | 'away'; value: number }
  | { type: 'SUBSTITUTE_PITCHER'; team: 'home' | 'away'; benchIndex: number; lineupIndex?: number }
  | { type: 'UPDATE_TEAM'; team: 'home' | 'away'; field?: keyof Team; value?: any; data?: Partial<Team> }
  | { type: 'APPLY_TEAM_CONFIG'; team: 'home' | 'away'; config: Partial<Team> }
  | { type: 'UPDATE_PITCH'; field: keyof PitchInfo; value: string }
  | { type: 'SET_TIMER'; value: number }
  | { type: 'TOGGLE_TIMER' }
  | { type: 'DECREMENT_TIMER' }
  | { type: 'RESET_TIMER' }
  | { type: 'NEXT_BATTER' }
  | { type: 'PREVIOUS_BATTER' }
  | { type: 'SET_BATTER'; team: 'home' | 'away'; index: number }
  | { type: 'ADD_PLAYER_TO_LINEUP'; team: 'home' | 'away' }
  | { type: 'UPDATE_LINEUP_PLAYER'; team: 'home' | 'away'; index: number; field: keyof Player; value: string }
  | { type: 'REMOVE_PLAYER_FROM_LINEUP'; team: 'home' | 'away'; index: number }
  | { type: 'ADD_PLAYER_TO_BENCH'; team: 'home' | 'away'; player?: Partial<Player> }
  | { type: 'UPDATE_BENCH_PLAYER'; team: 'home' | 'away'; index: number; field: keyof Player; value: string }
  | { type: 'REMOVE_PLAYER_FROM_BENCH'; team: 'home' | 'away'; index: number }
  | { type: 'SWAP_LINEUP_BENCH'; team: 'home' | 'away'; lineupIndex: number; benchIndex: number }
  | { type: 'SWAP_PLAYERS'; team: 'home' | 'away'; list1: 'lineup' | 'bench'; index1: number; list2: 'lineup' | 'bench'; index2: number }
  | { type: 'SWAP_POSITIONS'; team: 'home' | 'away'; list1: 'lineup' | 'bench'; index1: number; list2: 'lineup' | 'bench'; index2: number }
  | { type: 'MOVE_TO_BENCH'; team: 'home' | 'away'; index: number }
  | { type: 'MOVE_TO_LINEUP'; team: 'home' | 'away'; index: number }
  | { type: 'REORDER_LINEUP'; team: 'home' | 'away'; startIndex: number; endIndex: number }
  | { type: 'REORDER_BENCH'; team: 'home' | 'away'; startIndex: number; endIndex: number }
  | { type: 'SET_INNING_SCORE'; team: 'home' | 'away'; inningIndex: number; score: number | null }
  | { type: 'THREE_UP_THREE_DOWN' }
  | { type: 'RECORD_AT_BAT'; team?: 'home' | 'away'; playerIndex?: number; result: string; rbi?: number; runs?: number }
  | { type: 'ADJUST_PLAYER_SCORE'; team: 'home' | 'away'; index: number; field: 'rbi' | 'runs'; amount: number }
  | { type: 'CLEAR_ALL_AT_BATS' }
  | { type: 'UPDATE_META'; field: keyof GameMeta; value: any }
  | { type: 'TOGGLE_VISIBILITY'; field: 'showBatterInfo' | 'showPitcherInfo' | 'showPitchInfo' | 'showTimer' | 'isAdjustmentMode' }
  | { type: 'SET_VISIBILITY'; field: 'showBatterInfo' | 'showPitcherInfo' | 'showPitchInfo' | 'showTimer'; value: boolean }
  | { type: 'SET_DISPLAY_MODE'; mode: 'default' | 'lineup' | 'rhe' | 'broadcast' }
  | { type: 'TOGGLE_DISPLAY_MODE' }
  | { type: 'TOGGLE_LINEUP_MODE' }
  | { type: 'TOGGLE_RHE_MODE' }
  | { type: 'TOGGLE_BROADCAST_MODE' }
  | { type: 'TOGGLE_ADJUSTMENT_MODE' }
  | { type: 'FULL_RESET' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'REPLACE_STATE'; state: GameState }
  | { type: 'APPLY_SCORESHEET_SNAPSHOT'; snapshot: ScoresheetSnapshot }
  | { type: 'TRIGGER_HR_BUBBLE' }
  | { type: 'LOCK_HR_ANIMATION' }
  | { type: 'EXIT_HR_ANIMATION' }
  | { type: 'ADD_PLAY_BY_PLAY_RECORD'; record: PlateAppearanceRecord }
  | { type: 'DELETE_PLAY_BY_PLAY_RECORD'; id: string }
  | { type: 'CLEAR_PLAY_BY_PLAY' };