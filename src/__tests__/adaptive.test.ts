import { describe, expect, it } from 'vitest';
import {
  classifyExpression,
  getPatternMastery,
  getTodayStats,
  getWeakPatterns,
  newLearningProfile,
  pickAdaptivePattern,
  recordAttempt,
} from '../core/adaptive';
import { DEFAULT_SETTINGS } from '../core/mathEngine';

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

describe('adaptive learning engine', () => {
  it('classifies expressions into pedagogical patterns', () => {
    expect(classifyExpression({ start: 3, steps: [{ op: '+', n: 4 }], answer: 7 })).toBe('add2');
    expect(classifyExpression({ start: 6, steps: [{ op: '+', n: 4 }], answer: 10 })).toBe('makeTen');
    expect(classifyExpression({ start: 7, steps: [{ op: '-', n: 3 }], answer: 4 })).toBe('sub2');
    expect(classifyExpression({ start: 5, steps: [{ op: '-', n: 5 }], answer: 0 })).toBe('subZero');
    expect(
      classifyExpression({
        start: 2,
        steps: [
          { op: '+', n: 3 },
          { op: '+', n: 4 },
        ],
        answer: 9,
      }),
    ).toBe('add3');
    expect(
      classifyExpression({
        start: 9,
        steps: [
          { op: '-', n: 2 },
          { op: '-', n: 3 },
        ],
        answer: 4,
      }),
    ).toBe('sub3');
    expect(
      classifyExpression({
        start: 5,
        steps: [
          { op: '+', n: 4 },
          { op: '-', n: 3 },
        ],
        answer: 6,
      }),
    ).toBe('addSub');
    expect(
      classifyExpression({
        start: 8,
        steps: [
          { op: '-', n: 3 },
          { op: '+', n: 2 },
        ],
        answer: 7,
      }),
    ).toBe('subAdd');
  });

  it('tracks mastery, streaks, mistakes, and identifies weak patterns', () => {
    let p = newLearningProfile();
    const now = Date.parse('2026-12-21T10:00:00Z');

    // Strong at add2
    for (let i = 0; i < 6; i++) {
      p = recordAttempt(p, { pattern: 'add2', correct: true, exprText: '2 + 3', answer: 5, chosen: 5, now });
    }
    // Weak at sub2
    for (let i = 0; i < 4; i++) {
      p = recordAttempt(p, { pattern: 'sub2', correct: false, exprText: '7 - 3', answer: 4, chosen: 5, now });
    }

    expect(p.bestStreak).toBe(6);
    expect(p.currentStreak).toBe(0);
    expect(p.recentMistakes.length).toBe(4);
    expect(getPatternMastery(p.skills.add2)).toBe(100);
    expect(getPatternMastery(p.skills.sub2)).toBe(0);
    expect(getWeakPatterns(p)).toEqual(['sub2']);
    expect(getTodayStats(p, now)).toEqual({ date: '2026-12-21', solved: 6, wrong: 4, cycles: 0 });
  });

  it('biases adaptive pattern selection toward weak skills', () => {
    let p = newLearningProfile();
    for (let i = 0; i < 8; i++) {
      p = recordAttempt(p, { pattern: 'add2', correct: true, exprText: '2+2', answer: 4, chosen: 4 });
      p = recordAttempt(p, { pattern: 'makeTen', correct: true, exprText: '6+4', answer: 10, chosen: 10 });
    }
    for (let i = 0; i < 6; i++) {
      p = recordAttempt(p, { pattern: 'sub2', correct: false, exprText: '8-3', answer: 5, chosen: 4 });
    }

    const rng = mulberry32(42);
    const counts: Record<string, number> = { add2: 0, sub2: 0, makeTen: 0 };
    const settings = { ...DEFAULT_SETTINGS, allowThreeTerms: false, adaptiveFocus: true };
    for (let i = 0; i < 600; i++) {
      const picked = pickAdaptivePattern(p, settings, 10, rng);
      counts[picked] = (counts[picked] || 0) + 1;
    }
    expect(counts.sub2).toBeGreaterThan(counts.add2 * 2);
  });
});
