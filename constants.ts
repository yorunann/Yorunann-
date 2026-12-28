import { GameState, Player, Team } from './types';

let uniqueIdCounter = 0;

export const createUniqueId = (prefix: string = 'p'): string => {
  uniqueIdCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uniqueIdCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
};

const generateId = () => createUniqueId('p');

export const deduplicateTeamPlayers = (team: Team, externalSeen?: Set<string>): Team => {
  const seen = externalSeen || new Set<string>();
  const claimUniqueId = (candidate: string | undefined, prefix: string): string => {
    const trimmed = typeof candidate === 'string' ? candidate.trim() : '';
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      return trimmed;
    }
    let nextId = createUniqueId(prefix);
    while (seen.has(nextId)) {
      nextId = createUniqueId(prefix);
    }
    seen.add(nextId);
    return nextId;
  };

  const lineup = (Array.isArray(team.lineup) ? team.lineup : []).map((player) => {
    const id = claimUniqueId(player.id, 'p');
    const previousPlayers = Array.isArray(player.previousPlayers)
      ? player.previousPlayers.map((prevPlayer) => ({
          ...prevPlayer,
          id: claimUniqueId(prevPlayer.id, 'prev'),
        }))
      : player.previousPlayers;
    return {
      ...player,
      id,
      ...(previousPlayers !== undefined ? { previousPlayers } : {}),
    };
  });

  const bench = (Array.isArray(team.bench) ? team.bench : []).map((player) => ({
    ...player,
    id: claimUniqueId(player.id, 'b'),
  }));

  const pitcherHistory = Array.isArray(team.pitcherHistory)
    ? team.pitcherHistory.map((hp) => ({
        ...hp,
        id: claimUniqueId(hp.id, 'ph'),
      }))
    : team.pitcherHistory;

  const pitcher = team.pitcher
    ? {
        ...team.pitcher,
        id: team.pitcher.id && team.pitcher.id.trim() ? team.pitcher.id : createUniqueId('pitcher'),
      }
    : team.pitcher;

  return {
    ...team,
    lineup,
    bench,
    pitcher,
    ...(pitcherHistory !== undefined ? { pitcherHistory } : {}),
  };
};

export const deduplicateGameStatePlayers = (state: GameState): GameState => {
  const seenPlayerIds = new Set<string>();
  const awayTeam = deduplicateTeamPlayers(state.awayTeam, seenPlayerIds);
  const homeTeam = deduplicateTeamPlayers(state.homeTeam, seenPlayerIds);

  const seenPaIds = new Set<string>();
  const playByPlay = Array.isArray(state.playByPlay)
    ? state.playByPlay.map((pa) => {
        const rawId = typeof pa.id === 'string' ? pa.id.trim() : '';
        let id = rawId && !seenPaIds.has(rawId) ? rawId : createUniqueId('pa');
        while (seenPaIds.has(id)) {
          id = createUniqueId('pa');
        }
        seenPaIds.add(id);
        return id === pa.id ? pa : { ...pa, id };
      })
    : state.playByPlay;

  return {
    ...state,
    awayTeam,
    homeTeam,
    playByPlay,
  };
};

export const cloneTeamWithFreshIds = (template: Team): Team => {
  const seen = new Set<string>();
  const freshId = (prefix: string) => {
    let nextId = createUniqueId(prefix);
    while (seen.has(nextId)) {
      nextId = createUniqueId(prefix);
    }
    seen.add(nextId);
    return nextId;
  };
  return {
    ...template,
    inningScores: [...template.inningScores],
    lineup: template.lineup.map((p) => ({ ...p, id: freshId('p') })),
    bench: template.bench.map((p) => ({ ...p, id: freshId('b') })),
    pitcher: { ...template.pitcher, id: freshId('pitcher') },
  };
};

const defaultLineup = (prefix: string): Player[] => [
  { id: generateId(), name: `${prefix} #1`, number: '01', stat: '.300', position: 'SS' },
  { id: generateId(), name: `${prefix} #2`, number: '02', stat: '.280', position: '2B' },
  { id: generateId(), name: `${prefix} #3`, number: '03', stat: '.310', position: 'CF' },
  { id: generateId(), name: `${prefix} #4`, number: '04', stat: '.290', position: '1B' },
  { id: generateId(), name: `${prefix} #5`, number: '05', stat: '.250', position: 'RF' },
  { id: generateId(), name: `${prefix} #6`, number: '06', stat: '.240', position: '3B' },
  { id: generateId(), name: `${prefix} #7`, number: '07', stat: '.220', position: 'LF' },
  { id: generateId(), name: `${prefix} #8`, number: '08', stat: '.210', position: 'C' },
  { id: generateId(), name: `${prefix} #9`, number: '09', stat: '.200', position: 'DH' },
];

