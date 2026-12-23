import { itemById, JOBS, jobById, MARKET_ITEMS } from './mathEngine';
import type { GameSettings, IconName, JobId, MarketItemId } from './types';

export type ExploreMode = 'count-pick' | 'number-bond' | 'compare';

export interface CountPickChallenge {
  mode: 'count-pick';
  jobId: JobId;
  icon: IconName;
  noun: string;
  unit: string;
  verb: string;
  target: number;
  poolCount: number;
  prompt: string;
}

export interface NumberBondChallenge {
  mode: 'number-bond';
  total: number;
  goalWays: number;
  icon: IconName;
  prompt: string;
}

export interface CompareChallenge {
  mode: 'compare';
  itemId: MarketItemId;
  itemName: string;
  itemIcon: IconName;
  have: number;
  need: number;
  enough: boolean;
  diff: number;
  prompt: string;
}

export type ExploreChallenge = CountPickChallenge | NumberBondChallenge | CompareChallenge;

function randInt(rng: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

/**
 * Build a "Count & Pick" (按数取物) exploration challenge for a job scene.
 * Suitable for 4-year-olds: pick exact target items from a slightly larger pool.
 */
export function buildCountPickChallenge(
  jobId: JobId,
  settings: Pick<GameSettings, 'maxNumber'>,
  rng: () => number = Math.random,
): CountPickChallenge {
  const job = jobById(jobId) || JOBS[0];
  const maxTarget = settings.maxNumber <= 5 ? 5 : 7;
  const minTarget = settings.maxNumber <= 5 ? 2 : 3;
  const target = randInt(rng, minTarget, maxTarget);
  const extra = randInt(rng, 2, 3);
  const poolCount = Math.min(10, target + extra);

  return {
    mode: 'count-pick',
    jobId: job.id,
    icon: job.icon,
    noun: job.noun,
    unit: job.unit,
    verb: job.verb,
    target,
    poolCount,
    prompt: `小宝需要 ${target} ${job.unit}${job.noun}，点一点把它们放进篮子里吧！`,
  };
}

/**
 * Validate a Count & Pick attempt and return child-friendly feedback.
 */
export function checkCountPick(
  challenge: CountPickChallenge,
  picked: number,
): { ok: boolean; status: 'exact' | 'too-few' | 'too-many'; diff: number; feedback: string } {
  if (picked === challenge.target) {
    return {
      ok: true,
      status: 'exact',
      diff: 0,
      feedback: `太棒啦！不多不少，正好是 ${challenge.target} ${challenge.unit}${challenge.noun}！`,
    };
  }
  if (picked < challenge.target) {
    const diff = challenge.target - picked;
    return {
      ok: false,
      status: 'too-few',
      diff,
      feedback: `篮子里现在有 ${picked} ${challenge.unit}，还少 ${diff} ${challenge.unit}，再放一点进去吧！`,
    };
  }
  const diff = picked - challenge.target;
  return {
    ok: false,
    status: 'too-many',
    diff,
    feedback: `篮子里现在有 ${picked} ${challenge.unit}，多了 ${diff} ${challenge.unit}，点篮子里的拿出来一点吧！`,
  };
}

/**
 * Build a "Number Bond" (数的分合: 分苹果篮子) exploration challenge.
 */
export function buildNumberBondChallenge(
  settings: Pick<GameSettings, 'maxNumber'>,
  rng: () => number = Math.random,
): NumberBondChallenge {
  const minTotal = 3;
  const maxTotal = settings.maxNumber <= 5 ? 5 : 6;
  const total = randInt(rng, minTotal, maxTotal);
  const goalWays = Math.min(3, total - 1);

  return {
    mode: 'number-bond',
    total,
    goalWays,
    icon: 'apple',
    prompt: `把 ${total} 个苹果分进红篮子和蓝篮子，找到 ${goalWays} 种不同的分法吧！`,
  };
}

/**
 * Check if a split (left, right) is valid (both baskets >= 1) and new.
 */
export function evaluateNumberBondSplit(
  total: number,
  left: number,
  discovered: Array<[number, number]>,
): {
  valid: boolean;
  isNew: boolean;
  right: number;
  key: string;
  feedback: string;
} {
  const right = total - left;
  const key = `${left}+${right}`;
  if (left <= 0 || right <= 0) {
    return {
      valid: false,
      isNew: false,
      right,
      key,
      feedback: '每个篮子里都要放至少 1 个苹果哦，点苹果移一移吧！',
    };
  }
  const already = discovered.some(([l, r]) => l === left && r === right);
  if (already) {
    return {
      valid: true,
      isNew: false,
      right,
      key,
      feedback: `${left} 和 ${right} 已经找到过啦，再点苹果换一种分法吧！`,
    };
  }
  return {
    valid: true,
    isNew: true,
    right,
    key,
    feedback: `真棒！${left} 和 ${right} 合起来是 ${total}！`,
  };
}

/**
 * Build a "Compare" (比一比: 一一对应看够不够/差几个) challenge for the Market.
 * Can be seeded with actual player money & a specific item, or generated randomly.
 */
export function buildCompareChallenge(
  opts: { money?: number; itemId?: MarketItemId; settings?: Pick<GameSettings, 'maxNumber'>; rng?: () => number } = {},
): CompareChallenge {
  const rng = opts.rng || Math.random;
  const maxN = (opts.settings?.maxNumber ?? 5) <= 5 ? 5 : 8;

  if (opts.itemId && typeof opts.money === 'number') {
    const item = itemById(opts.itemId) || MARKET_ITEMS[0];
    const have = Math.max(0, Math.min(10, opts.money));
    const need = item.price;
    const enough = have >= need;
    const diff = Math.abs(have - need);
    return {
      mode: 'compare',
      itemId: item.id,
      itemName: item.name,
      itemIcon: item.id,
      have,
      need,
      enough,
      diff,
      prompt: `小宝有 ${have} 个硬币，买${item.label}要 ${need} 个硬币，比一比够不够？`,
    };
  }

  const item = MARKET_ITEMS[Math.floor(rng() * MARKET_ITEMS.length)];
  const need = Math.max(2, Math.min(maxN, randInt(rng, 2, maxN)));
  // Generate a have value that is different from need so comparison is interesting
  let have = randInt(rng, 1, maxN);
  if (have === need) {
    have = need > 1 ? need - 1 : need + 1;
  }
  const enough = have >= need;
  const diff = Math.abs(have - need);

  return {
    mode: 'compare',
    itemId: item.id,
    itemName: item.name,
    itemIcon: item.id,
    have,
    need,
    enough,
    diff,
    prompt: `小宝有 ${have} 个硬币，这个${item.name}要 ${need} 个硬币，对齐比一比够不够？`,
  };
}
