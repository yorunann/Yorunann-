import { GameState, ActionType, Player, Team, PlateAppearanceRecord, SubstitutionDetail, RunnerMovement, RunnerOutcomeInput, RunnerDestination, RunnerBaseMeta } from './types';
import { INITIAL_STATE, createUniqueId, deduplicateTeamPlayers, deduplicateGameStatePlayers, cloneTeamWithFreshIds } from './constants';
import { applyScoresheetSnapshot } from './utils/scoresheetSync';

const generateId = () => createUniqueId('id');

export const createPlateAppearanceRecord = (
  state: GameState,
  params: {
    result: string;
    rbi?: number;
    runs?: number;
    targetTeam?: 'away' | 'home';
    targetPlayerIndex?: number;
    runnerMovements?: RunnerMovement[];
  }
): PlateAppearanceRecord => {
  const battingTeamKey = params.targetTeam 
    ? (params.targetTeam === 'away' ? 'awayTeam' : 'homeTeam') 
    : (state.isTop ? 'awayTeam' : 'homeTeam');
  const pitchingTeamKey = battingTeamKey === 'awayTeam' ? 'homeTeam' : 'awayTeam';
  
  const battingTeam = state[battingTeamKey];
  const pitchingTeam = state[pitchingTeamKey];
  
  const batterIdx = params.targetPlayerIndex !== undefined 
    ? params.targetPlayerIndex 
    : battingTeam.currentBatterIndex;
  const batter = battingTeam.lineup[batterIdx] || { id: 'unknown', name: '打者', number: '--' };
  const pitcher = pitchingTeam.pitcher || state.pitcher || { id: 'unknown', name: '投手', number: '--' };
  
  const currentPbp = (state.playByPlay || []).filter(p => p.recordType !== 'sub');
  const paNumber = currentPbp.length + 1;
  const inningPbpCount = currentPbp.filter(p => p.inning === state.inning && p.isTop === state.isTop).length + 1;

  let rbi = params.rbi || 0;
  let runs = params.runs || 0;
  if (rbi === 0) {
    const m = params.result.match(/[\(（]\s*(\d+)\s*[\)）]/);
    if (m) rbi = parseInt(m[1], 10);
    else if (params.result.includes('全壘打') || params.result.includes('HR')) rbi = 1;
  }
  if (runs === 0 && (params.result.includes('全壘打') || params.result.includes('HR'))) {
    runs = 1;
  }

  return {
    id: `pa-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    recordType: 'pa',
    inning: state.inning,
    isTop: state.isTop,
    paNumber,
    paInningNumber: inningPbpCount,
    battingTeam: battingTeamKey === 'awayTeam' ? 'away' : 'home',
    battingTeamName: battingTeam.name || (state.isTop ? '客隊' : '主隊'),
    pitchingTeam: pitchingTeamKey === 'awayTeam' ? 'away' : 'home',
    pitchingTeamName: pitchingTeam.name || (!state.isTop ? '客隊' : '主隊'),
    batterId: batter.id,
    batterName: batter.name,
    batterNumber: batter.number,
    batterOrder: batterIdx + 1,
    pitcherId: pitcher.id,
    pitcherName: pitcher.name,
    pitcherNumber: pitcher.number,
    outs: state.outs,
    bases: [...state.bases] as [boolean, boolean, boolean],
    balls: state.balls,
    strikes: state.strikes,
    eventsDuringPa: state.currentPaEvents && state.currentPaEvents.length > 0 ? [...state.currentPaEvents] : undefined,
    runnerMovements: params.runnerMovements && params.runnerMovements.length > 0 ? params.runnerMovements : undefined,
    result: params.result,
    rbi,
    runs,
    awayScore: state.awayTeam.score,
    homeScore: state.homeTeam.score,
    timestamp: Date.now()
  };
};

export const formatPositionZh = (pos?: string): string => {
  const raw = (pos || '').trim();
  if (!raw) return '未指定';
  const upper = raw.toUpperCase();
  const map: Record<string, string> = {
    'P': '投手',
    '1': '投手',
    'C': '捕手',
    '2': '捕手',
    '1B': '一壘手',
    '3': '一壘手',
    '2B': '二壘手',
    '4': '二壘手',
    '3B': '三壘手',
    '5': '三壘手',
    'SS': '游擊手',
    '6': '游擊手',
    'LF': '左外野手',
    '7': '左外野手',
    'CF': '中外野手',
    '8': '中外野手',
    'RF': '右外野手',
    '9': '右外野手',
    'DH': '指定打擊',
    'PH': '代打',
    'PR': '代跑',
    'BN': '板凳',
  };
  return map[upper] || raw;
};

export const createSubstitutionRecord = (
  state: GameState,
  detail: SubstitutionDetail
): PlateAppearanceRecord => {
  const battingTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
  const pitchingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
  const battingTeam = state[battingTeamKey];
  const pitchingTeam = state[pitchingTeamKey];
  const batter = battingTeam.lineup[battingTeam.currentBatterIndex] || { id: 'unknown', name: '打者', number: '--' };
  const pitcher = pitchingTeam.pitcher || state.pitcher || { id: 'unknown', name: '投手', number: '--' };
  const currentPaCount = (state.playByPlay || []).filter(p => p.recordType !== 'sub').length;

  const subLabel = detail.subType === 'pitcher_change'
    ? '換投'
    : detail.subType === 'pinch_hit'
      ? '代打/替換'
      : detail.subType === 'position_change'
        ? '換守位'
        : '球員調度';

  const outLabel = detail.outgoingName ? `#${detail.outgoingNumber || '--'} ${detail.outgoingName}` : '板凳';
  const inLabel = `#${detail.incomingNumber || '--'} ${detail.incomingName || '球員'}`;

  let resultText = `${subLabel}: ${outLabel} → ${inLabel}`;
  if (detail.subType === 'position_change') {
    const prevPosLabel = formatPositionZh(detail.previousPosition);
    const nextPosLabel = formatPositionZh(detail.position);
    const pName = detail.incomingName || detail.outgoingName || '球員';
    resultText = `更換守位：${prevPosLabel}-${pName}=>${nextPosLabel}-${pName}`;
  } else if (detail.subType === 'pinch_hit' && (detail.previousPosition || detail.position)) {
    const prevPosPrefix = detail.previousPosition ? `${formatPositionZh(detail.previousPosition)}-` : '';
    const nextPosPrefix = detail.position ? `${formatPositionZh(detail.position)}-` : '';
    resultText = `更換選手：${prevPosPrefix}${detail.outgoingName || '板凳'}=>${nextPosPrefix}${detail.incomingName || '球員'}`;
  } else if (detail.subType === 'pitcher_change') {
    resultText = `更換投手：${detail.outgoingName || '---'}=>${detail.incomingName || '---'}`;
  }

  return {
    id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    recordType: 'sub',
    subDetail: detail,
    inning: state.inning,
    isTop: state.isTop,
    paNumber: currentPaCount,
    battingTeam: state.isTop ? 'away' : 'home',
    battingTeamName: battingTeam.name || (state.isTop ? '客隊' : '主隊'),
    pitchingTeam: !state.isTop ? 'away' : 'home',
    pitchingTeamName: pitchingTeam.name || (!state.isTop ? '客隊' : '主隊'),
    batterId: batter.id,
    batterName: batter.name,
    batterNumber: batter.number,
    batterOrder: battingTeam.currentBatterIndex + 1,
    pitcherId: pitcher.id,
    pitcherName: pitcher.name,
    pitcherNumber: pitcher.number,
    outs: state.outs,
    bases: [...state.bases] as [boolean, boolean, boolean],
    balls: state.balls,
    strikes: state.strikes,
    result: resultText,
    rbi: 0,
    runs: 0,
    awayScore: state.awayTeam.score,
    homeScore: state.homeTeam.score,
    timestamp: Date.now()
  };
};

const hasGameActivity = (state: GameState): boolean => {
  return Boolean(
    (state.playByPlay && state.playByPlay.length > 0) ||
    state.inning > 1 ||
    !state.isTop ||
    state.outs > 0 ||
    state.balls > 0 ||
    state.strikes > 0 ||
    state.awayTeam.score > 0 ||
    state.homeTeam.score > 0
  );
};

const getOriginalDefensivePosition = (player: Player): string | undefined => {
  const prevs = player.previousPlayers;
  if (!prevs || prevs.length === 0) return undefined;
  for (let i = prevs.length - 1; i >= 0; i--) {
    const pos = (prevs[i]?.position || '').trim();
    const upper = pos.toUpperCase();
    if (pos && upper !== 'PH' && upper !== 'PR' && upper !== 'BN') {
      return pos;
    }
  }
  return undefined;
};

const restorePinchHittersToOriginalPositions = (team: Team): Team => {
  let changed = false;
  const nextLineup = team.lineup.map(player => {
    const curPos = (player.position || '').trim().toUpperCase();
    if (curPos !== 'PH' && curPos !== 'PR') return player;
    const origPos = getOriginalDefensivePosition(player);
    if (!origPos) return player;
    changed = true;
    return { ...player, position: origPos };
  });
  return changed ? { ...team, lineup: nextLineup } : team;
};

const getPositionChangeKey = (detail: SubstitutionDetail): string => {
  const identity = detail.playerId || `${detail.orderIndex || ''}:${detail.incomingName || detail.outgoingName}`;
  return `${detail.team}:${identity}`;
};

const appendSubstitutionRecords = (
  existingPbp: PlateAppearanceRecord[] | undefined,
  newRecords: PlateAppearanceRecord[],
  inning: number,
  isTop: boolean
): PlateAppearanceRecord[] => {
  const base = existingPbp ? [...existingPbp] : [];
  if (newRecords.length === 0) return base;

  // Find the start of the current post-PA window within the same half-inning
  let windowStart = base.length;
  while (windowStart > 0) {
    const rec = base[windowStart - 1];
    if (rec.recordType !== 'sub' || rec.inning !== inning || rec.isTop !== isTop) {
      break;
    }
    windowStart--;
  }

  const head = base.slice(0, windowStart);
  const tail = base.slice(windowStart);

  for (const newRec of newRecords) {
    const sd = newRec.subDetail;
    if (!sd || sd.subType !== 'position_change') {
      tail.push(newRec);
      continue;
    }

    const key = getPositionChangeKey(sd);
    const existingIdx = tail.findIndex(
      rec => rec.recordType === 'sub' && rec.subDetail?.subType === 'position_change' && getPositionChangeKey(rec.subDetail) === key
    );

    if (existingIdx >= 0) {
      const existing = tail[existingIdx];
      const existingDetail = existing.subDetail!;
      const origPos = (existingDetail.previousPosition || '').trim();
      const latestPos = (sd.position || '').trim();

      if (origPos === latestPos) {
        // Net position change returned to starting position before next PA ended
        tail.splice(existingIdx, 1);
      } else {
        const pName = sd.incomingName || existingDetail.incomingName || existingDetail.outgoingName || '球員';
        tail[existingIdx] = {
          ...existing,
          subDetail: {
            ...existingDetail,
            playerId: sd.playerId || existingDetail.playerId,
            orderIndex: sd.orderIndex ?? existingDetail.orderIndex,
            incomingName: sd.incomingName || existingDetail.incomingName,
            incomingNumber: sd.incomingNumber || existingDetail.incomingNumber,
            previousPosition: origPos || undefined,
            position: latestPos || undefined
          },
          result: `更換守位：${formatPositionZh(origPos)}-${pName}=>${formatPositionZh(latestPos)}-${pName}`
        };
      }
    } else if ((sd.previousPosition || '').trim() !== (sd.position || '').trim()) {
      tail.push(newRec);
    }
  }

  return [...head, ...tail];
};

const incrementPitchStat = (stat?: string): string => {
  if (!stat) return '1';
  const match = stat.match(/P:\s*(\d+)/i);
  if (match) {
    const count = parseInt(match[1], 10);
    return `P: ${count + 1}`;
  }
  const count = parseInt(stat, 10);
  if (!isNaN(count)) return (count + 1).toString();
  return '1';
};

const decrementPitchStat = (stat?: string): string => {
  if (!stat) return '0';
  const match = stat.match(/P:\s*(\d+)/i);
  if (match) {
    const count = parseInt(match[1], 10);
    return `P: ${Math.max(0, count - 1)}`;
  }
  const count = parseInt(stat, 10);
  if (!isNaN(count)) return Math.max(0, count - 1).toString();
  return '0';
};

const clampNonNegativeInt = (val: unknown, fallback = 0): number => {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
};

const sanitizeInningScores = (scores: (number | null)[]): (number | null)[] =>
  scores.map(val => (val === null || val === undefined ? null : clampNonNegativeInt(val, 0)));

const sanitizeTeamRHE = (team: Team): Team => ({
  ...team,
  score: clampNonNegativeInt(team.score, 0),
  hits: clampNonNegativeInt(team.hits, 0),
  errors: clampNonNegativeInt(team.errors, 0),
  inningScores: Array.isArray(team.inningScores) ? sanitizeInningScores(team.inningScores) : Array(9).fill(null),
});

const updateInningScore = (team: Team, inning: number, amount: number): (number | null)[] => {
  const newScores = sanitizeInningScores([...team.inningScores]);
  const index = inning - 1;
  if (index >= 0) {
    // Ensure the array is long enough
    while (newScores.length <= index) {
      newScores.push(null);
    }
    if (amount >= 0) {
      const currentScore = newScores[index] || 0;
      newScores[index] = currentScore + amount;
    } else {
      // Deduct from the current inning down to 0 first, then spill backward into earlier innings
      let remaining = Math.abs(amount);
      for (let i = index; i >= 0 && remaining > 0; i--) {
        const cur = newScores[i] || 0;
        if (cur > 0) {
          const deducted = Math.min(cur, remaining);
          newScores[i] = cur - deducted;
          remaining -= deducted;
        } else if (i === index && newScores[i] === null) {
          newScores[i] = 0;
        }
      }
    }
  }
  return newScores;
};

export const getPitcherCount = (p?: Partial<Player>): number => {
  if (!p) return 0;
  if (typeof p.pitchCount === 'number' && !isNaN(p.pitchCount)) return p.pitchCount;
  const num = parseInt(String(p.stat || '').replace(/[^0-9]/g, ''), 10);
  return isNaN(num) ? 0 : num;
};

// Automatically credit RBIs and Runs to players
const recordTeamScoring = (
  team: Team,
  scoringPlayerIds: (string | null | undefined)[],
  batterId: string | undefined,
  rbiCount: number,
  batterScored: boolean = false
): { lineup: Player[]; bench: Player[] } => {
  const validScoringIds = scoringPlayerIds.filter((id): id is string => Boolean(id));

  const updateList = (players: Player[]) => players.map(p => {
    let updatedRuns = p.runs || 0;
    let updatedRbi = p.rbi || 0;
    let changed = false;

    if (validScoringIds.includes(p.id)) {
      const timesScored = validScoringIds.filter(id => id === p.id).length;
      updatedRuns += timesScored;
      changed = true;
    } else if (batterScored && p.id === batterId) {
      updatedRuns += 1;
      changed = true;
    }

    if (p.id === batterId && rbiCount > 0) {
      updatedRbi += rbiCount;
      changed = true;
    }

    if (changed) {
      return { ...p, runs: updatedRuns, rbi: updatedRbi };
    }
    return p;
  });

  return {
    lineup: updateList(team.lineup),
    bench: updateList(team.bench)
  };
};

const resolveScoringRunners = (
  team: Team,
  scoringBaseIndices: (0 | 1 | 2)[],
  currentRunners: [string | null, string | null, string | null] | undefined,
  currentBatterIndex: number
): (string | null)[] => {
  const result: (string | null)[] = [];
  const usedIds = new Set<string>();

  // Pre-seed all existing runner IDs on base so fallback guessing never duplicates someone already on another base
  if (currentRunners) {
    for (const id of currentRunners) {
      if (id) usedIds.add(id);
    }
  }

  for (const baseIdx of scoringBaseIndices) {
    const runnerId = currentRunners ? currentRunners[baseIdx] : null;
    if (runnerId) {
      result.push(runnerId);
      usedIds.add(runnerId);
    } else {
      let foundId: string | null = null;
      const count = team.lineup.length;
      for (let offset = 1; offset < count; offset++) {
        const candidateIdx = (currentBatterIndex - offset + count) % count;
        const candidate = team.lineup[candidateIdx];
        if (candidate && !usedIds.has(candidate.id)) {
          foundId = candidate.id;
          usedIds.add(foundId);
          break;
        }
      }
      result.push(foundId);
    }
  }
  return result;
};

const findTeamPlayerById = (team: Team, id?: string | null): Player | undefined => {
  if (!id) return undefined;
  const inLineup = team.lineup.find(p => p.id === id);
  if (inLineup) return inLineup;
  const inBench = team.bench.find(p => p.id === id);
  if (inBench) return inBench;
  for (const p of team.lineup) {
    const prev = p.previousPlayers?.find(pp => pp.id === id);
    if (prev) return prev;
  }
  return undefined;
};

const formatRunnerMovementZh = (m: RunnerMovement): string => {
  const fromLabel = m.fromBase === 1 ? '一壘跑者' : m.fromBase === 2 ? '二壘跑者' : m.fromBase === 3 ? '三壘跑者' : '打者';
  const toLabel = m.toBase === 4
    ? '回本壘得分'
    : m.toBase === 'out'
      ? '出局'
      : m.toBase === 3
        ? (m.fromBase === 3 ? '留在三壘' : '上三壘')
        : m.toBase === 2
          ? (m.fromBase === 2 ? '留在二壘' : '上二壘')
          : (m.fromBase === 1 ? '留在一壘' : '上一壘');
  const numPart = m.playerNumber ? ` (#${m.playerNumber})` : '';
  return `${fromLabel} ${m.playerName}${numPart} ${toLabel}`;
};

const parseIpOuts = (ipStr?: string): number => {
  if (!ipStr) return 0;
  const num = parseFloat(ipStr.trim());
  if (Number.isNaN(num) || num <= 0) return 0;
  const whole = Math.floor(num);
  const frac = Math.round((num - whole) * 10);
  if (frac === 1) return whole * 3 + 1;
  if (frac === 2) return whole * 3 + 2;
  return Math.round(num * 3);
};

const formatOutsToIp = (totalOuts: number): string => {
  const safe = Math.max(0, totalOuts);
  return `${Math.floor(safe / 3)}.${safe % 3}`;
};

interface ScoredRunnerDetail {
  fromBase: 1 | 2 | 3;
  meta: RunnerBaseMeta | null;
}

interface ResolvedBasePlay {
  newBases: [boolean, boolean, boolean];
  newRunners: [string | null, string | null, string | null];
  newRunnerMeta: [RunnerBaseMeta | null, RunnerBaseMeta | null, RunnerBaseMeta | null];
  runsScored: number;
  runnerOuts: number;
  scoringRunnerIds: (string | null)[];
  runnerMovements: RunnerMovement[];
  scoredRunnersDetail: ScoredRunnerDetail[];
  retiredRunnerMetas: (RunnerBaseMeta | null)[];
}

const resolveBasePlayRunners = (
  state: GameState,
  teamObj: Team,
  curIndex: number,
  batter: Player | undefined,
  defaultDestinations: Partial<Record<1 | 2 | 3, RunnerDestination>>,
  batterDest: 1 | 2 | 3 | 4 | 'out',
  runnerOutcomes?: RunnerOutcomeInput[],
  options?: {
    fieldingPitcherId?: string;
    isErrorOrPbReach?: boolean;
    isPassedBall?: boolean;
    isWalk?: boolean;
    batterInheritsOutRunnerMeta?: boolean;
  }
): ResolvedBasePlay => {
  const rawRunners = state.baseRunners || [null, null, null];
  const rawMeta = state.baseRunnerMeta || [null, null, null];
  // Fill in any occupied bases that don't have a runner ID yet (legacy compatibility)
  const resolvedIds: [string | null, string | null, string | null] = [...rawRunners] as [string | null, string | null, string | null];
  const missingBases: (0 | 1 | 2)[] = [];
  ([0, 1, 2] as const).forEach(idx => {
    if (state.bases[idx] && !resolvedIds[idx]) {
      missingBases.push(idx);
    }
  });
  if (missingBases.length > 0) {
    const guessed = resolveScoringRunners(teamObj, missingBases, resolvedIds, curIndex);
    missingBases.forEach((bIdx, i) => {
      resolvedIds[bIdx] = guessed[i] || null;
    });
  }

  const newBases: [boolean, boolean, boolean] = [false, false, false];
  const newRunners: [string | null, string | null, string | null] = [null, null, null];
  const newRunnerMeta: [RunnerBaseMeta | null, RunnerBaseMeta | null, RunnerBaseMeta | null] = [null, null, null];
  let runsScored = 0;
  let runnerOuts = 0;
  const scoringRunnerIds: (string | null)[] = [];
  const runnerMovements: RunnerMovement[] = [];
  const scoredRunnersDetail: ScoredRunnerDetail[] = [];
  const retiredRunnerMetas: (RunnerBaseMeta | null)[] = [];

  // Process lead runners first (3B -> 2B -> 1B)
  for (const baseIdx of [2, 1, 0] as const) {
    if (!state.bases[baseIdx]) continue;
    const fromBase = (baseIdx + 1) as 1 | 2 | 3;
    const runnerId = resolvedIds[baseIdx];
    const runnerMeta = rawMeta[baseIdx] || null;
    const player = findTeamPlayerById(teamObj, runnerId);
    const explicit = runnerOutcomes?.find(o => o.fromBase === fromBase);
    const toBase: RunnerDestination = explicit ? explicit.toBase : (defaultDestinations[fromBase] ?? fromBase);

    if (toBase === 4) {
      runsScored += 1;
      if (runnerId) scoringRunnerIds.push(runnerId);
      scoredRunnersDetail.push({ fromBase, meta: runnerMeta });
    } else if (toBase === 'out') {
      runnerOuts += 1;
      retiredRunnerMetas.push(runnerMeta);
    } else {
      newBases[toBase - 1] = true;
      newRunners[toBase - 1] = runnerId;
      const gained = Math.max(0, toBase - fromBase);
      const neutralizedPbAdv = (
        options?.isWalk &&
        !options?.isPassedBall &&
        runnerMeta?.pbAdvances &&
        (fromBase - runnerMeta.pbAdvances) === 1 &&
        toBase >= 2
      )
        ? Math.max(0, toBase - 2)
        : undefined;
      newRunnerMeta[toBase - 1] = {
        ...(runnerMeta || {}),
        ...(options?.isPassedBall && gained > 0
          ? { pbAdvances: (runnerMeta?.pbAdvances || 0) + gained }
          : neutralizedPbAdv !== undefined
            ? { pbAdvances: neutralizedPbAdv }
            : {})
      };
    }

    if (toBase !== fromBase) {
      runnerMovements.push({
        playerId: runnerId || undefined,
        playerName: player?.name || '跑者',
        playerNumber: player?.number || '',
        fromBase,
        toBase
      });
    }
  }

  // Place batter on base if safe
  if (batterDest === 1 || batterDest === 2 || batterDest === 3) {
    newBases[batterDest - 1] = true;
    newRunners[batterDest - 1] = batter?.id || null;
    if (options?.batterInheritsOutRunnerMeta && retiredRunnerMetas.length > 0 && retiredRunnerMetas[0]) {
      const inherited = retiredRunnerMetas[0];
      newRunnerMeta[batterDest - 1] = {
        pitcherId: inherited.pitcherId || options?.fieldingPitcherId,
        reachedOnError: Boolean(inherited.reachedOnError),
        pbAdvances: 0
      };
    } else {
      newRunnerMeta[batterDest - 1] = {
        pitcherId: options?.fieldingPitcherId,
        reachedOnError: Boolean(options?.isErrorOrPbReach),
        pbAdvances: 0
      };
    }
  }

  return {
    newBases,
    newRunners,
    newRunnerMeta,
    runsScored,
    runnerOuts,
    scoringRunnerIds,
    runnerMovements,
    scoredRunnersDetail,
    retiredRunnerMetas
  };
};

interface PitchingPlayStatsParams {
  outsRecorded?: number;
  virtualOutsAdded?: number;
  hitsAllowedAdded?: number;
  walksAdded?: number;
  strikeoutsAdded?: number;
  scoredRunners?: ScoredRunnerDetail[];
  batterScored?: boolean;
  effectiveRunsCap?: number;
  playAdvanceForPb?: number;
  isDirectErrorOrPbPlay?: boolean;
  batterOutBeforePlayEnd?: number;
}

const applyPitchingPlayToTeam = (
  state: GameState,
  fieldingTeam: Team,
  params: PitchingPlayStatsParams
): {
  updatedFieldingTeam: Team;
  nextInningVirtualOuts: number;
  nextPitcherVirtualOuts: number;
} => {
  const curPitcher = fieldingTeam.pitcher;
  const curPitcherId = curPitcher?.id;
  const curInningVirtualOuts = state.inningVirtualOuts ?? state.outs;
  const curPitcherVirtualOuts = state.pitcherVirtualOuts ?? state.outs;

  const actualOutsAdded = Math.min(Math.max(0, 3 - state.outs), params.outsRecorded || 0);
  const virtualOutsDelta = params.virtualOutsAdded ?? actualOutsAdded;
  const batterOutThresholdAdd = params.batterOutBeforePlayEnd || 0;

  // Determine runs and earned runs per responsible pitcher (supports inherited runners per MLB Rule 9.16(g) & 9.16(i))
  const runDeltas = new Map<string, { runs: number; er: number }>();
  const addRunToPitcher = (pid: string | undefined, isEarned: boolean) => {
    const targetId = pid || curPitcherId || '__current__';
    const prev = runDeltas.get(targetId) || { runs: 0, er: 0 };
    runDeltas.set(targetId, {
      runs: prev.runs + 1,
      er: prev.er + (isEarned ? 1 : 0)
    });
  };

  let remainingRunCap = params.effectiveRunsCap !== undefined ? Math.max(0, params.effectiveRunsCap) : Number.POSITIVE_INFINITY;
  const scoredList = params.scoredRunners || [];

  for (const runner of scoredList) {
    if (remainingRunCap <= 0) break;
    remainingRunCap -= 1;
    const responsibleId = runner.meta?.pitcherId || curPitcherId;
    const isInheritedFromPrevPitcher = Boolean(responsibleId && curPitcherId && responsibleId !== curPitcherId);
    const virtualOutsForRun = isInheritedFromPrevPitcher
      ? curInningVirtualOuts + batterOutThresholdAdd
      : curPitcherVirtualOuts + batterOutThresholdAdd;

    const pbAdv = runner.meta?.pbAdvances || 0;
    const pbNeedsExtraAdvance = pbAdv > 0 && ((runner.fromBase - pbAdv) + (params.playAdvanceForPb || 0) < 4);

    const isEarned =
      !params.isDirectErrorOrPbPlay &&
      !runner.meta?.reachedOnError &&
      !pbNeedsExtraAdvance &&
      virtualOutsForRun < 3;

    addRunToPitcher(responsibleId, isEarned);
  }

  if (params.batterScored && remainingRunCap > 0) {
    const isEarned =
      !params.isDirectErrorOrPbPlay &&
      (curPitcherVirtualOuts + batterOutThresholdAdd) < 3;
    addRunToPitcher(curPitcherId, isEarned);
  }

  const curDelta = (curPitcherId ? runDeltas.get(curPitcherId) : undefined) || runDeltas.get('__current__') || { runs: 0, er: 0 };
  const nextCurIp = actualOutsAdded > 0
    ? formatOutsToIp(parseIpOuts(curPitcher.inningsPitched) + actualOutsAdded)
    : curPitcher.inningsPitched;

  const updatedCurPitcher: Player = {
    ...curPitcher,
    ...(nextCurIp !== undefined ? { inningsPitched: nextCurIp } : {}),
    hitsAllowed: (curPitcher.hitsAllowed || 0) + (params.hitsAllowedAdded || 0),
    walks: (curPitcher.walks || 0) + (params.walksAdded || 0),
    strikeouts: (curPitcher.strikeouts || 0) + (params.strikeoutsAdded || 0),
    runsAllowed: (curPitcher.runsAllowed || 0) + curDelta.runs,
    earnedRuns: (curPitcher.earnedRuns || 0) + curDelta.er,
  };

  const updatedHistory = (fieldingTeam.pitcherHistory || []).map(hp => {
    const delta = hp.id && hp.id !== curPitcherId ? runDeltas.get(hp.id) : undefined;
    if (!delta) return hp;
    return {
      ...hp,
      runsAllowed: (hp.runsAllowed || 0) + delta.runs,
      earnedRuns: (hp.earnedRuns || 0) + delta.er,
    };
  });

  return {
    updatedFieldingTeam: {
      ...fieldingTeam,
      pitcher: updatedCurPitcher,
      ...(fieldingTeam.pitcherHistory ? { pitcherHistory: updatedHistory } : {})
    },
    nextInningVirtualOuts: curInningVirtualOuts + virtualOutsDelta,
    nextPitcherVirtualOuts: curPitcherVirtualOuts + virtualOutsDelta
  };
};

export const isPitcherPosition = (pos?: string): boolean => {
  if (!pos) return false;
  const p = pos.trim().toUpperCase();
  return ['P', '1', '投手', '投', 'SP', 'RP', 'CP'].includes(p);
};

export const countTeamCompletedAtBats = (team: Team): number =>
  (team.lineup || []).reduce((acc, pl) => {
    const prevCount = (pl.previousPlayers || []).reduce((pAcc, prev) => pAcc + (prev.atBats?.length || 0), 0);
    return acc + prevCount + (pl.atBats?.length || 0);
  }, 0);

const createFreshPitcher = (player: Player): Player => ({
  ...player,
  position: player.position && isPitcherPosition(player.position) ? player.position : 'P',
  stat: '0',
  pitchCount: 0,
  strikeouts: 0,
  inningsPitched: '0.0',
  hitsAllowed: 0,
  runsAllowed: 0,
  earnedRuns: 0,
  walks: 0,
  battersFaced: undefined
});

const computeOutgoingPitcherBf = (
  teamObj: Team,
  opponentTeam: Team | undefined,
  isPitchingNow: boolean,
  isMidAtBat: boolean
): number => {
  if (typeof teamObj.pitcher.battersFaced === 'number' && teamObj.pitcher.battersFaced > 0) {
    return teamObj.pitcher.battersFaced;
  }
  if (!opponentTeam) return 0;
  const totalOpponentAtBats = countTeamCompletedAtBats(opponentTeam);
  const prevBf = (teamObj.pitcherHistory || []).reduce((acc, p) => acc + (p.battersFaced || 0), 0);
  return Math.max(0, totalOpponentAtBats - prevBf + (isPitchingNow && isMidAtBat ? 1 : 0));
};

export function syncPitcherFromLineup(
  team: Team,
  opponentTeam?: Team,
  isPitchingNow: boolean = false,
  isMidAtBat: boolean = false
): Team {
  const pitcherInLineup = team.lineup.find(p => isPitcherPosition(p.position));
  if (!pitcherInLineup) return team;

  // If the pitcher is already this player (matching id or matching both name & number), sync details
  if (
    team.pitcher &&
    (team.pitcher.id === pitcherInLineup.id ||
      (team.pitcher.name === pitcherInLineup.name && team.pitcher.number === pitcherInLineup.number))
  ) {
    if (
      team.pitcher.name !== pitcherInLineup.name ||
      team.pitcher.number !== pitcherInLineup.number ||
      team.pitcher.position !== (pitcherInLineup.position || 'P')
    ) {
      return {
        ...team,
        pitcher: {
          ...team.pitcher,
          name: pitcherInLineup.name,
          number: pitcherInLineup.number,
          position: pitcherInLineup.position || 'P'
        }
      };
    }
    return team;
  }

  // Pitcher changed or was not set to this lineup player
  const cur = team.pitcher;
  const hasPreviousNamedPitcher = Boolean(cur && cur.name);
  const outgoingPitcherBf = hasPreviousNamedPitcher
    ? computeOutgoingPitcherBf(team, opponentTeam, isPitchingNow, isMidAtBat)
    : 0;
  const newHistory = hasPreviousNamedPitcher
    ? [...(team.pitcherHistory || []), {
        ...cur,
        isStarter: !(team.pitcherHistory && team.pitcherHistory.length > 0),
        battersFaced: outgoingPitcherBf
      }]
    : (team.pitcherHistory || []);

  const newPitcher: Player = createFreshPitcher(pitcherInLineup);

  return {
    ...team,
    pitcher: newPitcher,
    pitcherHistory: newHistory
  };
}

function autoAdvanceHalfInning(
  state: GameState,
  scoringRuns: number = 0,
  battingLineupOverride?: Player[],
  pitchingPitcherOverride?: Player,
  nextBatterIndexOverride?: number
): Partial<GameState> {
  const currentTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
  const currentTeamObj = state[currentTeamKey];
  const currentInningIdx = state.inning - 1;

  const newInningScores = [...currentTeamObj.inningScores];
  while (newInningScores.length <= currentInningIdx) {
    newInningScores.push(null);
  }
  if (scoringRuns > 0) {
    newInningScores[currentInningIdx] = (newInningScores[currentInningIdx] || 0) + scoringRuns;
  } else if (newInningScores[currentInningIdx] === null || newInningScores[currentInningIdx] === undefined) {
    newInningScores[currentInningIdx] = 0;
  }

  const pitchingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
  const pitchingTeamObj = state[pitchingTeamKey];

  return {
    isTop: !state.isTop,
    inning: state.isTop ? state.inning : state.inning + 1,
    balls: 0,
    strikes: 0,
    outs: 0,
    bases: [false, false, false],
    baseRunners: [null, null, null],
    baseRunnerMeta: [null, null, null],
    inningVirtualOuts: 0,
    pitcherVirtualOuts: 0,
    isTimerRunning: false,
    timer: state.initialTimer || 20,
    currentPaEvents: [],
    meta: {
      ...state.meta,
      broadcastAnimKey: Date.now()
    },
    [currentTeamKey]: {
      ...currentTeamObj,
      lineup: battingLineupOverride || currentTeamObj.lineup,
      currentBatterIndex: nextBatterIndexOverride !== undefined ? nextBatterIndexOverride : currentTeamObj.currentBatterIndex,
      inningScores: newInningScores
    },
    ...(pitchingPitcherOverride ? {
      [pitchingTeamKey]: {
        ...pitchingTeamObj,
        pitcher: pitchingPitcherOverride
      }
    } : {})
  };
}

export function reducer(state: GameState, action: ActionType): GameState {
  let nextState = baseReducer(state, action);

  const pitchIncrementActions: ActionType['type'][] = [
    'INCREMENT_BALL',
    'INCREMENT_STRIKE',
    'FOUL_BALL',
    'BATTER_OUT',
    'SINGLE',
    'DOUBLE',
    'TRIPLE',
    'HOME_RUN',
    'SAC_FLY',
    'SAC_BUNT',
    'DOUBLE_PLAY',
    'FIELDERS_CHOICE'
  ];

  if (pitchIncrementActions.includes(action.type)) {
    const pitchingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
    const curPitcher = nextState[pitchingTeamKey].pitcher;
    const nextCount = getPitcherCount(curPitcher) + 1;
    nextState = {
      ...nextState,
      [pitchingTeamKey]: {
        ...nextState[pitchingTeamKey],
        pitcher: {
          ...curPitcher,
          stat: String(nextCount),
          pitchCount: nextCount
        }
      }
    };
  }

  // Auto-sync pitcher if lineup has a player designated as pitcher
  const isMidAtBatForSync = nextState.balls > 0 || nextState.strikes > 0;
  if (nextState.awayTeam && nextState.awayTeam.lineup) {
    const syncedAway = syncPitcherFromLineup(nextState.awayTeam, nextState.homeTeam, !nextState.isTop, isMidAtBatForSync);
    if (syncedAway !== nextState.awayTeam) {
      const didSwitch = syncedAway.pitcher.id !== nextState.awayTeam.pitcher.id;
      nextState = {
        ...nextState,
        ...(didSwitch && !nextState.isTop ? { pitcherVirtualOuts: nextState.outs } : {}),
        awayTeam: syncedAway
      };
    }
  }
  if (nextState.homeTeam && nextState.homeTeam.lineup) {
    const syncedHome = syncPitcherFromLineup(nextState.homeTeam, nextState.awayTeam, nextState.isTop, isMidAtBatForSync);
    if (syncedHome !== nextState.homeTeam) {
      const didSwitch = syncedHome.pitcher.id !== nextState.homeTeam.pitcher.id;
      nextState = {
        ...nextState,
        ...(didSwitch && nextState.isTop ? { pitcherVirtualOuts: nextState.outs } : {}),
        homeTeam: syncedHome
      };
    }
  }

  // Auto-restore PH/PR players back to the original defensive position when switching from offense to defense (no position_change log)
  if (
    nextState.isTop !== state.isTop &&
    action.type !== 'PREVIOUS_HALF_INNING' &&
    action.type !== 'SWAP_TEAMS' &&
    action.type !== 'REPLACE_STATE' &&
    action.type !== 'FULL_RESET'
  ) {
    const prevBattingTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
    const restoredTeam = restorePinchHittersToOriginalPositions(nextState[prevBattingTeamKey]);
    if (restoredTeam !== nextState[prevBattingTeamKey]) {
      nextState = {
        ...nextState,
        [prevBattingTeamKey]: restoredTeam
      };
    }
  }

  return nextState;
}

function baseReducer(state: GameState, action: ActionType): GameState {
  switch (action.type) {
    case 'INCREMENT_BALL': {
      if (state.balls >= 3) {
        // Walk (Base on Balls)
        const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
        const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
        const teamObj = state[teamKey];
        const fieldingTeam = state[fieldingTeamKey];
        const curIndex = teamObj.currentBatterIndex;
        const batter = teamObj.lineup[curIndex];
        const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

        const defaultWalkDest: Partial<Record<1 | 2 | 3, RunnerDestination>> = {
          1: state.bases[0] ? 2 : 1,
          2: state.bases[0] && state.bases[1] ? 3 : 2,
          3: state.bases[0] && state.bases[1] && state.bases[2] ? 4 : 3
        };
        const {
          newBases,
          newRunners,
          newRunnerMeta,
          runsScored,
          scoringRunnerIds,
          runnerMovements,
          scoredRunnersDetail
        } = resolveBasePlayRunners(
          state,
          teamObj,
          curIndex,
          batter,
          defaultWalkDest,
          1,
          undefined,
          { fieldingPitcherId: fieldingTeam.pitcher?.id, isWalk: true }
        );

        const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
          teamObj,
          scoringRunnerIds,
          batter?.id,
          runsScored, // batter RBI if bases loaded
          false
        );

        const { updatedFieldingTeam } = applyPitchingPlayToTeam(state, fieldingTeam, {
          walksAdded: 1,
          scoredRunners: scoredRunnersDetail,
          effectiveRunsCap: runsScored,
          playAdvanceForPb: 1
        });

        const resultText = runsScored > 0 ? '四壞(1)' : '四壞';
        const newLineup = [...updatedLineup];
        if (newLineup[curIndex]) {
          newLineup[curIndex] = {
            ...newLineup[curIndex],
            atBats: [...(newLineup[curIndex].atBats || []), resultText]
          };
        }

        const paRecord = createPlateAppearanceRecord(state, {
          result: resultText,
          rbi: runsScored,
          runs: 0,
          runnerMovements
        });
        paRecord.balls = 4;
        paRecord.strikes = state.strikes;
        paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
        paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

        return {
          ...state,
          balls: 0,
          strikes: 0,
          bases: newBases,
          baseRunners: newRunners,
          baseRunnerMeta: newRunnerMeta,
          playByPlay: [...(state.playByPlay || []), paRecord],
          currentPaEvents: [],
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + runsScored,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : teamObj.inningScores
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }
      return { 
        ...state, 
        balls: state.balls + 1,
      };
    }
      
    case 'DECREMENT_BALL':
      return {
        ...state,
        balls: Math.max(0, state.balls - 1),
      };
    
    case 'INCREMENT_STRIKE': {
      const isStrikeout = state.strikes >= 2;
      
      if (!isStrikeout) {
        return { 
          ...state, 
          strikes: state.strikes + 1,
        };
      }

      // It's a strikeout
      const isThirdOut = state.outs >= 2;
      
      const battingTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const curBatterIdx = state[battingTeamKey].currentBatterIndex;
      const updatedBattingLineup = [...state[battingTeamKey].lineup];
      if (updatedBattingLineup[curBatterIdx]) {
        updatedBattingLineup[curBatterIdx] = {
          ...updatedBattingLineup[curBatterIdx],
          atBats: [...(updatedBattingLineup[curBatterIdx].atBats || []), '三振']
        };
      }

      const nextAwayIndex = state.isTop 
        ? (state.awayTeam.currentBatterIndex + 1) % Math.max(1, state.awayTeam.lineup.length) 
        : state.awayTeam.currentBatterIndex;
        
      const nextHomeIndex = !state.isTop 
        ? (state.homeTeam.currentBatterIndex + 1) % Math.max(1, state.homeTeam.lineup.length) 
        : state.homeTeam.currentBatterIndex;

      const pitchingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const curPitcher = state[pitchingTeamKey].pitcher;
      const updatedPitcher = curPitcher ? {
        ...curPitcher,
        strikeouts: (curPitcher.strikeouts || 0) + 1,
        inningsPitched: formatOutsToIp(parseIpOuts(curPitcher.inningsPitched) + 1)
      } : curPitcher;

      const paRecord = createPlateAppearanceRecord(state, {
        result: '三振',
        rbi: 0,
        runs: 0
      });
      paRecord.strikes = 3;
      paRecord.balls = state.balls;

      if (isThirdOut) {
        return { 
          ...state, 
          strikeoutAnimationTrigger: (state.strikeoutAnimationTrigger || 0) + 1,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(
            state,
            0,
            updatedBattingLineup,
            updatedPitcher || state[pitchingTeamKey].pitcher,
            state.isTop ? nextAwayIndex : nextHomeIndex
          )
        };
      }

      return { 
        ...state, 
        strikes: 0,
        balls: 0,
        outs: state.outs + 1,
        inningVirtualOuts: (state.inningVirtualOuts ?? state.outs) + 1,
        pitcherVirtualOuts: (state.pitcherVirtualOuts ?? state.outs) + 1,
        strikeoutAnimationTrigger: (state.strikeoutAnimationTrigger || 0) + 1,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        awayTeam: {
          ...state.awayTeam,
          lineup: state.isTop ? updatedBattingLineup : state.awayTeam.lineup,
          pitcher: !state.isTop ? (updatedPitcher || state.awayTeam.pitcher) : state.awayTeam.pitcher,
          currentBatterIndex: nextAwayIndex
        },
        homeTeam: {
          ...state.homeTeam,
          lineup: !state.isTop ? updatedBattingLineup : state.homeTeam.lineup,
          pitcher: state.isTop ? (updatedPitcher || state.homeTeam.pitcher) : state.homeTeam.pitcher,
          currentBatterIndex: nextHomeIndex
        }
      };
    }
      
    case 'DECREMENT_STRIKE':
      return {
        ...state,
        strikes: Math.max(0, state.strikes - 1),
      };

    case 'FOUL_BALL':
      return {
        ...state,
        strikes: state.strikes < 2 ? state.strikes + 1 : state.strikes,
      };

    case 'TRIGGER_K': {
      const pitchingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const curPitcher = state[pitchingTeamKey].pitcher;
      const updatedPitcher = curPitcher ? {
        ...curPitcher,
        strikeouts: (curPitcher.strikeouts || 0) + 1
      } : curPitcher;
      return {
        ...state,
        strikeoutAnimationTrigger: (state.strikeoutAnimationTrigger || 0) + 1,
        [pitchingTeamKey]: {
          ...state[pitchingTeamKey],
          pitcher: updatedPitcher || state[pitchingTeamKey].pitcher
        }
      };
    }
    
    case 'INCREMENT_OUT': {
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const curPitcher = state[fieldingTeamKey].pitcher;
      const updatedPitcher = curPitcher ? {
        ...curPitcher,
        inningsPitched: formatOutsToIp(parseIpOuts(curPitcher.inningsPitched) + 1)
      } : curPitcher;

      if (state.outs >= 2) {
        return { 
          ...state, 
          ...autoAdvanceHalfInning(state, 0, undefined, updatedPitcher)
        };
      }
      return { 
        ...state, 
        outs: state.outs + 1,
        inningVirtualOuts: (state.inningVirtualOuts ?? state.outs) + 1,
        pitcherVirtualOuts: (state.pitcherVirtualOuts ?? state.outs) + 1,
        ...(updatedPitcher ? {
          [fieldingTeamKey]: {
            ...state[fieldingTeamKey],
            pitcher: updatedPitcher
          }
        } : {})
      };
    }
      
    case 'DECREMENT_OUT':
      return {
        ...state,
        outs: Math.max(0, state.outs - 1),
        inningVirtualOuts: Math.max(0, (state.inningVirtualOuts ?? state.outs) - 1),
        pitcherVirtualOuts: Math.max(0, (state.pitcherVirtualOuts ?? state.outs) - 1),
      };
    
    case 'RESET_COUNT':
      return { ...state, balls: 0, strikes: 0 };

    case 'TOGGLE_BASE': {
      const newBases = [...state.bases] as [boolean, boolean, boolean];
      newBases[action.baseIndex] = !newBases[action.baseIndex];
      const curRunners = state.baseRunners || [null, null, null];
      const newRunners = [...curRunners] as [string | null, string | null, string | null];
      const curMeta = state.baseRunnerMeta || [null, null, null];
      const newMeta = [...curMeta] as [RunnerBaseMeta | null, RunnerBaseMeta | null, RunnerBaseMeta | null];
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      if (!newBases[action.baseIndex]) {
        newRunners[action.baseIndex] = null;
        newMeta[action.baseIndex] = null;
      } else {
        if (!newRunners[action.baseIndex]) {
          const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
          const teamObj = state[teamKey];
          const scoring = resolveScoringRunners(teamObj, [action.baseIndex], newRunners, teamObj.currentBatterIndex);
          newRunners[action.baseIndex] = scoring[0] || `runner_${action.baseIndex}`;
        }
        if (!newMeta[action.baseIndex]) {
          newMeta[action.baseIndex] = {
            pitcherId: state[fieldingTeamKey].pitcher?.id,
            reachedOnError: false,
            pbAdvances: 0
          };
        }
      }
      return { ...state, bases: newBases, baseRunners: newRunners, baseRunnerMeta: newMeta };
    }

    case 'ADD_SCORE':
      if (action.team === 'home') {
        return { 
          ...state, 
          homeTeam: { 
            ...state.homeTeam, 
            score: Math.max(0, state.homeTeam.score + action.amount),
            inningScores: updateInningScore(state.homeTeam, state.inning, action.amount)
          } 
        };
      } else {
        return { 
          ...state, 
          awayTeam: { 
            ...state.awayTeam, 
            score: Math.max(0, state.awayTeam.score + action.amount),
            inningScores: updateInningScore(state.awayTeam, state.inning, action.amount)
          } 
        };
      }

    case 'ADD_HIT': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const currentHits = state[teamKey].hits || 0;
      const amount = action.amount ?? 1;
      return {
        ...state,
        [teamKey]: {
          ...state[teamKey],
          hits: Math.max(0, currentHits + amount)
        }
      };
    }

    case 'RESET_SCORE':
      return {
        ...state,
        awayTeam: { ...state.awayTeam, score: 0, hits: 0, errors: 0, inningScores: Array(9).fill(null) },
        homeTeam: { ...state.homeTeam, score: 0, hits: 0, errors: 0, inningScores: Array(9).fill(null) }
      };

    case 'RESET_GAME': {
      const resetPlayer = (p: Player): Player => ({
        ...p,
        atBats: [],
        runs: 0,
        rbi: 0,
        hits: 0,
        walks: 0,
        pitchCount: 0,
        strikeouts: 0,
        battersFaced: undefined,
        earnedRuns: 0,
        hitsAllowed: 0,
        runsAllowed: 0,
        inningsPitched: '0.0',
        previousPlayers: undefined,
        isStarter: true,
        stat: p.position === 'P' || (p.stat && p.stat.startsWith('P:')) ? '0' : p.stat
      });

      const resetPitcher = (p: Player): Player => ({
        ...p,
        stat: '0',
        pitchCount: 0,
        strikeouts: 0,
        battersFaced: undefined,
        earnedRuns: 0,
        hitsAllowed: 0,
        runsAllowed: 0,
        walks: 0,
        runs: 0,
        rbi: 0,
        hits: 0,
        inningsPitched: '0.0',
        atBats: []
      });

      return {
        ...state,
        balls: 0,
        strikes: 0,
        outs: 0,
        bases: [false, false, false],
        baseRunners: [null, null, null],
        baseRunnerMeta: [null, null, null],
        inningVirtualOuts: 0,
        pitcherVirtualOuts: 0,
        inning: 1,
        isTop: true,
        timer: state.initialTimer,
        isTimerRunning: false,
        animation: null,
        playByPlay: [],
        currentPaEvents: [],
        currentPitch: {
          type: '',
          speed: '',
          unit: state.currentPitch?.unit || 'km/h',
          spinRate: ''
        },
        pitcher: state.pitcher ? resetPitcher(state.pitcher) : state.pitcher,
        meta: {
          ...state.meta,
          settingsVersion: (state.meta.settingsVersion || 0) + 1
        },
        awayTeam: {
          ...state.awayTeam,
          score: 0,
          hits: 0,
          errors: 0,
          inningScores: Array(9).fill(null),
          currentBatterIndex: 0,
          pitcherHistory: [],
          pitcher: resetPitcher(state.awayTeam.pitcher),
          lineup: state.awayTeam.lineup.map(resetPlayer),
          bench: state.awayTeam.bench.map(resetPlayer)
        },
        homeTeam: {
          ...state.homeTeam,
          score: 0,
          hits: 0,
          errors: 0,
          inningScores: Array(9).fill(null),
          currentBatterIndex: 0,
          pitcherHistory: [],
          pitcher: resetPitcher(state.homeTeam.pitcher),
          lineup: state.homeTeam.lineup.map(resetPlayer),
          bench: state.homeTeam.bench.map(resetPlayer)
        }
      };
    }

    case 'RESET_TEAM': {
      const targetTeam = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const freshTemplate = cloneTeamWithFreshIds(INITIAL_STATE[targetTeam]);
      return {
        ...state,
        meta: {
          ...state.meta,
          settingsVersion: (state.meta.settingsVersion || 0) + 1
        },
        [targetTeam]: {
          ...state[targetTeam],
          lineup: freshTemplate.lineup,
          bench: freshTemplate.bench,
          name: freshTemplate.name,
          fullName: freshTemplate.fullName,
          color: freshTemplate.color,
          baseColor: freshTemplate.baseColor,
          logoUrl: freshTemplate.logoUrl,
          pitcher: freshTemplate.pitcher,
        }
      };
    }

    case 'RESET_TEAM_SETTINGS': {
      const freshAway = cloneTeamWithFreshIds(INITIAL_STATE.awayTeam);
      const freshHome = cloneTeamWithFreshIds(INITIAL_STATE.homeTeam);
      return {
        ...state,
        meta: {
          ...state.meta,
          settingsVersion: (state.meta.settingsVersion || 0) + 1
        },
        awayTeam: {
          ...state.awayTeam,
          lineup: freshAway.lineup,
          bench: freshAway.bench,
          name: freshAway.name,
          fullName: freshAway.fullName,
          color: freshAway.color,
          baseColor: freshAway.baseColor,
          logoUrl: freshAway.logoUrl,
          pitcher: freshAway.pitcher,
        },
        homeTeam: {
          ...state.homeTeam,
          lineup: freshHome.lineup,
          bench: freshHome.bench,
          name: freshHome.name,
          fullName: freshHome.fullName,
          color: freshHome.color,
          baseColor: freshHome.baseColor,
          logoUrl: freshHome.logoUrl,
          pitcher: freshHome.pitcher,
        }
      };
    }

    case 'SWAP_TEAMS':
      return {
        ...state,
        homeTeam: state.awayTeam,
        awayTeam: state.homeTeam,
        meta: { ...state.meta, settingsVersion: (state.meta.settingsVersion || 0) + 1 }
      };

    case 'WALK': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curPitcher = fieldingTeam.pitcher;
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const rawWalk = (action as any).walkType || '四壞';
      const walkText = rawWalk === '四球' ? '四壞' : rawWalk;
      const isDefensiveMiscue = walkText === '失誤';
      const isDroppedThirdStrike = walkText === '不死三振' || walkText === 'K+WP' || walkText === 'K+PB';
      const isErrorOrPbReach = isDefensiveMiscue || walkText === 'K+PB' || walkText === '不死三振';
      const isTrueWalk = !isDefensiveMiscue && !isDroppedThirdStrike;

      const defaultWalkDest: Partial<Record<1 | 2 | 3, RunnerDestination>> = {
        1: state.bases[0] ? 2 : 1,
        2: state.bases[0] && state.bases[1] ? 3 : 2,
        3: state.bases[0] && state.bases[1] && state.bases[2] ? 4 : 3
      };

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        defaultWalkDest,
        1,
        action.runnerOutcomes,
        {
          fieldingPitcherId: curPitcher?.id,
          isErrorOrPbReach,
          isWalk: isTrueWalk
        }
      );

      const defaultRbi = (isDefensiveMiscue || isDroppedThirdStrike) ? 0 : runsScored;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : defaultRbi;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        scoringRunnerIds,
        batter?.id,
        rbiCount,
        false
      );

      const resultText = rbiCount > 0 ? `${walkText}(${rbiCount})` : walkText;
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const {
        updatedFieldingTeam: statsUpdatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: runnerOuts,
        virtualOutsAdded: runnerOuts + (isErrorOrPbReach ? 1 : 0),
        walksAdded: isTrueWalk ? 1 : 0,
        strikeoutsAdded: isDroppedThirdStrike ? 1 : 0,
        scoredRunners: scoredRunnersDetail,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: 1,
        isDirectErrorOrPbPlay: isErrorOrPbReach
      });

      const updatedFieldingTeam = {
        ...statsUpdatedFieldingTeam,
        ...(isDefensiveMiscue ? { errors: (fieldingTeam.errors || 0) + 1 } : {})
      };

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements
      });
      if (walkText === '四壞' || walkText === '四球' || walkText === '敬遠') {
        paRecord.balls = 4;
      }
      if (isDroppedThirdStrike) {
        paRecord.strikes = 3;
      }
      paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

      const totalOuts = state.outs + runnerOuts;
      const willResetInning = totalOuts >= 3;

      if (willResetInning) {
        return {
          ...state,
          ...(isDroppedThirdStrike ? { strikeoutAnimationTrigger: (state.strikeoutAnimationTrigger || 0) + 1 } : {}),
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(
            state,
            runsScored,
            newLineup,
            undefined,
            nextIndex
          ),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + runsScored,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: totalOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        ...(isDroppedThirdStrike ? { strikeoutAnimationTrigger: (state.strikeoutAnimationTrigger || 0) + 1 } : {}),
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + runsScored,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'SAC_FLY': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 1, 2: 2, 3: 4 },
        'out',
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const willResetInning = state.outs + 1 + runnerOuts >= 3;
      const effectiveRuns = state.outs >= 2 ? 0 : runsScored;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : effectiveRuns;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        effectiveRuns > 0 ? scoringRunnerIds : [],
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: 1 + runnerOuts,
        scoredRunners: effectiveRuns > 0 ? scoredRunnersDetail : [],
        effectiveRunsCap: effectiveRuns,
        playAdvanceForPb: 1,
        batterOutBeforePlayEnd: 1
      });

      const resultText = rbiCount > 0 ? `犧飛(${rbiCount})` : '犧飛';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements: state.outs >= 2 ? [] : runnerMovements
      });
      paRecord.awayScore = state.isTop ? teamObj.score + effectiveRuns : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + effectiveRuns : state.homeTeam.score;

      if (willResetInning) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, effectiveRuns, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + effectiveRuns,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: state.outs + 1 + runnerOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + effectiveRuns,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'SAC_BUNT': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 2, 2: 3, 3: 4 },
        'out',
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const willResetInning = state.outs + 1 + runnerOuts >= 3;
      const effectiveRuns = state.outs >= 2 ? 0 : runsScored;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : effectiveRuns;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        effectiveRuns > 0 ? scoringRunnerIds : [],
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: 1 + runnerOuts,
        scoredRunners: effectiveRuns > 0 ? scoredRunnersDetail : [],
        effectiveRunsCap: effectiveRuns,
        playAdvanceForPb: 1,
        batterOutBeforePlayEnd: 1
      });

      const resultText = rbiCount > 0 ? `犧打(${rbiCount})` : '犧打';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements: state.outs >= 2 ? [] : runnerMovements
      });
      paRecord.awayScore = state.isTop ? teamObj.score + effectiveRuns : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + effectiveRuns : state.homeTeam.score;

      if (willResetInning) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, effectiveRuns, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + effectiveRuns,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: state.outs + 1 + runnerOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + effectiveRuns,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'BATTER_OUT': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const outType = (action as any).outType || '出局';
      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 1, 2: 2, 3: 3 },
        'out',
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const willResetInning = state.outs + 1 + runnerOuts >= 3;
      const effectiveRuns = state.outs >= 2 ? 0 : runsScored;
      const defaultRbi = runnerOuts > 0 ? 0 : effectiveRuns;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : defaultRbi;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        effectiveRuns > 0 ? scoringRunnerIds : [],
        batter?.id,
        rbiCount,
        false
      );

      const isKOut = outType === '三振' || outType.includes('三振') || outType.includes('SO') || outType === 'K';
      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: 1 + runnerOuts,
        strikeoutsAdded: isKOut ? 1 : 0,
        scoredRunners: effectiveRuns > 0 ? scoredRunnersDetail : [],
        effectiveRunsCap: effectiveRuns,
        playAdvanceForPb: 1,
        batterOutBeforePlayEnd: 1
      });

      const resultText = rbiCount > 0 ? `${outType}(${rbiCount})` : outType;
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements: state.outs >= 2 ? [] : runnerMovements
      });
      if (isKOut) {
        paRecord.strikes = 3;
      }
      paRecord.awayScore = state.isTop ? teamObj.score + effectiveRuns : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + effectiveRuns : state.homeTeam.score;

      if (willResetInning) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, effectiveRuns, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + effectiveRuns,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + effectiveRuns,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam,
        outs: state.outs + 1 + runnerOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
      };
    }

    case 'DOUBLE_PLAY': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      // Default DP: lowest occupied base (1B preferred) is out, others stay
      const outBase = state.bases[0] ? 1 : state.bases[1] ? 2 : state.bases[2] ? 3 : null;
      const defaultDpDest: Partial<Record<1 | 2 | 3, RunnerDestination>> = {
        1: outBase === 1 ? 'out' : 1,
        2: outBase === 2 ? 'out' : 2,
        3: outBase === 3 ? 'out' : 3
      };

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        defaultDpDest,
        'out',
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const effectiveOutsAdded = 1 + (runnerOuts > 0 ? runnerOuts : (outBase && !action.runnerOutcomes ? 1 : 0));
      const willResetInning = state.outs + effectiveOutsAdded >= 3;
      const effectiveRuns = (state.outs >= 2 || willResetInning) ? 0 : runsScored;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : 0;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        effectiveRuns > 0 ? scoringRunnerIds : [],
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: effectiveOutsAdded,
        scoredRunners: effectiveRuns > 0 ? scoredRunnersDetail : [],
        effectiveRunsCap: effectiveRuns,
        playAdvanceForPb: 1,
        batterOutBeforePlayEnd: 1
      });

      const resultText = rbiCount > 0 ? `雙殺(${rbiCount})` : '雙殺';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements: (state.outs >= 2 || willResetInning)
          ? runnerMovements.filter(m => m.toBase !== 4)
          : runnerMovements
      });
      paRecord.awayScore = state.isTop ? teamObj.score + effectiveRuns : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + effectiveRuns : state.homeTeam.score;

      if (willResetInning) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, effectiveRuns, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + effectiveRuns,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: state.outs + effectiveOutsAdded,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + effectiveRuns,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'FIELDERS_CHOICE': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      // Default FC: lowest occupied base (1B preferred) is out, batter reaches 1B
      const outBase = state.bases[0] ? 1 : state.bases[1] ? 2 : state.bases[2] ? 3 : null;
      const defaultFcDest: Partial<Record<1 | 2 | 3, RunnerDestination>> = {
        1: outBase === 1 ? 'out' : 2,
        2: outBase === 2 ? 'out' : 2,
        3: outBase === 3 ? 'out' : 3
      };

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        defaultFcDest,
        1,
        action.runnerOutcomes,
        {
          fieldingPitcherId: fieldingTeam.pitcher?.id,
          batterInheritsOutRunnerMeta: true
        }
      );

      // On fielder's choice at least 1 out is expected if not specified
      const effectiveOutsAdded = runnerOuts > 0 ? runnerOuts : 1;
      const willResetInning = state.outs + effectiveOutsAdded >= 3;
      const effectiveRuns = (state.outs >= 2 || willResetInning) ? 0 : runsScored;
      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : effectiveRuns;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        effectiveRuns > 0 ? scoringRunnerIds : [],
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: effectiveOutsAdded,
        scoredRunners: effectiveRuns > 0 ? scoredRunnersDetail : [],
        effectiveRunsCap: effectiveRuns,
        playAdvanceForPb: 1,
        batterOutBeforePlayEnd: 0
      });

      const resultText = rbiCount > 0 ? `野選(${rbiCount})` : '野選';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, {
        result: resultText,
        rbi: rbiCount,
        runs: 0,
        runnerMovements: (state.outs >= 2 || willResetInning)
          ? runnerMovements.filter(m => m.toBase !== 4)
          : runnerMovements
      });
      paRecord.awayScore = state.isTop ? teamObj.score + effectiveRuns : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + effectiveRuns : state.homeTeam.score;

      if (willResetInning) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, effectiveRuns, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + effectiveRuns,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: state.outs + effectiveOutsAdded,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: {
          ...teamObj,
          score: teamObj.score + effectiveRuns,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: effectiveRuns > 0 ? updateInningScore(teamObj, state.inning, effectiveRuns) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'SINGLE': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 2, 2: 3, 3: 4 },
        1,
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : runsScored;
      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        scoringRunnerIds,
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        hitsAllowedAdded: 1,
        outsRecorded: runnerOuts,
        scoredRunners: scoredRunnersDetail,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: 1
      });

      const resultText = rbiCount > 0 ? `一安(${rbiCount})` : '一安';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, { result: resultText, rbi: rbiCount, runs: 0, runnerMovements });
      paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

      const totalOuts = state.outs + runnerOuts;
      if (totalOuts >= 3) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, runsScored, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + runsScored,
            hits: teamObj.hits + 1,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: totalOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: { 
          ...teamObj, 
          score: teamObj.score + runsScored, 
          hits: teamObj.hits + 1,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'DOUBLE': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 3, 2: 4, 3: 4 },
        2,
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : runsScored;
      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        scoringRunnerIds,
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        hitsAllowedAdded: 1,
        outsRecorded: runnerOuts,
        scoredRunners: scoredRunnersDetail,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: 2
      });

      const resultText = rbiCount > 0 ? `二安(${rbiCount})` : '二安';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, { result: resultText, rbi: rbiCount, runs: 0, runnerMovements });
      paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

      const totalOuts = state.outs + runnerOuts;
      if (totalOuts >= 3) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, runsScored, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + runsScored,
            hits: teamObj.hits + 1,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: totalOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: { 
          ...teamObj, 
          score: teamObj.score + runsScored, 
          hits: teamObj.hits + 1,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'TRIPLE': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 4, 2: 4, 3: 4 },
        3,
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );

      const rbiCount = action.rbiOverride !== undefined ? action.rbiOverride : runsScored;
      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        scoringRunnerIds,
        batter?.id,
        rbiCount,
        false
      );

      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        hitsAllowedAdded: 1,
        outsRecorded: runnerOuts,
        scoredRunners: scoredRunnersDetail,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: 3
      });

      const resultText = rbiCount > 0 ? `三安(${rbiCount})` : '三安';
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, { result: resultText, rbi: rbiCount, runs: 0, runnerMovements });
      paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

      const totalOuts = state.outs + runnerOuts;
      if (totalOuts >= 3) {
        return {
          ...state,
          playByPlay: [...(state.playByPlay || []), paRecord],
          ...autoAdvanceHalfInning(state, runsScored, newLineup, undefined, nextIndex),
          [teamKey]: {
            ...teamObj,
            score: teamObj.score + runsScored,
            hits: teamObj.hits + 1,
            lineup: newLineup,
            bench: updatedBench,
            currentBatterIndex: nextIndex,
            inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : (
              (teamObj.inningScores[state.inning - 1] === null || teamObj.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(teamObj, state.inning, 0)
                : teamObj.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      return {
        ...state,
        outs: totalOuts,
        balls: 0,
        strikes: 0,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: { 
          ...teamObj, 
          score: teamObj.score + runsScored, 
          hits: teamObj.hits + 1,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: runsScored > 0 ? updateInningScore(teamObj, state.inning, runsScored) : teamObj.inningScores
        },
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'HOME_RUN': {
      const teamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = teamObj.currentBatterIndex;
      const batter = teamObj.lineup[curIndex];
      const nextIndex = teamObj.lineup.length > 0 ? (curIndex + 1) % teamObj.lineup.length : curIndex;

      const {
        runsScored: runnerRuns,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        teamObj,
        curIndex,
        batter,
        { 1: 4, 2: 4, 3: 4 },
        4,
        undefined,
        { fieldingPitcherId: fieldingTeam.pitcher?.id }
      );
      const runnersOnBase = runnerRuns;
      const runsScored = runnersOnBase + 1;

      const { lineup: updatedLineup, bench: updatedBench } = recordTeamScoring(
        teamObj,
        scoringRunnerIds,
        batter?.id,
        runsScored, // batter gets all runs as RBI
        true // batter scored +1 run!
      );

      const { updatedFieldingTeam } = applyPitchingPlayToTeam(state, fieldingTeam, {
        hitsAllowedAdded: 1,
        scoredRunners: scoredRunnersDetail,
        batterScored: true,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: 4
      });

      let animationType: 'homerun' | '2-run-homer' | '3-run-homer' | 'grand-slam' = 'homerun';
      if (runnersOnBase === 1) animationType = '2-run-homer';
      else if (runnersOnBase === 2) animationType = '3-run-homer';
      else if (runnersOnBase >= 3) animationType = 'grand-slam';

      const playerName = batter ? (batter.number ? `${batter.name} #${batter.number}` : batter.name) : (state.isTop ? '客隊打者' : '主隊打者');

      const resultText = `全壘打(${runsScored})`;
      const newLineup = [...updatedLineup];
      if (newLineup[curIndex]) {
        newLineup[curIndex] = {
          ...newLineup[curIndex],
          atBats: [...(newLineup[curIndex].atBats || []), resultText]
        };
      }

      const paRecord = createPlateAppearanceRecord(state, { result: resultText, rbi: runsScored, runs: 1, runnerMovements });
      paRecord.awayScore = state.isTop ? teamObj.score + runsScored : state.awayTeam.score;
      paRecord.homeScore = !state.isTop ? teamObj.score + runsScored : state.homeTeam.score;

      return {
        ...state,
        balls: 0,
        strikes: 0,
        bases: [false, false, false],
        baseRunners: [null, null, null],
        baseRunnerMeta: [null, null, null],
        playByPlay: [...(state.playByPlay || []), paRecord],
        currentPaEvents: [],
        [teamKey]: { 
          ...teamObj, 
          score: teamObj.score + runsScored, 
          hits: teamObj.hits + 1,
          lineup: newLineup,
          bench: updatedBench,
          currentBatterIndex: nextIndex,
          inningScores: updateInningScore(teamObj, state.inning, runsScored)
        },
        [fieldingTeamKey]: updatedFieldingTeam,
        animation: {
          type: animationType,
          playerName,
          teamName: teamObj.name || (state.isTop ? '客隊' : '主隊'),
          teamColor: teamObj.color || '#3b82f6',
          bases: [...state.bases] as [boolean, boolean, boolean],
          bubbleKey: 0
        }
      };
    }

    case 'WILD_PITCH': {
      const battingTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const battingTeam = state[battingTeamKey];
      const fieldingTeam = state[fieldingTeamKey];
      const curIndex = battingTeam.currentBatterIndex;
      const isPb = action.subType === 'PB';

      const {
        newBases,
        newRunners,
        newRunnerMeta,
        runsScored,
        runnerOuts,
        scoringRunnerIds,
        runnerMovements,
        scoredRunnersDetail
      } = resolveBasePlayRunners(
        state,
        battingTeam,
        curIndex,
        undefined,
        { 1: 2, 2: 3, 3: 4 },
        'out', // batter does not take a base on WP/PB/BK
        action.runnerOutcomes,
        { fieldingPitcherId: fieldingTeam.pitcher?.id, isPassedBall: isPb }
      );

      // Track in-PA events: WP, PB, or BK + runner movement summary
      const baseEventLabel = action.subType === 'BK' 
        ? '投手犯規 (BK)' 
        : isPb 
          ? '捕逸 (PB)' 
          : '暴投 (WP)';
      const eventLabel = runnerMovements.length > 0
        ? `${baseEventLabel}（${runnerMovements.map(formatRunnerMovementZh).join('、')}）`
        : baseEventLabel;
      const updatedPaEvents = [...(state.currentPaEvents || []), eventLabel];

      // Official baseball rules (Rule 9.12): WP and PB do NOT count as defensive fielding errors (E)
      // Official baseball rules (Rule 9.16(a)): PB runs are unearned; WP/BK runs are pitcher's responsibility
      const {
        updatedFieldingTeam,
        nextInningVirtualOuts,
        nextPitcherVirtualOuts
      } = applyPitchingPlayToTeam(state, fieldingTeam, {
        outsRecorded: runnerOuts,
        scoredRunners: scoredRunnersDetail,
        effectiveRunsCap: runsScored,
        playAdvanceForPb: isPb ? 0 : 1,
        isDirectErrorOrPbPlay: isPb
      });

      const { lineup: updatedLineup, bench: updatedBench } = runsScored > 0
        ? recordTeamScoring(
            battingTeam,
            scoringRunnerIds,
            undefined, // no batter RBI on wild pitch / passed ball / balk
            0,
            false
          )
        : { lineup: battingTeam.lineup, bench: battingTeam.bench };

      const totalOuts = state.outs + runnerOuts;
      if (totalOuts >= 3) {
        return {
          ...state,
          ...autoAdvanceHalfInning(state, runsScored, updatedLineup),
          [battingTeamKey]: {
            ...battingTeam,
            score: battingTeam.score + runsScored,
            lineup: updatedLineup,
            bench: updatedBench,
            inningScores: runsScored > 0 ? updateInningScore(battingTeam, state.inning, runsScored) : (
              (battingTeam.inningScores[state.inning - 1] === null || battingTeam.inningScores[state.inning - 1] === undefined)
                ? updateInningScore(battingTeam, state.inning, 0)
                : battingTeam.inningScores
            )
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }

      if (runsScored > 0) {
        return {
          ...state,
          outs: totalOuts,
          bases: newBases,
          baseRunners: newRunners,
          baseRunnerMeta: newRunnerMeta,
          inningVirtualOuts: nextInningVirtualOuts,
          pitcherVirtualOuts: nextPitcherVirtualOuts,
          currentPaEvents: updatedPaEvents,
          [battingTeamKey]: {
            ...battingTeam,
            score: battingTeam.score + runsScored,
            lineup: updatedLineup,
            bench: updatedBench,
            inningScores: updateInningScore(battingTeam, state.inning, runsScored)
          },
          [fieldingTeamKey]: updatedFieldingTeam
        };
      }
      
      return {
        ...state,
        outs: totalOuts,
        bases: newBases,
        baseRunners: newRunners,
        baseRunnerMeta: newRunnerMeta,
        inningVirtualOuts: nextInningVirtualOuts,
        pitcherVirtualOuts: nextPitcherVirtualOuts,
        currentPaEvents: updatedPaEvents,
        [fieldingTeamKey]: updatedFieldingTeam
      };
    }

    case 'EXIT_HR_ANIMATION':
      if (state.animation) {
        return { ...state, animation: { ...state.animation, isLocked: false, isExiting: true } };
      }
      return state;

    case 'LOCK_HR_ANIMATION':
      if (state.animation) {
        return { ...state, animation: { ...state.animation, isLocked: true } };
      }
      return state;

    case 'TRIGGER_HR_BUBBLE':
      if (state.animation) {
        return { ...state, animation: { ...state.animation, bubbleKey: (state.animation.bubbleKey || 0) + 1 } };
      }
      return state;

    case 'SET_ANIMATION':
      return { ...state, animation: action.animation };

    case 'NEXT_INNING': {
      const currentTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const currentTeamObj = state[currentTeamKey];
      const currentInningIdx = state.inning - 1;
      
      const newInningScores = [...currentTeamObj.inningScores];
      if (newInningScores[currentInningIdx] === null || newInningScores[currentInningIdx] === undefined) {
         newInningScores[currentInningIdx] = 0;
      }
      
      return { 
        ...state, 
        [currentTeamKey]: {
          ...currentTeamObj,
          inningScores: newInningScores
        },
        isTop: !state.isTop, 
        inning: state.isTop ? state.inning : state.inning + 1,
        balls: 0, strikes: 0, outs: 0, bases: [false, false, false], baseRunners: [null, null, null],
        baseRunnerMeta: [null, null, null],
        inningVirtualOuts: 0,
        pitcherVirtualOuts: 0,
        currentPaEvents: [],
        isTimerRunning: false,
        timer: state.initialTimer || 20
      };
    }

    case 'THREE_UP_THREE_DOWN': {
      const currentTeamKey = state.isTop ? 'awayTeam' : 'homeTeam';
      const fieldingTeamKey = state.isTop ? 'homeTeam' : 'awayTeam';
      const currentTeamObj = state[currentTeamKey];
      const fieldingTeamObj = state[fieldingTeamKey];
      const currentInningIdx = state.inning - 1;
      
      const newInningScores = [...currentTeamObj.inningScores];
      if (newInningScores[currentInningIdx] === null || newInningScores[currentInningIdx] === undefined) {
         newInningScores[currentInningIdx] = 0;
      }

      // Next batter advances by remaining outs to complete 3
      const remainingOuts = Math.max(1, 3 - state.outs);
      const nextIndex = currentTeamObj.lineup.length > 0 
        ? (currentTeamObj.currentBatterIndex + remainingOuts) % currentTeamObj.lineup.length
        : currentTeamObj.currentBatterIndex;

      const curPitcher = fieldingTeamObj.pitcher;
      const updatedPitcher = curPitcher ? {
        ...curPitcher,
        inningsPitched: formatOutsToIp(parseIpOuts(curPitcher.inningsPitched) + remainingOuts)
      } : curPitcher;
      
      return { 
        ...state, 
        [currentTeamKey]: {
          ...currentTeamObj,
          currentBatterIndex: nextIndex,
          inningScores: newInningScores
        },
        ...(updatedPitcher ? {
          [fieldingTeamKey]: {
            ...fieldingTeamObj,
            pitcher: updatedPitcher
          }
        } : {}),
        isTop: !state.isTop, 
        inning: state.isTop ? state.inning : state.inning + 1,
        balls: 0, strikes: 0, outs: 0, bases: [false, false, false], baseRunners: [null, null, null],
        baseRunnerMeta: [null, null, null],
        inningVirtualOuts: 0,
        pitcherVirtualOuts: 0,
        currentPaEvents: [],
        isTimerRunning: false,
        timer: state.initialTimer || 20
      };
    }

    case 'PREVIOUS_HALF_INNING':
      if (state.inning <= 1 && state.isTop) return state;
      return {
        ...state,
        isTop: !state.isTop,
        inning: !state.isTop ? state.inning : Math.max(1, state.inning - 1),
      };

    case 'NEXT_FULL_INNING':
      return {
        ...state,
        inning: state.inning + 1,
      };

    case 'PREVIOUS_FULL_INNING':
      return {
        ...state,
        inning: Math.max(1, state.inning - 1),
      };

    case 'SET_INNING':
       return { ...state, inning: action.value };

    case 'UPDATE_PLAYER': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const prevPlayer = state[teamKey][action.role as 'pitcher'];
      const updatedPlayer: Player = { 
        ...prevPlayer, 
        [action.field]: action.value 
      };
      if (action.role === 'pitcher') {
        if (action.field === 'stat') {
          const num = parseInt(String(action.value || '').replace(/[^0-9]/g, ''), 10);
          if (!isNaN(num)) updatedPlayer.pitchCount = num;
        } else if (action.field === 'pitchCount') {
          updatedPlayer.stat = String(action.value);
        }
      }
      return { 
        ...state, 
        [teamKey]: { 
          ...state[teamKey], 
          [action.role]: updatedPlayer
        } 
      };
    }

    case 'INCREMENT_PLAYER_STAT':
      if (action.role === 'pitcher') {
        const pitchingTeam = state.isTop ? 'homeTeam' : 'awayTeam';
        const curPitcher = state[pitchingTeam].pitcher;
        const currentPitches = getPitcherCount(curPitcher);
        const nextPitches = currentPitches + 1;
        return { 
          ...state, 
          [pitchingTeam]: { 
            ...state[pitchingTeam], 
            pitcher: { 
              ...curPitcher, 
              stat: String(nextPitches),
              pitchCount: nextPitches
            } 
          } 
        };
      }
      return state;

    case 'DECREMENT_PLAYER_STAT':
      if (action.role === 'pitcher') {
        const pitchingTeam = state.isTop ? 'homeTeam' : 'awayTeam';
        const curPitcher = state[pitchingTeam].pitcher;
        const currentPitches = getPitcherCount(curPitcher);
        const nextPitches = Math.max(0, currentPitches - 1);
        return { 
          ...state, 
          [pitchingTeam]: { 
            ...state[pitchingTeam], 
            pitcher: { 
              ...curPitcher, 
              stat: String(nextPitches),
              pitchCount: nextPitches
            } 
          } 
        };
      }
      return state;

    case 'SET_PITCH_COUNT': {
      const pitchingTeam = action.team ? (action.team === 'home' ? 'homeTeam' : 'awayTeam') : (state.isTop ? 'homeTeam' : 'awayTeam');
      const curPitcher = state[pitchingTeam].pitcher;
      const count = Math.max(0, action.value || 0);
      return {
        ...state,
        [pitchingTeam]: {
          ...state[pitchingTeam],
          pitcher: {
            ...curPitcher,
            stat: String(count),
            pitchCount: count
          }
        }
      };
    }

    case 'SUBSTITUTE_PITCHER': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const incomingPitcher = teamObj.bench[action.benchIndex];
      if (!incomingPitcher) return state;

      const opponentTeamKey = action.team === 'home' ? 'awayTeam' : 'homeTeam';
      const isPitchingNow = action.team === 'home' ? state.isTop : !state.isTop;
      const isMidAtBat = state.balls > 0 || state.strikes > 0;
      const outgoingPitcherBf = computeOutgoingPitcherBf(teamObj, state[opponentTeamKey], isPitchingNow, isMidAtBat);

      const outgoingPitcher: Player = {
        ...teamObj.pitcher,
        isStarter: !(teamObj.pitcherHistory && teamObj.pitcherHistory.length > 0),
        battersFaced: outgoingPitcherBf
      };

      const newHistory = [...(teamObj.pitcherHistory || []), outgoingPitcher];

      const newPitcher: Player = createFreshPitcher(incomingPitcher);

      let newLineup = [...teamObj.lineup];
      if (typeof action.lineupIndex === 'number' && action.lineupIndex >= 0 && newLineup[action.lineupIndex]) {
        const oldLineupPlayer = newLineup[action.lineupIndex];
        const prevPlayers = oldLineupPlayer.previousPlayers && oldLineupPlayer.previousPlayers.length > 0
          ? [...oldLineupPlayer.previousPlayers, { ...oldLineupPlayer, previousPlayers: undefined, isStarter: false }]
          : [{ ...oldLineupPlayer, previousPlayers: undefined, isStarter: true }];

        newLineup[action.lineupIndex] = {
          ...incomingPitcher,
          position: 'P',
          isStarter: false,
          previousPlayers: prevPlayers,
          atBats: []
        };
      }

      const newBench = [...teamObj.bench];
      newBench[action.benchIndex] = {
        ...outgoingPitcher,
        id: createUniqueId('b'),
        position: 'BN'
      };

      const subRecord = createSubstitutionRecord(state, {
        subType: 'pitcher_change',
        team: action.team === 'home' ? 'home' : 'away',
        teamName: teamObj.name || (action.team === 'home' ? '主隊' : '客隊'),
        outgoingName: teamObj.pitcher?.name || '---',
        outgoingNumber: teamObj.pitcher?.number || '--',
        incomingName: incomingPitcher.name || '---',
        incomingNumber: incomingPitcher.number || '--',
        orderIndex: typeof action.lineupIndex === 'number' && action.lineupIndex >= 0 ? action.lineupIndex + 1 : undefined,
        position: 'P'
      });

      const dedupedTeam = deduplicateTeamPlayers({
        ...teamObj,
        pitcher: newPitcher,
        pitcherHistory: newHistory,
        bench: newBench,
        lineup: newLineup
      });

      const oldOutgoingId = outgoingPitcher.id;
      const newOutgoingId = dedupedTeam.pitcherHistory?.[dedupedTeam.pitcherHistory.length - 1]?.id;
      const updatedBaseRunnerMeta = (oldOutgoingId && newOutgoingId && oldOutgoingId !== newOutgoingId && state.baseRunnerMeta)
        ? state.baseRunnerMeta.map(m => (m && m.pitcherId === oldOutgoingId ? { ...m, pitcherId: newOutgoingId } : m)) as [RunnerBaseMeta | null, RunnerBaseMeta | null, RunnerBaseMeta | null]
        : state.baseRunnerMeta;

      return {
        ...state,
        ...(isPitchingNow ? { pitcherVirtualOuts: state.outs } : {}),
        ...(updatedBaseRunnerMeta ? { baseRunnerMeta: updatedBaseRunnerMeta } : {}),
        playByPlay: [...(state.playByPlay || []), subRecord],
        [teamKey]: dedupedTeam
      };
    }

    case 'UPDATE_TEAM': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newSettingsVer = (state.meta.settingsVersion || 0) + 1;
      if ('data' in action && (action as any).data) {
        const merged = { ...state[teamKey], ...(action as any).data };
        return { 
          ...state, 
          [teamKey]: sanitizeTeamRHE(merged),
          meta: { ...state.meta, settingsVersion: newSettingsVer }
        };
      }
      if (action.field) {
        if (action.field === 'pitcher' && action.value) {
          const cur = state[teamKey].pitcher;
          const opponentTeamKey = action.team === 'home' ? 'awayTeam' : 'homeTeam';
          const isPitchingNow = action.team === 'home' ? state.isTop : !state.isTop;
          const isMidAtBat = state.balls > 0 || state.strikes > 0;
          const isPitcherChanged = Boolean(
            cur && cur.name && (
              (cur.id && action.value.id && cur.id !== action.value.id) ||
              (cur.name !== action.value.name)
            )
          );
          const outgoingPitcherBf = isPitcherChanged
            ? computeOutgoingPitcherBf(state[teamKey], state[opponentTeamKey], isPitchingNow, isMidAtBat)
            : 0;
          const newHistory = isPitcherChanged
            ? [...(state[teamKey].pitcherHistory || []), {
                ...cur,
                isStarter: !(state[teamKey].pitcherHistory && state[teamKey].pitcherHistory.length > 0),
                battersFaced: outgoingPitcherBf
              }]
            : (state[teamKey].pitcherHistory || []);
          const nextPitcher = isPitcherChanged ? createFreshPitcher(action.value) : action.value;
          const nextPlayByPlay = isPitcherChanged && hasGameActivity(state)
            ? [
                ...(state.playByPlay || []),
                createSubstitutionRecord(state, {
                  subType: 'pitcher_change',
                  team: action.team === 'home' ? 'home' : 'away',
                  teamName: state[teamKey].name || (action.team === 'home' ? '主隊' : '客隊'),
                  outgoingName: cur.name || '---',
                  outgoingNumber: cur.number || '--',
                  incomingName: action.value.name || '---',
                  incomingNumber: action.value.number || '--',
                  position: 'P'
                })
              ]
            : state.playByPlay;
          return {
            ...state,
            ...(isPitcherChanged && isPitchingNow ? { pitcherVirtualOuts: state.outs } : {}),
            playByPlay: nextPlayByPlay,
            [teamKey]: {
              ...state[teamKey],
              pitcher: nextPitcher,
              pitcherHistory: newHistory
            },
            meta: { ...state.meta, settingsVersion: newSettingsVer }
          };
        }
        return { 
          ...state, 
          [teamKey]: sanitizeTeamRHE({ ...state[teamKey], [action.field]: action.value }),
          meta: { ...state.meta, settingsVersion: newSettingsVer }
        };
      }
      return state;
    }

    case 'APPLY_TEAM_CONFIG': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const prevTeam = state[teamKey];
      const newConfig = { ...action.config };
      if (newConfig.pitcher) {
        const count = getPitcherCount(newConfig.pitcher);
        newConfig.pitcher = {
          ...newConfig.pitcher,
          pitchCount: count,
          stat: String(count)
        };
      }
      if (newConfig.lineup && newConfig.lineup.length > 0 && newConfig.currentBatterIndex !== undefined && newConfig.currentBatterIndex >= newConfig.lineup.length) {
        newConfig.currentBatterIndex = newConfig.lineup.length - 1;
      }

      let addedSubRecords: PlateAppearanceRecord[] = [];
      if (hasGameActivity(state)) {
        // Detect pitcher change made via TeamEditor
        if (
          newConfig.pitcher &&
          prevTeam.pitcher &&
          newConfig.pitcher.name &&
          prevTeam.pitcher.name &&
          (newConfig.pitcher.name !== prevTeam.pitcher.name || newConfig.pitcher.number !== prevTeam.pitcher.number)
        ) {
          addedSubRecords.push(
            createSubstitutionRecord(state, {
              subType: 'pitcher_change',
              team: action.team === 'home' ? 'home' : 'away',
              teamName: newConfig.name || prevTeam.name || (action.team === 'home' ? '主隊' : '客隊'),
              outgoingName: prevTeam.pitcher.name || '---',
              outgoingNumber: prevTeam.pitcher.number || '--',
              incomingName: newConfig.pitcher.name || '---',
              incomingNumber: newConfig.pitcher.number || '--',
              position: 'P'
            })
          );
        }

        // Detect bench -> lineup substitutions & defensive position changes made via TeamEditor
        if (newConfig.lineup) {
          const prevBenchIds = new Set(prevTeam.bench.map(bp => bp.id));
          const newLineupIds = new Set(newConfig.lineup.map(lp => lp.id));
          const prevLineupById = new Map(prevTeam.lineup.map(lp => [lp.id, lp]));
          const nextLineupCopy = [...newConfig.lineup];
          let didAttachPrevious = false;
          newConfig.lineup.forEach((newPlayer, idx) => {
            const oldPlayer = prevTeam.lineup[idx];
            if (oldPlayer && oldPlayer.id !== newPlayer.id && prevBenchIds.has(newPlayer.id) && !newLineupIds.has(oldPlayer.id)) {
              const incomingPos = newPlayer.position || ((action.team === 'home' ? state.isTop : !state.isTop) ? (oldPlayer.position || undefined) : 'PH');
              if (!newPlayer.previousPlayers || newPlayer.previousPlayers.length === 0) {
                const prevPlayers = oldPlayer.previousPlayers && oldPlayer.previousPlayers.length > 0
                  ? [...oldPlayer.previousPlayers, { ...oldPlayer, previousPlayers: undefined, isStarter: false }]
                  : [{ ...oldPlayer, previousPlayers: undefined, isStarter: true }];
                nextLineupCopy[idx] = { ...newPlayer, previousPlayers: prevPlayers, isStarter: false };
                didAttachPrevious = true;
              }
              addedSubRecords.push(
                createSubstitutionRecord(state, {
                  subType: 'pinch_hit',
                  team: action.team === 'home' ? 'home' : 'away',
                  teamName: newConfig.name || prevTeam.name || (action.team === 'home' ? '主隊' : '客隊'),
                  playerId: newPlayer.id,
                  outgoingName: oldPlayer.name || '---',
                  outgoingNumber: oldPlayer.number || '--',
                  incomingName: newPlayer.name || '---',
                  incomingNumber: newPlayer.number || '--',
                  orderIndex: idx + 1,
                  previousPosition: oldPlayer.position || undefined,
                  position: incomingPos
                })
              );
              return;
            }

            const samePlayerPrev = prevLineupById.get(newPlayer.id);
            if (samePlayerPrev) {
              const prevPos = (samePlayerPrev.position || '').trim();
              const nextPos = (newPlayer.position || '').trim();
              if (prevPos !== nextPos) {
                addedSubRecords.push(
                  createSubstitutionRecord(state, {
                    subType: 'position_change',
                    team: action.team === 'home' ? 'home' : 'away',
                    teamName: newConfig.name || prevTeam.name || (action.team === 'home' ? '主隊' : '客隊'),
                    playerId: newPlayer.id,
                    outgoingName: newPlayer.name || samePlayerPrev.name || '---',
                    outgoingNumber: newPlayer.number || samePlayerPrev.number || '--',
                    incomingName: newPlayer.name || samePlayerPrev.name || '---',
                    incomingNumber: newPlayer.number || samePlayerPrev.number || '--',
                    orderIndex: idx + 1,
                    previousPosition: prevPos || undefined,
                    position: nextPos || undefined
                  })
                );
              }
            }
          });
          if (didAttachPrevious) {
            newConfig.lineup = nextLineupCopy;
          }
        }
      }

      const isPitcherChanged = Boolean(
        newConfig.pitcher &&
        prevTeam.pitcher &&
        prevTeam.pitcher.name &&
        newConfig.pitcher.name &&
        (
          (newConfig.pitcher.id && prevTeam.pitcher.id && newConfig.pitcher.id !== prevTeam.pitcher.id) ||
          (newConfig.pitcher.name !== prevTeam.pitcher.name && (newConfig.pitcher.number || '') !== (prevTeam.pitcher.number || ''))
        )
      );
      const isPitchingNow = action.team === 'home' ? state.isTop : !state.isTop;
      const opponentTeamKey = action.team === 'home' ? 'awayTeam' : 'homeTeam';
      const isMidAtBat = state.balls > 0 || state.strikes > 0;
      const nextPitcherHistory = isPitcherChanged
        ? [...(prevTeam.pitcherHistory || []), {
            ...prevTeam.pitcher,
            isStarter: !(prevTeam.pitcherHistory && prevTeam.pitcherHistory.length > 0),
            battersFaced: computeOutgoingPitcherBf(prevTeam, state[opponentTeamKey], isPitchingNow, isMidAtBat)
          }]
        : prevTeam.pitcherHistory;
      if (isPitcherChanged && newConfig.pitcher) {
        newConfig.pitcher = createFreshPitcher(newConfig.pitcher);
      }

      // Preserve live game RHE / inningScores / pitcherHistory / currentBatterIndex so stale roster drafts never resurrect old game stats
      const {
        score: _ignoredScore,
        hits: _ignoredHits,
        errors: _ignoredErrors,
        inningScores: _ignoredInningScores,
        pitcherHistory: _ignoredPitcherHistory,
        currentBatterIndex: _ignoredBatterIdx,
        ...safeConfig
      } = newConfig;

      return { 
        ...state, 
        ...(isPitcherChanged && isPitchingNow ? { pitcherVirtualOuts: state.outs } : {}),
        playByPlay: addedSubRecords.length > 0 ? appendSubstitutionRecords(state.playByPlay, addedSubRecords, state.inning, state.isTop) : state.playByPlay,
        [teamKey]: deduplicateTeamPlayers({
          ...prevTeam,
          ...safeConfig,
          pitcherHistory: nextPitcherHistory
        }),
        meta: { ...state.meta, settingsVersion: (state.meta.settingsVersion || 0) + 1 }
      };
    }

    case 'UPDATE_PITCH':
      return { ...state, currentPitch: { ...state.currentPitch, [action.field]: action.value } };
    
    case 'UPDATE_META':
      return { 
        ...state, 
        meta: { 
          ...state.meta, 
          [action.field]: action.value,
          settingsVersion: (state.meta.settingsVersion || 0) + 1
        } 
      };

    case 'SET_TIMER':
      return { ...state, timer: action.value, initialTimer: action.value };
    
    case 'TOGGLE_TIMER':
      return { ...state, isTimerRunning: !state.isTimerRunning };
      
    case 'RESET_TIMER':
      return { ...state, timer: state.initialTimer, isTimerRunning: false };
    
    case 'DECREMENT_TIMER':
      return { ...state, timer: Math.max(0, state.timer - 1) };

    case 'TOGGLE_VISIBILITY':
      return { ...state, [action.field]: !state[action.field] };

    case 'SET_VISIBILITY':
      return { ...state, [action.field]: action.value };

    case 'NEXT_BATTER': {
      const isTop = state.isTop;
      const tKey = isTop ? 'awayTeam' : 'homeTeam';
      const teamObj = state[tKey];
      if (teamObj.lineup.length === 0) return state;

      const nextIndex = (teamObj.currentBatterIndex + 1) % teamObj.lineup.length;

      return {
        ...state,
        [tKey]: { ...teamObj, currentBatterIndex: nextIndex }
      };
    }

    case 'PREVIOUS_BATTER': {
      const isTop = state.isTop;
      const tKey = isTop ? 'awayTeam' : 'homeTeam';
      const teamObj = state[tKey];
      if (teamObj.lineup.length === 0) return state;

      const prevIndex = (teamObj.currentBatterIndex - 1 + teamObj.lineup.length) % teamObj.lineup.length;

      return {
        ...state,
        [tKey]: { ...teamObj, currentBatterIndex: prevIndex }
      };
    }

    case 'SET_BATTER': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const teamObj = state[tKey];
      if (!teamObj.lineup[action.index]) return state;

      return {
        ...state,
        [tKey]: { ...teamObj, currentBatterIndex: action.index }
      };
    }

    case 'ADD_PLAYER_TO_LINEUP': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newPlayer: Player = { id: generateId(), name: 'NAME', number: '00', stat: '.000', position: 'DH' };
      return {
        ...state,
        [tKey]: { ...state[tKey], lineup: [...state[tKey].lineup, newPlayer] }
      };
    }

    case 'UPDATE_LINEUP_PLAYER': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newLineup = [...state[tKey].lineup];
      let nextPlayByPlay = state.playByPlay;
      if (newLineup[action.index]) {
        const prevPlayer = newLineup[action.index];
        let val = action.value;
        if (action.field === 'position' && typeof val === 'string') {
          if (val.trim() === '代打' || val.trim().toLowerCase() === 'ph') val = 'PH';
          else if (val.trim() === '代跑' || val.trim().toLowerCase() === 'pr') val = 'PR';
        }
        newLineup[action.index] = { ...prevPlayer, [action.field]: val };
        if (action.field === 'position' && hasGameActivity(state)) {
          const prevPos = (prevPlayer.position || '').trim();
          const nextPos = String(val || '').trim();
          if (prevPos !== nextPos) {
            nextPlayByPlay = appendSubstitutionRecords(
              state.playByPlay,
              [
                createSubstitutionRecord(state, {
                  subType: 'position_change',
                  team: action.team === 'home' ? 'home' : 'away',
                  teamName: state[tKey].name || (action.team === 'home' ? '主隊' : '客隊'),
                  playerId: prevPlayer.id,
                  outgoingName: prevPlayer.name || '---',
                  outgoingNumber: prevPlayer.number || '--',
                  incomingName: prevPlayer.name || '---',
                  incomingNumber: prevPlayer.number || '--',
                  orderIndex: action.index + 1,
                  previousPosition: prevPos || undefined,
                  position: nextPos || undefined
                })
              ],
              state.inning,
              state.isTop
            );
          }
        }
      }
      return {
        ...state,
        playByPlay: nextPlayByPlay,
        [tKey]: { ...state[tKey], lineup: newLineup }
      };
    }

    case 'REMOVE_PLAYER_FROM_LINEUP': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newLineup = state[tKey].lineup.filter((_, i) => i !== action.index);
      return {
        ...state,
        [tKey]: { ...state[tKey], lineup: newLineup }
      };
    }

    case 'MOVE_TO_BENCH': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const player = state[tKey].lineup[action.index];
      if (!player) return state;
      const newLineup = state[tKey].lineup.filter((_, i) => i !== action.index);
      const newBench = [...state[tKey].bench, player];
      return {
        ...state,
        [tKey]: { ...state[tKey], lineup: newLineup, bench: newBench }
      };
    }

    case 'MOVE_TO_LINEUP': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const player = state[tKey].bench[action.index];
      if (!player) return state;
      const newBench = state[tKey].bench.filter((_, i) => i !== action.index);
      const isTeamDefending = action.team === 'home' ? state.isTop : !state.isTop;
      const incomingPosition = isTeamDefending ? (player.position || '') : 'PH';
      const newLineup = [...state[tKey].lineup, { ...player, position: incomingPosition }];
      const nextPbp = hasGameActivity(state)
        ? [
            ...(state.playByPlay || []),
            createSubstitutionRecord(state, {
              subType: 'lineup_sub',
              team: action.team === 'home' ? 'home' : 'away',
              teamName: state[tKey].name || (action.team === 'home' ? '主隊' : '客隊'),
              outgoingName: '',
              outgoingNumber: '',
              incomingName: player.name || '---',
              incomingNumber: player.number || '--',
              orderIndex: newLineup.length,
              position: incomingPosition || undefined
            })
          ]
        : state.playByPlay;
      return {
        ...state,
        playByPlay: nextPbp,
        [tKey]: { ...state[tKey], lineup: newLineup, bench: newBench }
      };
    }

    case 'REORDER_LINEUP': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newLineup = [...state[tKey].lineup];
      const [removed] = newLineup.splice(action.startIndex, 1);
      newLineup.splice(action.endIndex, 0, removed);
      return {
        ...state,
        [tKey]: { ...state[tKey], lineup: newLineup }
      };
    }

    case 'REORDER_BENCH': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newBench = [...state[tKey].bench];
      const [removed] = newBench.splice(action.startIndex, 1);
      newBench.splice(action.endIndex, 0, removed);
      return {
        ...state,
        [tKey]: { ...state[tKey], bench: newBench }
      };
    }

    case 'ADD_PLAYER_TO_BENCH': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newPlayer: Player = {
        id: createUniqueId('b'),
        name: action.player?.name || `Bench ${state[tKey].bench.length + 1}`,
        number: action.player?.number || '00',
        stat: action.player?.stat || '.000',
        position: action.player?.position || 'BN'
      };
      return {
        ...state,
        [tKey]: {
          ...state[tKey],
          bench: [...state[tKey].bench, newPlayer]
        }
      };
    }

    case 'UPDATE_BENCH_PLAYER': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newBench = [...state[tKey].bench];
      if (newBench[action.index]) {
        newBench[action.index] = { ...newBench[action.index], [action.field]: action.value };
      }
      return {
        ...state,
        [tKey]: { ...state[tKey], bench: newBench }
      };
    }

    case 'REMOVE_PLAYER_FROM_BENCH': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newBench = state[tKey].bench.filter((_, i) => i !== action.index);
      return {
        ...state,
        [tKey]: { ...state[tKey], bench: newBench }
      };
    }

    case 'SWAP_LINEUP_BENCH': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const lineupPlayer = state[tKey].lineup[action.lineupIndex];
      const benchPlayer = state[tKey].bench[action.benchIndex];
      if (!lineupPlayer || !benchPlayer) return state;

      const newLineup = [...state[tKey].lineup];
      const newBench = [...state[tKey].bench];
      
      // Preserve original player / previous players history for this batting order slot
      const prevPlayers = lineupPlayer.previousPlayers && lineupPlayer.previousPlayers.length > 0
        ? [...lineupPlayer.previousPlayers, { ...lineupPlayer, previousPlayers: undefined, isStarter: false }]
        : [{ ...lineupPlayer, previousPlayers: undefined, isStarter: true }];

      // 進攻時換代打自動改成 PH；守備時換人維持原守位
      const isTeamDefending = action.team === 'home' ? state.isTop : !state.isTop;
      const incomingPosition = isTeamDefending ? (lineupPlayer.position || '') : 'PH';
      const substitutedPlayer: Player = { 
        ...benchPlayer, 
        position: incomingPosition,
        isStarter: false,
        previousPlayers: prevPlayers
      };

      newLineup[action.lineupIndex] = substitutedPlayer;
      newBench[action.benchIndex] = { ...lineupPlayer, position: 'BN', previousPlayers: undefined };

      const subRecord = createSubstitutionRecord(state, {
        subType: 'pinch_hit',
        team: action.team === 'home' ? 'home' : 'away',
        teamName: state[tKey].name || (action.team === 'home' ? '主隊' : '客隊'),
        outgoingName: lineupPlayer.name || '---',
        outgoingNumber: lineupPlayer.number || '--',
        incomingName: benchPlayer.name || '---',
        incomingNumber: benchPlayer.number || '--',
        orderIndex: action.lineupIndex + 1,
        previousPosition: lineupPlayer.position || undefined,
        position: incomingPosition || undefined
      });

      const isBattingTeam = (action.team === 'away' && state.isTop) || (action.team === 'home' && !state.isTop);
      const updatedBaseRunners = isBattingTeam && state.baseRunners
        ? state.baseRunners.map(id => (id === lineupPlayer.id ? benchPlayer.id : id)) as [string | null, string | null, string | null]
        : state.baseRunners;

      return {
        ...state,
        baseRunners: updatedBaseRunners,
        playByPlay: [...(state.playByPlay || []), subRecord],
        [tKey]: { ...state[tKey], lineup: newLineup, bench: newBench }
      };
    }

    case 'SWAP_PLAYERS': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const { list1, index1, list2, index2 } = action;
      if (list1 === list2 && index1 === index2) return state;

      // Cross-list swap (lineup <-> bench): preserve full pinch-hit history & play-by-play
      if (list1 !== list2) {
        const lineupIndex = list1 === 'lineup' ? index1 : index2;
        const benchIndex = list1 === 'bench' ? index1 : index2;
        const lineupPlayer = state[tKey].lineup[lineupIndex];
        const benchPlayer = state[tKey].bench[benchIndex];
        if (!lineupPlayer || !benchPlayer) return state;

        const newLineup = [...state[tKey].lineup];
        const newBench = [...state[tKey].bench];

        const prevPlayers = lineupPlayer.previousPlayers && lineupPlayer.previousPlayers.length > 0
          ? [...lineupPlayer.previousPlayers, { ...lineupPlayer, previousPlayers: undefined, isStarter: false }]
          : [{ ...lineupPlayer, previousPlayers: undefined, isStarter: true }];

        const isTeamDefending = action.team === 'home' ? state.isTop : !state.isTop;
        const incomingPosition = isTeamDefending ? (lineupPlayer.position || '') : 'PH';

        newLineup[lineupIndex] = {
          ...benchPlayer,
          position: incomingPosition,
          isStarter: false,
          previousPlayers: prevPlayers
        };
        newBench[benchIndex] = { ...lineupPlayer, position: 'BN', previousPlayers: undefined };

        const subRecord = createSubstitutionRecord(state, {
          subType: 'pinch_hit',
          team: action.team === 'home' ? 'home' : 'away',
          teamName: state[tKey].name || (action.team === 'home' ? '主隊' : '客隊'),
          outgoingName: lineupPlayer.name || '---',
          outgoingNumber: lineupPlayer.number || '--',
          incomingName: benchPlayer.name || '---',
          incomingNumber: benchPlayer.number || '--',
          orderIndex: lineupIndex + 1,
          previousPosition: lineupPlayer.position || undefined,
          position: incomingPosition || undefined
        });

        const isBattingTeam = (action.team === 'away' && state.isTop) || (action.team === 'home' && !state.isTop);
        const updatedBaseRunners = isBattingTeam && state.baseRunners
          ? state.baseRunners.map(id => (id === lineupPlayer.id ? benchPlayer.id : id)) as [string | null, string | null, string | null]
          : state.baseRunners;

        return {
          ...state,
          baseRunners: updatedBaseRunners,
          playByPlay: hasGameActivity(state) ? [...(state.playByPlay || []), subRecord] : state.playByPlay,
          [tKey]: { ...state[tKey], lineup: newLineup, bench: newBench }
        };
      }

      // Same-list swap (lineup <-> lineup or bench <-> bench)
      const targetArr = [...state[tKey][list1]];
      if (!targetArr[index1] || !targetArr[index2]) return state;
      const temp = targetArr[index1];
      targetArr[index1] = targetArr[index2];
      targetArr[index2] = temp;

      return {
        ...state,
        [tKey]: { ...state[tKey], [list1]: targetArr }
      };
    }

    case 'SWAP_POSITIONS': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const { list1, index1, list2, index2 } = action;
      if (list1 === list2 && index1 === index2) return state;

      const newLineup = [...state[tKey].lineup];
      const newBench = [...state[tKey].bench];
      const arr1 = list1 === 'lineup' ? newLineup : newBench;
      const arr2 = list2 === 'lineup' ? newLineup : newBench;
      if (!arr1[index1] || !arr2[index2]) return state;

      const p1 = arr1[index1];
      const p2 = arr2[index2];
      const pos1 = p1.position;
      const pos2 = p2.position;
      arr1[index1] = { ...p1, position: pos2 };
      arr2[index2] = { ...p2, position: pos1 };

      const posRecords: PlateAppearanceRecord[] = [];
      if (hasGameActivity(state) && (pos1 || '').trim() !== (pos2 || '').trim()) {
        const teamLabel = state[tKey].name || (action.team === 'home' ? '主隊' : '客隊');
        if (list1 === 'lineup') {
          posRecords.push(
            createSubstitutionRecord(state, {
              subType: 'position_change',
              team: action.team === 'home' ? 'home' : 'away',
              teamName: teamLabel,
              playerId: p1.id,
              outgoingName: p1.name || '---',
              outgoingNumber: p1.number || '--',
              incomingName: p1.name || '---',
              incomingNumber: p1.number || '--',
              orderIndex: index1 + 1,
              previousPosition: (pos1 || '').trim() || undefined,
              position: (pos2 || '').trim() || undefined
            })
          );
        }
        if (list2 === 'lineup') {
          posRecords.push(
            createSubstitutionRecord(state, {
              subType: 'position_change',
              team: action.team === 'home' ? 'home' : 'away',
              teamName: teamLabel,
              playerId: p2.id,
              outgoingName: p2.name || '---',
              outgoingNumber: p2.number || '--',
              incomingName: p2.name || '---',
              incomingNumber: p2.number || '--',
              orderIndex: index2 + 1,
              previousPosition: (pos2 || '').trim() || undefined,
              position: (pos1 || '').trim() || undefined
            })
          );
        }
      }

      return {
        ...state,
        playByPlay: posRecords.length > 0 ? appendSubstitutionRecords(state.playByPlay, posRecords, state.inning, state.isTop) : state.playByPlay,
        [tKey]: { ...state[tKey], lineup: newLineup, bench: newBench }
      };
    }

    case 'SET_INNING_SCORE': {
      const tKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const newInningScores = [...state[tKey].inningScores];
      while (newInningScores.length <= action.inningIndex) {
        newInningScores.push(null);
      }
      const safeScore = typeof action.score === 'number' ? clampNonNegativeInt(action.score, 0) : action.score;
      newInningScores[action.inningIndex] = safeScore;
      const cleanedScores = sanitizeInningScores(newInningScores);
      const totalScore = cleanedScores.reduce<number>((sum, val) => sum + (val || 0), 0);
      return {
        ...state,
        [tKey]: {
          ...state[tKey],
          score: totalScore,
          inningScores: cleanedScores
        }
      };
    }

    case 'RECORD_AT_BAT': {
      const teamKey = (action.team ? (action.team === 'home' ? 'homeTeam' : 'awayTeam') : (state.isTop ? 'awayTeam' : 'homeTeam'));
      const teamObj = state[teamKey];
      const pIdx = action.playerIndex !== undefined ? action.playerIndex : teamObj.currentBatterIndex;
      const newLineup = [...teamObj.lineup];
      let paRecord: PlateAppearanceRecord | null = null;
      if (newLineup[pIdx]) {
        const curPlayer = newLineup[pIdx];
        let rbi = action.rbi;
        let runs = action.runs;
        if (rbi === undefined) {
          const m = action.result.match(/[\(（]\s*(\d+)\s*[\)）]/);
          if (m) {
            rbi = parseInt(m[1], 10);
          } else if (action.result.includes('全壘打') || action.result.includes('HR')) {
            rbi = 1;
          }
        }
        if (runs === undefined && (action.result.includes('全壘打') || action.result.includes('HR'))) {
          runs = 1;
        }
        newLineup[pIdx] = {
          ...curPlayer,
          atBats: [...(curPlayer.atBats || []), action.result],
          rbi: (curPlayer.rbi || 0) + (rbi || 0),
          runs: (curPlayer.runs || 0) + (runs || 0)
        };

        paRecord = createPlateAppearanceRecord(state, {
          result: action.result,
          rbi: rbi || 0,
          runs: runs || 0,
          targetTeam: action.team,
          targetPlayerIndex: pIdx
        });
        if (action.result === '三振' || action.result.includes('三振')) {
          paRecord.strikes = 3;
        } else if (action.result === '四壞' || action.result.startsWith('四壞') || action.result === '四球' || action.result.startsWith('四球') || action.result === '敬遠') {
          paRecord.balls = 4;
        }
      }
      return {
        ...state,
        [teamKey]: {
          ...teamObj,
          lineup: newLineup
        },
        playByPlay: paRecord ? [...(state.playByPlay || []), paRecord] : state.playByPlay,
        currentPaEvents: []
      };
    }

    case 'ADJUST_PLAYER_SCORE': {
      const teamKey = action.team === 'home' ? 'homeTeam' : 'awayTeam';
      const teamObj = state[teamKey];
      const newLineup = [...teamObj.lineup];
      if (newLineup[action.index]) {
        const p = newLineup[action.index];
        const curVal = p[action.field] || 0;
        newLineup[action.index] = {
          ...p,
          [action.field]: Math.max(0, curVal + action.amount)
        };
      }
      return {
        ...state,
        [teamKey]: {
          ...teamObj,
          lineup: newLineup
        }
      };
    }

    case 'CLEAR_ALL_AT_BATS': {
      return {
        ...state,
        awayTeam: {
          ...state.awayTeam,
          lineup: state.awayTeam.lineup.map(p => ({ ...p, atBats: [] })),
          bench: state.awayTeam.bench.map(p => ({ ...p, atBats: [] }))
        },
        homeTeam: {
          ...state.homeTeam,
          lineup: state.homeTeam.lineup.map(p => ({ ...p, atBats: [] })),
          bench: state.homeTeam.bench.map(p => ({ ...p, atBats: [] }))
        },
        playByPlay: [],
        currentPaEvents: []
      };
    }

    case 'SET_DISPLAY_MODE':
      return { ...state, displayMode: action.mode };
      
    case 'TOGGLE_DISPLAY_MODE': {
      const modes: ('default' | 'lineup' | 'rhe' | 'broadcast')[] = ['default', 'lineup', 'rhe', 'broadcast'];
      const currentIndex = modes.indexOf(state.displayMode);
      const nextMode = modes[(currentIndex + 1) % modes.length];
      return { ...state, displayMode: nextMode };
    }

    case 'TOGGLE_LINEUP_MODE':
      return { ...state, displayMode: state.displayMode === 'lineup' ? 'default' : 'lineup' };
      
    case 'TOGGLE_RHE_MODE':
      return { ...state, displayMode: state.displayMode === 'rhe' ? 'default' : 'rhe' };
      
    case 'TOGGLE_BROADCAST_MODE':
      return { ...state, displayMode: state.displayMode === 'broadcast' ? 'default' : 'broadcast' };
      
    case 'TOGGLE_ADJUSTMENT_MODE':
      return { 
        ...state, 
        isAdjustmentMode: !state.isAdjustmentMode,
        displayMode: !state.isAdjustmentMode ? 'broadcast' : state.displayMode
      };
      
    case 'FULL_RESET': {
      const resetBase: GameState = JSON.parse(JSON.stringify(INITIAL_STATE));
      return deduplicateGameStatePlayers({
        ...resetBase,
        awayTeam: cloneTeamWithFreshIds(INITIAL_STATE.awayTeam),
        homeTeam: cloneTeamWithFreshIds(INITIAL_STATE.homeTeam),
      });
    }
      
    case 'APPLY_SCORESHEET_SNAPSHOT':
      return deduplicateGameStatePlayers(applyScoresheetSnapshot(state, action.snapshot));

    case 'REPLACE_STATE':
      if (action.state) {
        return deduplicateGameStatePlayers({
          ...INITIAL_STATE,
          ...action.state,
          awayTeam: action.state.awayTeam ? sanitizeTeamRHE(action.state.awayTeam) : INITIAL_STATE.awayTeam,
          homeTeam: action.state.homeTeam ? sanitizeTeamRHE(action.state.homeTeam) : INITIAL_STATE.homeTeam,
          playByPlay: action.state.playByPlay ?? state.playByPlay ?? [],
          currentPaEvents: action.state.currentPaEvents ?? state.currentPaEvents ?? [],
          pitcher: action.state.pitcher ?? INITIAL_STATE.pitcher,
          currentPitch: action.state.currentPitch ?? INITIAL_STATE.currentPitch,
          timer: action.state.timer ?? INITIAL_STATE.timer,
          initialTimer: action.state.initialTimer ?? INITIAL_STATE.initialTimer,
          isTimerRunning: action.state.isTimerRunning ?? INITIAL_STATE.isTimerRunning,
          showCount: false,
          showTimer: action.state.showTimer ?? INITIAL_STATE.showTimer,
          showBatterInfo: action.state.showBatterInfo ?? INITIAL_STATE.showBatterInfo,
          showPitcherInfo: action.state.showPitcherInfo ?? INITIAL_STATE.showPitcherInfo,
          showPitchInfo: action.state.showPitchInfo ?? INITIAL_STATE.showPitchInfo,
          showPlayerStat: false,
          displayMode: action.state.displayMode ?? state.displayMode,
          animation: action.state.animation ?? INITIAL_STATE.animation,
          meta: {
            ...INITIAL_STATE.meta,
            ...(action.state.meta || {})
          }
        });
      }
      return state;

    case 'ADD_PLAY_BY_PLAY_RECORD':
      return {
        ...state,
        playByPlay: [...(state.playByPlay || []), action.record]
      };

    case 'DELETE_PLAY_BY_PLAY_RECORD':
      return {
        ...state,
        playByPlay: (state.playByPlay || []).filter(r => r.id !== action.id)
      };

    case 'CLEAR_PLAY_BY_PLAY':
      return {
        ...state,
        playByPlay: [],
        currentPaEvents: []
      };

    default:
      return state;
  }
}
