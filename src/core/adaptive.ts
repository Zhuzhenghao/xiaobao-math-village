import type {
  DailyLog,
  GameSettings,
  LearningProfile,
  MathExpr,
  MathPattern,
  SkillStat,
} from './types';

export const ALL_PATTERNS: MathPattern[] = [
  'add2',
  'sub2',
  'subZero',
  'add3',
  'sub3',
  'addSub',
  'subAdd',
  'makeTen',
];

export const PATTERN_LABELS: Record<MathPattern, { title: string; example: string }> = {
  add2: { title: '两数加法', example: '3 + 4' },
  sub2: { title: '两数减法', example: '8 - 3' },
  subZero: { title: '减到零', example: '5 - 5' },
  makeTen: { title: '凑十/满十', example: '6 + 4' },
  add3: { title: '三数连加', example: '2 + 3 + 4' },
  sub3: { title: '三数连减', example: '9 - 2 - 3' },
  addSub: { title: '先加后减', example: '5 + 4 - 3' },
  subAdd: { title: '先减后加', example: '8 - 3 + 2' },
};

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function emptySkill(): SkillStat {
  return { attempts: 0, correct: 0, streak: 0, lastSeenAt: 0 };
}

export function newLearningProfile(): LearningProfile {
  const skills = {} as Record<MathPattern, SkillStat>;
  for (const p of ALL_PATTERNS) {
    skills[p] = emptySkill();
  }
  return {
    skills,
    daily: {},
    recentMistakes: [],
    bestStreak: 0,
    currentStreak: 0,
  };
}

export function normalizeLearningProfile(raw: unknown): LearningProfile {
  const base = newLearningProfile();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<LearningProfile>;

  if (obj.skills && typeof obj.skills === 'object') {
    for (const p of ALL_PATTERNS) {
      const s = obj.skills[p];
      if (s && typeof s === 'object') {
        base.skills[p] = {
          attempts: Math.max(0, Math.floor(Number(s.attempts) || 0)),
          correct: Math.max(0, Math.floor(Number(s.correct) || 0)),
          streak: Math.max(0, Math.floor(Number(s.streak) || 0)),
          lastSeenAt: Math.max(0, Math.floor(Number(s.lastSeenAt) || 0)),
        };
      }
    }
  }

  if (obj.daily && typeof obj.daily === 'object') {
    const entries = Object.entries(obj.daily)
      .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object')
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14);
    for (const [k, v] of entries) {
      const d = v as Partial<DailyLog>;
      base.daily[k] = {
        date: k,
        solved: Math.max(0, Math.floor(Number(d.solved) || 0)),
        wrong: Math.max(0, Math.floor(Number(d.wrong) || 0)),
        cycles: Math.max(0, Math.floor(Number(d.cycles) || 0)),
      };
    }
  }

  if (Array.isArray(obj.recentMistakes)) {
    base.recentMistakes = obj.recentMistakes
      .filter((m) => m && typeof m === 'object' && typeof m.exprText === 'string')
      .slice(-20)
      .map((m) => ({
        exprText: String(m.exprText),
        answer: Number(m.answer) || 0,
        chosen: Number(m.chosen) || 0,
        pattern: ALL_PATTERNS.includes(m.pattern) ? m.pattern : 'add2',
        at: Number(m.at) || Date.now(),
      }));
  }

  base.bestStreak = Math.max(0, Math.floor(Number(obj.bestStreak) || 0));
  base.currentStreak = Math.max(0, Math.floor(Number(obj.currentStreak) || 0));
  return base;
}

/** Classify any MathExpr into one of the 8 pedagogical patterns. */
export function classifyExpression(expr: MathExpr): MathPattern {
  if (expr.steps.length <= 1) {
    const step = expr.steps[0];
    if (!step || step.op === '+') {
      if (expr.answer === 10) return 'makeTen';
      return 'add2';
    }
    if (expr.answer === 0) return 'subZero';
    return 'sub2';
  }
  const ops = expr.steps.map((s) => s.op).join('');
  if (ops === '++') return 'add3';
  if (ops === '--') return 'sub3';
  if (ops === '+-') return 'addSub';
  return 'subAdd';
}

