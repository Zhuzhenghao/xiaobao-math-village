import { describe, expect, it } from 'vitest';
import {
  buildCompareChallenge,
  buildCountPickChallenge,
  buildNumberBondChallenge,
  checkCountPick,
  evaluateNumberBondSplit,
} from '../core/exploreEngine';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('exploreEngine non-equation challenges', () => {
  it('generates valid count-pick challenges and evaluates attempts', () => {
    const rng = mulberry32(101);
    const c = buildCountPickChallenge('pond', { maxNumber: 5 }, rng);
    expect(c.mode).toBe('count-pick');
    expect(c.jobId).toBe('pond');
    expect(c.target).toBeGreaterThanOrEqual(2);
    expect(c.target).toBeLessThanOrEqual(5);
    expect(c.poolCount).toBeGreaterThan(c.target);

    expect(checkCountPick(c, c.target).ok).toBe(true);
    expect(checkCountPick(c, c.target - 1).status).toBe('too-few');
    expect(checkCountPick(c, c.target + 1).status).toBe('too-many');
  });

  it('generates valid number-bond challenges and tracks unique splits', () => {
    const rng = mulberry32(202);
    const c = buildNumberBondChallenge({ maxNumber: 5 }, rng);
    expect(c.mode).toBe('number-bond');
    expect(c.total).toBeGreaterThanOrEqual(3);
    expect(c.total).toBeLessThanOrEqual(5);
    expect(c.goalWays).toBe(Math.min(3, c.total - 1));

    expect(evaluateNumberBondSplit(4, 0, []).valid).toBe(false);
    expect(evaluateNumberBondSplit(4, 4, []).valid).toBe(false);

    const first = evaluateNumberBondSplit(4, 1, []);
    expect(first.valid).toBe(true);
    expect(first.isNew).toBe(true);
    expect(first.right).toBe(3);

    const dup = evaluateNumberBondSplit(4, 1, [[1, 3]]);
    expect(dup.valid).toBe(true);
    expect(dup.isNew).toBe(false);

    const second = evaluateNumberBondSplit(4, 2, [[1, 3]]);
    expect(second.valid).toBe(true);
    expect(second.isNew).toBe(true);
  });

  it('builds compare challenges both from real market state and randomly', () => {
    const specific = buildCompareChallenge({ money: 1, itemId: 'ball', settings: { maxNumber: 5 } });
    expect(specific.have).toBe(1);
    expect(specific.need).toBe(3);
    expect(specific.enough).toBe(false);
    expect(specific.diff).toBe(2);

    const rng = mulberry32(303);
    for (let i = 0; i < 30; i++) {
      const rand = buildCompareChallenge({ settings: { maxNumber: 5 }, rng });
      expect(rand.diff).toBe(Math.abs(rand.have - rand.need));
      expect(rand.enough).toBe(rand.have >= rand.need);
    }
  });
});
