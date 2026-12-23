import { describe, expect, it } from 'vitest';
import {
  APPLES_PER_HARVEST,
  applyAgePreset,
  applySuccess,
  applyWrong,
  buildBuyQuestion,
  buildRobotQuestion,
  buildSaleQuestion,
  DEFAULT_SETTINGS,
  evaluate,
  expressionSpeech,
  expressionText,
  generateExpression,
  getApplesPerHarvest,
  getGuide,
  getMoneyMax,
  getOrchardStep,
  getRobotCost,
  JOB_REWARD,
  JOBS,
  MARKET_ITEMS,
  makeJobQuestion,
  newState,
  normalizeState,
  ROBOT_COST,
  rebuildAfterWrong,
  useFertilizer,
  usePesticide,
  waterTree,
} from '../core/mathEngine';
import type { GameSettings } from '../core/types';
import { normalizeLocale, t } from '../i18n';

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

describe('mathEngine core invariants', () => {
  it('creates clean initial state and normalizes dirty saves', () => {
    const s = newState();
    expect(s.money).toBe(3);
    expect(s.treeStage).toBe(0);
    expect(s.water).toBe(0);

    expect(normalizeState(null)).toBeNull();
    expect(normalizeState([])).toBeNull();

    const fixed = normalizeState({
      money: 999,
      apples: -4,
      water: 'bad',
      pesticide: 2.8,
      treeStage: 99,
      jobCursor: 9,
      goods: { milk: -2, bread: 3 },
    });
    expect(fixed).not.toBeNull();
    expect(fixed!.money).toBe(10);
    expect(fixed!.apples).toBe(0);
    expect(fixed!.water).toBe(0);
    expect(fixed!.pesticide).toBe(2);
    expect(fixed!.treeStage).toBe(5);
    expect(fixed!.jobCursor).toBe(2);
    expect(fixed!.goods).toEqual({ milk: 0, bread: 3, ball: 0 });
  });

  it('generates valid expressions across 5, 10, and 20 difficulty ranges', () => {
    for (const maxNumber of [5, 10, 20] as const) {
      const rng = mulberry32(maxNumber * 97);
      for (const terms of [2, 3] as const) {
        for (let i = 0; i < 200; i++) {
          const e = generateExpression({ terms, minAnswer: 0, maxAnswer: maxNumber, maxNumber, rng });
          expect(e.steps.length).toBe(terms - 1);
          expect(e.start).toBeGreaterThanOrEqual(1);
          expect(e.start).toBeLessThanOrEqual(maxNumber);
          let cur = e.start;
          for (const step of e.steps) {
            expect(step.n).toBeGreaterThanOrEqual(1);
            cur = step.op === '+' ? cur + step.n : cur - step.n;
            expect(cur).toBeGreaterThanOrEqual(0);
            expect(cur).toBeLessThanOrEqual(maxNumber);
          }
          expect(cur).toBe(e.answer);
          expect(evaluate(e)).toBe(e.answer);
        }
      }
    }
  });

  it('formats expression text and speech properly', () => {
    const e = {
      start: 8,
      steps: [
        { op: '-' as const, n: 2 },
        { op: '+' as const, n: 1 },
      ],
      answer: 7,
    };
    expect(expressionText(e)).toBe('8 － 2 ＋ 1');
    expect(expressionSpeech(e)).toBe('8 减 2 加 1');
  });

  it('respects wrongPenalty setting (on vs gentle off)', () => {
    const s = newState();
    s.money = 3;

    const withPenalty = applyWrong(s, { ...DEFAULT_SETTINGS, wrongPenalty: true });
    expect(withPenalty.deducted).toBe(1);
    expect(withPenalty.state.money).toBe(2);
    expect(withPenalty.state.wrong).toBe(1);

    const gentle = applyWrong(s, { ...DEFAULT_SETTINGS, wrongPenalty: false });
    expect(gentle.deducted).toBe(0);
    expect(gentle.state.money).toBe(3);
    expect(gentle.state.wrong).toBe(1);
  });

  it('job questions always match requested scene and grant fixed 2 coins', () => {
    const rng = mulberry32(123);
    const s = newState();
    s.money = 1;
    s.solved = 5;

    for (const job of JOBS) {
      const q = makeJobQuestion(s, { jobId: job.id, rng });
      expect(q).not.toBeNull();
      expect(q!.theme).toBe(job.id);
      expect(q!.meta.jobId).toBe(job.id);
      expect(q!.meta.reward).toBe(JOB_REWARD);
      expect(q!.objIcon).toBe(job.icon);

      const res = applySuccess(s, q);
      expect(res.ok).toBe(true);
      expect(res.state.money).toBe(3);
    }
  });

  it('supports 20-range piggy bank cap and full apple growth cycle', () => {
    const settings20: GameSettings = { ...DEFAULT_SETTINGS, maxNumber: 20 };
    expect(getMoneyMax(settings20)).toBe(20);

    let s = newState();
    const rng = mulberry32(2026);
    for (let step = 0; step < 80 && s.cycles < 2; step++) {
      const g = getGuide(s, settings20);
      if (g.place === 'cotton' || g.place === 'pond' || g.place === 'rice') {
        const q = makeJobQuestion(s, { jobId: g.place, settings: settings20, rng });
        expect(q).not.toBeNull();
        s = applySuccess(s, q, settings20).state;
      } else if (g.place === 'market') {
        if (s.apples > 0 && s.money < getMoneyMax(settings20)) {
          const q = buildSaleQuestion(s, { settings: settings20, rng });
          s = applySuccess(s, q, settings20).state;
        } else {
          const need =
            s.treeStage <= 2 ? 'water' : s.treeStage === 3 ? 'fertilizer' : s.treeStage === 4 ? 'pesticide' : 'milk';
          const q = buildBuyQuestion(s, need, settings20);
          s = applySuccess(s, q, settings20).state;
        }
      } else if (g.place === 'orchard') {
        const os = getOrchardStep(s);
        if (os.kind === 'water') s = waterTree(s).state;
        else if (os.kind === 'fertilize') s = useFertilizer(s).state;
        else if (os.kind === 'pesticide') s = usePesticide(s).state;
        else if (os.kind === 'robot') {
          const q = buildRobotQuestion(s, settings20);
          const r = applySuccess(s, q, settings20);
          expect(r.ok).toBe(true);
          expect(r.gain?.apples).toBe(APPLES_PER_HARVEST);
          s = r.state;
        }
      }
    }
    expect(s.cycles).toBeGreaterThanOrEqual(2);
    expect(MARKET_ITEMS.length).toBe(6);
    expect(ROBOT_COST).toBe(5);
  });

  it('rebuilds or cancels buy/robot questions after penalty', () => {
    const s = newState();
    s.money = 2;
    const buy = buildBuyQuestion(s, 'fertilizer');
    expect(buy).not.toBeNull();
    expect(rebuildAfterWrong({ ...s, money: 1 }, buy)).toBeNull();
    const rebuilt = rebuildAfterWrong({ ...s, money: 4 }, buildBuyQuestion({ ...s, money: 5 }, 'fertilizer'));
    expect(rebuilt?.answer).toBe(2);
  });

  it('defaults to 4-year-old gentle settings, scales economy, and supports age presets + i18n', () => {
    expect(DEFAULT_SETTINGS.maxNumber).toBe(5);
    expect(DEFAULT_SETTINGS.allowThreeTerms).toBe(false);
    expect(DEFAULT_SETTINGS.wrongPenalty).toBe(false);
    expect(getRobotCost(DEFAULT_SETTINGS)).toBe(3);
    expect(getApplesPerHarvest(DEFAULT_SETTINGS)).toBe(5);

    const age5 = applyAgePreset(DEFAULT_SETTINGS, 'age5');
    expect(age5.maxNumber).toBe(10);
    expect(age5.allowThreeTerms).toBe(false);
    expect(getRobotCost(age5)).toBe(5);
    expect(getApplesPerHarvest(age5)).toBe(8);

    const age6 = applyAgePreset(DEFAULT_SETTINGS, 'age6');
    expect(age6.maxNumber).toBe(20);
    expect(age6.allowThreeTerms).toBe(true);

    expect(normalizeLocale('en-US')).toBe('en-US');
    expect(normalizeLocale('unknown')).toBe('zh-CN');
    expect(t('zh-CN', 'appTitle')).toBe('小宝的数学村');
    expect(t('en-US', 'appTitle')).toBe("Xiaobao's Math Village");
  });
});