/** Compute mastery score (0..100) for a skill pattern. Returns null if never attempted. */
export function getPatternMastery(stat: SkillStat): number | null {
  if (stat.attempts <= 0) return null;
  const accuracy = stat.correct / stat.attempts;
  const confidence = Math.min(1, stat.attempts / 5);
  return Math.round(accuracy * 100 * (0.65 + 0.35 * confidence));
}

export function recordAttempt(
  profile: LearningProfile,
  args: {
    pattern: MathPattern;
    correct: boolean;
    exprText: string;
    answer: number;
    chosen: number;
    harvestedCycle?: boolean;
    now?: number;
  }
): LearningProfile {
  const now = args.now ?? Date.now();
  const next: LearningProfile = {
    skills: { ...profile.skills },
    daily: { ...profile.daily },
    recentMistakes: [...profile.recentMistakes],
    bestStreak: profile.bestStreak,
    currentStreak: profile.currentStreak,
  };

  const prevSkill = next.skills[args.pattern] || emptySkill();
  next.skills[args.pattern] = {
    attempts: prevSkill.attempts + 1,
    correct: prevSkill.correct + (args.correct ? 1 : 0),
    streak: args.correct ? prevSkill.streak + 1 : 0,
    lastSeenAt: now,
  };

  const key = todayKey(now);
  const prevDay = next.daily[key] || { date: key, solved: 0, wrong: 0, cycles: 0 };
  next.daily[key] = {
    date: key,
    solved: prevDay.solved + (args.correct ? 1 : 0),
    wrong: prevDay.wrong + (args.correct ? 0 : 1),
    cycles: prevDay.cycles + (args.harvestedCycle ? 1 : 0),
  };

  // Prune to last 14 days
  const keys = Object.keys(next.daily).sort();
  while (keys.length > 14) {
    const oldest = keys.shift();
    if (oldest) delete next.daily[oldest];
  }

  if (args.correct) {
    next.currentStreak += 1;
    if (next.currentStreak > next.bestStreak) {
      next.bestStreak = next.currentStreak;
    }
  } else {
    next.currentStreak = 0;
    next.recentMistakes.push({
      exprText: args.exprText,
      answer: args.answer,
      chosen: args.chosen,
      pattern: args.pattern,
      at: now,
    });
    if (next.recentMistakes.length > 20) {
      next.recentMistakes = next.recentMistakes.slice(-20);
    }
  }

  return next;
}

/**
 * Pick a target pattern for the next job question, biasing toward patterns
 * with lower accuracy or unpracticed skills when adaptiveFocus is enabled.
 */
export function pickAdaptivePattern(
  profile: LearningProfile,
  settings: GameSettings,
  solvedCount: number,
  rng: () => number
): MathPattern {
  const allowThree = settings.allowThreeTerms && solvedCount >= 2;
  const candidates: MathPattern[] = ['add2', 'sub2'];
  if (settings.maxNumber >= 10) candidates.push('makeTen');
  if (allowThree) {
    candidates.push('add3', 'sub3', 'addSub', 'subAdd');
  }

  if (!settings.adaptiveFocus) {
    return candidates[Math.floor(rng() * candidates.length)];
  }

  const weights = candidates.map((p) => {
    const stat = profile.skills[p] || emptySkill();
    if (stat.attempts === 0) return 1.8; // Encourage exploration
    const acc = stat.correct / stat.attempts;
    // Lower accuracy -> significantly higher weight (up to 4.5x)
    const weakness = (1 - acc) * 3.5;
    // Slight decay bonus if not practiced recently
    const streakDiscount = Math.min(0.6, stat.streak * 0.12);
    return Math.max(0.5, 1.0 + weakness - streakDiscount);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

export function getWeakPatterns(profile: LearningProfile): MathPattern[] {
  return ALL_PATTERNS.filter((p) => {
    const s = profile.skills[p];
    return s && s.attempts >= 2 && s.correct / s.attempts < 0.75;
  }).sort((a, b) => {
    const sa = profile.skills[a];
    const sb = profile.skills[b];
    return sa.correct / sa.attempts - sb.correct / sb.attempts;
  });
}

export function getTodayStats(profile: LearningProfile, now = Date.now()): DailyLog {
  const key = todayKey(now);
  return profile.daily[key] || { date: key, solved: 0, wrong: 0, cycles: 0 };
}