const defaultBench = (prefix: string): Player[] => [
  { id: generateId(), name: `${prefix} Bench 1`, number: '10', stat: '.200', position: 'OF' },
  { id: generateId(), name: `${prefix} Bench 2`, number: '11', stat: '.210', position: 'IF' },
  { id: generateId(), name: `${prefix} Bench 3`, number: '12', stat: '.190', position: 'C' },
];

export const INITIAL_STATE: GameState = {
  awayTeam: {
    name: 'AWAY',
    fullName: 'AWAY TEAM',
    score: 0,
    hits: 0,
    errors: 0,
    inningScores: Array(9).fill(null),
    color: '#1e40af', // Blue
    baseColor: '#facc15', // Yellow
    lineup: defaultLineup('AWAY'),
    bench: defaultBench('AWAY'),
    currentBatterIndex: 0,
    pitcher: {
      id: generateId(),
      name: 'Away P',
      number: '99',
      stat: 'P: 0',
    },
  },
  homeTeam: {
    name: 'HOME',
    fullName: 'HOME TEAM',
    score: 0,
    hits: 0,
    errors: 0,
    inningScores: Array(9).fill(null),
    color: '#b91c1c', // Red
    baseColor: '#facc15', // Yellow
    lineup: defaultLineup('HOME'),
    bench: defaultBench('HOME'),
    currentBatterIndex: 0,
    pitcher: {
      id: generateId(),
      name: 'Home P',
      number: '1',
      stat: 'P: 0',
    },
  },
  inning: 1,
  isTop: true,
  balls: 0,
  strikes: 0,
  outs: 0,
  bases: [false, false, false], // No runners
  baseRunners: [null, null, null],
  baseRunnerMeta: [null, null, null],
  inningVirtualOuts: 0,
  pitcherVirtualOuts: 0,
  pitcher: {
    id: 'p1',
    name: 'Zhu',
    number: '98',
    stat: 'P: 8',
  },
  currentPitch: {
    type: 'SWEEPER',
    speed: '140',
    unit: 'Km/h',
    spinRate: '1789 RPM',
  },
  timer: 20,
  initialTimer: 20,
  isTimerRunning: false,
  displayMode: 'default',
  animation: null,
  showPlayerStat: false,
  showBatterInfo: true,
  showPitcherInfo: true,
  showPitchInfo: true,
  showCount: false,
  showTimer: true,
  strikeoutAnimationTrigger: 0,
  meta: {
    leagueName: 'FPBL 25th',
    date: '8/3',
    gameId: 'G265',
    broadcaster: 'Astra & co.',
    gameInfos: ['FPBL 25th', 'G265', '8/3'],
    broadcastMarginX: 20,
    broadcastMarginY: 20,
    broadcastShowBatterAbCard: false,
    broadcastShowBatterStatsCard: false,
    broadcastShowPitcherStatsCard: false,
    originalBaseballMode: false,
  },
  playByPlay: [],
  currentPaEvents: []
};

