import { Player } from '../types';

export interface BatterDisplayStats {
  pa: number;
  ab: number;
  h: number;
  hr: number;
  r: number;
  rbi: number;
  bb: number;
  so: number;
  avg: string;
  ops: string;
  atBats: string[];
}

export interface PitcherDisplayStats {
  games: number;
  gamesStarted: number;
  ip: string;
  wins: number;
  losses: number;
  era: string;
  whip: string;
  so: number;
}

const isWalkResult = (ab: string) =>
  ab.includes('四壞') || ab.includes('四球') || ab.includes('觸身') || ab.includes('敬遠') ||
  ab.includes('保送') || ab.includes('BB') || ab.includes('HBP') || ab.includes('IBB');

const isSacFlyResult = (ab: string) =>
  ab === 'SF' || ab.includes('高飛犧') || ab.includes('犧飛');

const isHitResult = (ab: string) =>
  ab.includes('安') || ab.includes('全壘打') || ab.includes('場內全') ||
  ab.includes('HR') || ab.includes('1B') || ab.includes('2B') || ab.includes('3B');

const isDoubleResult = (ab: string) =>
  ab.includes('二安') || ab.includes('二壘') || ab.includes('2B');

const isTripleResult = (ab: string) =>
  ab.includes('三安') || ab.includes('三壘') || ab.includes('3B');

const isHomeRunResult = (ab: string) =>
  ab.includes('全壘打') || ab.includes('場內全') || ab.includes('HR') || ab.includes('本壘打');

const isStrikeoutResult = (ab: string) =>
  ab.includes('三振') || ab.includes('K') || ab.includes('SO') || ab.includes('ꓘ') || ab.includes('不死');

const isNonAbResult = (ab: string) =>
  isWalkResult(ab) ||
  ab.includes('犧') || ab.includes('SAC') || ab.includes('SF') ||
  ab.includes('妨礙打擊') || ab.includes('CI') || ab.includes('代打') || ab.includes('代跑') ||
  ab.includes('未登場') || ab === '-';

export const formatBaseballAvg = (num: number): string => {
  if (!Number.isFinite(num) || num <= 0) return '.000';
  const str = num.toFixed(3);
  return str.startsWith('0.') ? str.slice(1) : str;
};

export const computeBatterDisplayStats = (p: Player): BatterDisplayStats => {
  const atBats = p.atBats || [];
  let hits = p.hits ?? 0;
  let walks = p.walks ?? 0;
  let strikeouts = p.strikeouts ?? 0;
  let runs = p.runs ?? 0;
  let rbi = p.rbi ?? 0;

  if (p.hits === undefined && atBats.length > 0) {
    hits = atBats.filter(isHitResult).length;
    walks = atBats.filter(isWalkResult).length;
    strikeouts = atBats.filter(isStrikeoutResult).length;
  }

  if (rbi === 0 && atBats.length > 0) {
    let calcRbi = 0;
    atBats.forEach(ab => {
      const m = ab.match(/[\(（]\s*(\d+)\s*[\)）]/);
      if (m) {
        calcRbi += parseInt(m[1], 10);
      } else if (isHomeRunResult(ab)) {
        calcRbi += 1;
      }
    });
    if (calcRbi > 0) rbi = calcRbi;
  }

  if (runs === 0 && atBats.length > 0) {
    let calcRuns = 0;
    atBats.forEach(ab => {
      if (isHomeRunResult(ab)) {
        calcRuns += 1;
      }
    });
    if (calcRuns > 0) runs = calcRuns;
  }

  const nonAb = atBats.filter(isNonAbResult).length;
  const calcAbCount = Math.max(hits, atBats.length - nonAb);
  const abCount = p.ab !== undefined ? p.ab : calcAbCount;

  const calcHrCount = atBats.filter(isHomeRunResult).length;
  const hrCount = p.hr !== undefined ? p.hr : calcHrCount;

  const calcAvg = abCount > 0 ? formatBaseballAvg(hits / abCount) : '.000';
  const avg = (p.avg && p.avg.trim() !== '') ? p.avg.trim() : calcAvg;

  let calcOps = '.000';
  const sfCount = atBats.filter(isSacFlyResult).length;
  const obpDenom = abCount + walks + sfCount;
  if (obpDenom > 0 || abCount > 0) {
    const obp = obpDenom > 0 ? (hits + walks) / obpDenom : 0;
    const doubles = atBats.filter(isDoubleResult).length;
    const triples = atBats.filter(isTripleResult).length;
    const singles = Math.max(0, hits - doubles - triples - hrCount);
    const totalBases = singles + doubles * 2 + triples * 3 + hrCount * 4;
    const slg = abCount > 0 ? totalBases / abCount : 0;
    calcOps = formatBaseballAvg(obp + slg);
  }
  const ops = (p.ops && p.ops.trim() !== '') ? p.ops.trim() : calcOps;

  return {
    pa: atBats.length,
    ab: abCount,
    h: hits,
    hr: hrCount,
    r: runs,
    rbi,
    bb: walks,
    so: strikeouts,
    avg,
    ops,
    atBats,
  };
};

export const parseIpToOuts = (ipStr?: string): number => {
  if (!ipStr) return 0;
  const cleaned = ipStr.trim();
  const num = parseFloat(cleaned);
  if (Number.isNaN(num) || num <= 0) return 0;
  const whole = Math.floor(num);
  const fracDigit = Math.round((num - whole) * 10);
  if (fracDigit === 1) return whole * 3 + 1;
  if (fracDigit === 2) return whole * 3 + 2;
  return Math.round(num * 3);
};

export const computePitcherDisplayStats = (p: Player): PitcherDisplayStats => {
  const games = p.games ?? 0;
  const gamesStarted = p.gamesStarted ?? 0;
  const ip = (p.inningsPitched && p.inningsPitched.trim() !== '') ? p.inningsPitched.trim() : '0.0';
  const wins = p.wins ?? 0;
  const losses = p.losses ?? 0;
  const so = p.strikeouts ?? 0;
  const outs = parseIpToOuts(ip);

  let era = (p.era && p.era.trim() !== '') ? p.era.trim() : '';
  if (!era) {
    if (outs > 0 && p.earnedRuns !== undefined) {
      era = ((p.earnedRuns * 27) / outs).toFixed(2);
    } else {
      era = '0.00';
    }
  }

  let whip = (p.whip && p.whip.trim() !== '') ? p.whip.trim() : '';
  if (!whip) {
    if (outs > 0 && (p.hitsAllowed !== undefined || p.walks !== undefined)) {
      whip = (((p.hitsAllowed ?? 0) + (p.walks ?? 0)) * 3 / outs).toFixed(2);
    } else {
      whip = '0.00';
    }
  }

  return {
    games,
    gamesStarted,
    ip,
    wins,
    losses,
    era,
    whip,
    so,
  };
};