export const sanitizeGameState = (loadedState: any, fallbackState: GameState = INITIAL_STATE): GameState => {
  if (!loadedState || typeof loadedState !== 'object') {
    return fallbackState;
  }

  const sanitizeTeam = (teamData: any, defaultTeam: Team): Team => {
    if (!teamData || typeof teamData !== 'object') return defaultTeam;
    return {
      name: teamData.name || defaultTeam.name,
      fullName: teamData.fullName || defaultTeam.fullName,
      score: typeof teamData.score === 'number' && Number.isFinite(teamData.score) ? Math.max(0, Math.floor(teamData.score)) : defaultTeam.score,
      hits: typeof teamData.hits === 'number' && Number.isFinite(teamData.hits) ? Math.max(0, Math.floor(teamData.hits)) : defaultTeam.hits,
      errors: typeof teamData.errors === 'number' && Number.isFinite(teamData.errors) ? Math.max(0, Math.floor(teamData.errors)) : defaultTeam.errors,
      inningScores: Array.isArray(teamData.inningScores)
        ? teamData.inningScores.map((v: any) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : null))
        : defaultTeam.inningScores,
      color: teamData.color || defaultTeam.color,
      baseColor: teamData.baseColor || defaultTeam.baseColor,
      lineup: Array.isArray(teamData.lineup) && teamData.lineup.length > 0 ? teamData.lineup : defaultTeam.lineup,
      bench: Array.isArray(teamData.bench) ? teamData.bench : defaultTeam.bench,
      currentBatterIndex: typeof teamData.currentBatterIndex === 'number' ? teamData.currentBatterIndex : 0,
      pitcher: teamData.pitcher && typeof teamData.pitcher === 'object' ? {
        ...teamData.pitcher,
        id: teamData.pitcher.id || defaultTeam.pitcher.id,
        name: teamData.pitcher.name || defaultTeam.pitcher.name,
        number: teamData.pitcher.number ?? defaultTeam.pitcher.number,
        stat: teamData.pitcher.stat || defaultTeam.pitcher.stat,
      } : defaultTeam.pitcher,
      logoUrl: teamData.logoUrl || defaultTeam.logoUrl,
    };
  };

  const sanitized: GameState = {
    ...fallbackState,
    ...loadedState,
    awayTeam: sanitizeTeam(loadedState.awayTeam, fallbackState.awayTeam),
    homeTeam: sanitizeTeam(loadedState.homeTeam, fallbackState.homeTeam),
    inning: typeof loadedState.inning === 'number' ? loadedState.inning : fallbackState.inning,
    isTop: typeof loadedState.isTop === 'boolean' ? loadedState.isTop : fallbackState.isTop,
    balls: typeof loadedState.balls === 'number' ? loadedState.balls : fallbackState.balls,
    strikes: typeof loadedState.strikes === 'number' ? loadedState.strikes : fallbackState.strikes,
    outs: typeof loadedState.outs === 'number' ? loadedState.outs : fallbackState.outs,
    bases: Array.isArray(loadedState.bases) && loadedState.bases.length === 3 ? loadedState.bases : fallbackState.bases,
    baseRunners: Array.isArray(loadedState.baseRunners) && loadedState.baseRunners.length === 3 ? loadedState.baseRunners : fallbackState.baseRunners,
    baseRunnerMeta: Array.isArray(loadedState.baseRunnerMeta) && loadedState.baseRunnerMeta.length === 3 ? loadedState.baseRunnerMeta : (fallbackState.baseRunnerMeta || [null, null, null]),
    inningVirtualOuts: typeof loadedState.inningVirtualOuts === 'number' ? loadedState.inningVirtualOuts : (fallbackState.inningVirtualOuts ?? 0),
    pitcherVirtualOuts: typeof loadedState.pitcherVirtualOuts === 'number' ? loadedState.pitcherVirtualOuts : (fallbackState.pitcherVirtualOuts ?? 0),
    pitcher: loadedState.pitcher || fallbackState.pitcher,
    currentPitch: loadedState.currentPitch || fallbackState.currentPitch,
    timer: typeof loadedState.timer === 'number' ? loadedState.timer : fallbackState.timer,
    initialTimer: typeof loadedState.initialTimer === 'number' ? loadedState.initialTimer : fallbackState.initialTimer,
    isTimerRunning: typeof loadedState.isTimerRunning === 'boolean' ? loadedState.isTimerRunning : false,
    displayMode: loadedState.displayMode || fallbackState.displayMode,
    animation: null, // Always clear animation on fresh load/sync
    showPlayerStat: false,
    showBatterInfo: loadedState.showBatterInfo ?? fallbackState.showBatterInfo,
    showPitcherInfo: loadedState.showPitcherInfo ?? fallbackState.showPitcherInfo,
    showPitchInfo: loadedState.showPitchInfo ?? fallbackState.showPitchInfo,
    showCount: false,
    showTimer: loadedState.showTimer ?? fallbackState.showTimer,
    strikeoutAnimationTrigger: loadedState.strikeoutAnimationTrigger ?? fallbackState.strikeoutAnimationTrigger,
    meta: {
      ...fallbackState.meta,
      ...(loadedState.meta || {}),
      broadcastMarginX: typeof loadedState.meta?.broadcastMarginX === 'number' && !isNaN(loadedState.meta.broadcastMarginX)
        ? Math.max(0, Math.min(1920 - 150, loadedState.meta.broadcastMarginX))
        : (fallbackState.meta?.broadcastMarginX ?? 20),
      broadcastMarginY: typeof loadedState.meta?.broadcastMarginY === 'number' && !isNaN(loadedState.meta.broadcastMarginY)
        ? Math.max(0, Math.min(1080 - 100, loadedState.meta.broadcastMarginY))
        : (fallbackState.meta?.broadcastMarginY ?? 20),
      broadcastScale: typeof loadedState.meta?.broadcastScale === 'number' && !isNaN(loadedState.meta.broadcastScale) && loadedState.meta.broadcastScale >= 0.2
        ? Math.min(2.5, loadedState.meta.broadcastScale)
        : (fallbackState.meta?.broadcastScale ?? 1.0),
      broadcastVisible: loadedState.meta?.broadcastVisible !== false,
    },
    playByPlay: Array.isArray(loadedState.playByPlay) ? loadedState.playByPlay : (fallbackState.playByPlay || []),
    currentPaEvents: Array.isArray(loadedState.currentPaEvents) ? loadedState.currentPaEvents : (fallbackState.currentPaEvents || [])
  };

  return deduplicateGameStatePlayers(sanitized);
};