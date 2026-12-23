import { classifyExpression, pickAdaptivePattern } from './adaptive';
import type {
  AgePreset,
  GameSettings,
  GameState,
  JobDef,
  JobId,
  LearningProfile,
  MarketItemDef,
  MarketItemId,
  MathExpr,
  MathPattern,
  OrchardStep,
  PlaceId,
  Question,
  TreeStageDef,
  VillageGuide,
} from './types';

export const SAVE_VERSION = 2;
export const START_MONEY = 3;
export const WRONG_PENALTY = 1;
export const JOB_REWARD = 2;
export const ROBOT_COST = 5;
export const APPLES_PER_HARVEST = 8;
export const WATER_PRICE = 1;
export const FERTILIZER_PRICE = 2;
export const PESTICIDE_PRICE = 2;
export const APPLE_PRICE = 1;

export const DEFAULT_SETTINGS: GameSettings = {
  maxNumber: 5,
  allowThreeTerms: false,
  wrongPenalty: false,
  adaptiveFocus: true,
  soundOn: true,
  bgmOn: true,
  speechRate: 0.85,
  locale: 'zh-CN',
};

export const AGE_PRESETS: Record<AgePreset, Partial<GameSettings>> = {
  age4: { maxNumber: 5, allowThreeTerms: false, wrongPenalty: false, speechRate: 0.82 },
  age5: { maxNumber: 10, allowThreeTerms: false, wrongPenalty: false, speechRate: 0.9 },
  age6: { maxNumber: 20, allowThreeTerms: true, wrongPenalty: false, speechRate: 0.95 },
};

export function applyAgePreset(settings: GameSettings, preset: AgePreset): GameSettings {
  return { ...settings, ...AGE_PRESETS[preset] };
}

export function getRobotCost(settings?: Partial<GameSettings>): number {
  return settings?.maxNumber === 5 ? 3 : ROBOT_COST;
}

export function getApplesPerHarvest(settings?: Partial<GameSettings>): number {
  return settings?.maxNumber === 5 ? 5 : APPLES_PER_HARVEST;
}

export function getMoneyMax(settings?: Partial<GameSettings>): number {
  return settings?.maxNumber === 20 ? 20 : 10;
}

export const PLACES: PlaceId[] = ['home', 'orchard', 'cotton', 'pond', 'rice', 'market'];

export const PLACE_NAMES: Record<PlaceId, string> = {
  home: '小宝的家',
  orchard: '苹果园',
  cotton: '棉花厂',
  pond: '鱼塘',
  rice: '稻田',
  market: '集市',
};

export const JOBS: JobDef[] = [
  {
    id: 'cotton',
    icon: 'cotton',
    scene: 'cotton',
    sceneName: '棉花厂',
    place: '棉花田',
    verb: '摘',
    unit: '朵',
    noun: '棉花',
    jobTitle: '摘棉花',
    arrowLabel: '去摘棉花',
    bad: (n) => `其中有${n}朵是坏的，不能要`,
  },
  {
    id: 'pond',
    icon: 'fish',
    scene: 'pond',
    sceneName: '鱼塘',
    place: '鱼塘',
    verb: '捞',
    unit: '条',
    noun: '小鱼',
    jobTitle: '捞鱼',
    arrowLabel: '去捞鱼',
    bad: (n) => `其中有${n}条太小了，要放回池塘`,
  },
  {
    id: 'rice',
    icon: 'rice',
    scene: 'rice',
    sceneName: '稻田',
    place: '稻田',
    verb: '割',
    unit: '捆',
    noun: '稻子',
    jobTitle: '割稻子',
    arrowLabel: '去割稻子',
    bad: (n) => `其中有${n}捆被雨淋湿了，不能要`,
  },
];

export const MARKET_ITEMS: MarketItemDef[] = [
  {
    id: 'water',
    name: '水',
    label: '一桶水',
    price: WATER_PRICE,
    kind: 'supply',
    say: '水，1个硬币。给苹果树浇水，苹果树喝饱了水，才能快快长大。',
  },
  {
    id: 'fertilizer',
    name: '化肥',
    label: '一袋化肥',
    price: FERTILIZER_PRICE,
    kind: 'supply',
    say: '化肥，2个硬币。给苹果树施肥，小苹果才能长得又大又甜。',
  },
  {
    id: 'pesticide',
    name: '农药',
    label: '一瓶农药',
    price: PESTICIDE_PRICE,
    kind: 'supply',
    say: '农药，2个硬币。给苹果树打农药，赶走偷吃苹果的小虫子。',
  },
  {
    id: 'milk',
    name: '牛奶',
    label: '一盒牛奶',
    price: 1,
    kind: 'goods',
    say: '牛奶，1个硬币。香香甜甜的牛奶，喝了身体棒。',
  },
  {
    id: 'bread',
    name: '面包',
    label: '一个面包',
    price: 2,
    kind: 'goods',
    say: '面包，2个硬币。松松软软的面包，真好吃。',
  },
  {
    id: 'ball',
    name: '小皮球',
    label: '一个小皮球',
    price: 3,
    kind: 'goods',
    say: '小皮球，3个硬币。拍一拍，跳一跳，真好玩。',
  },
];

export const TREE_STAGES: TreeStageDef[] = [
  { id: 0, name: '睡醒', emoji: '💤', desc: '春天到啦，苹果树睡醒了，要浇水' },
  { id: 1, name: '萌芽', emoji: '🌱', desc: '长出小嫩芽啦，再浇浇水' },
  { id: 2, name: '开花', emoji: '🌸', desc: '开出粉白小花啦，浇点水准备结果' },
  { id: 3, name: '幼果', emoji: '🍏', desc: '结出青青小苹果，要施化肥' },
  { id: 4, name: '膨大', emoji: '🍎', desc: '苹果变大啦，打农药防小虫' },
  { id: 5, name: '成熟', emoji: '🧺', desc: '红彤彤的苹果熟啦，请机器人来摘！' },
];

export function cloneState(state: GameState): GameState {
  return {
    version: state.version,
    money: state.money,
    apples: state.apples,
    water: state.water,
    fertilizer: state.fertilizer,
    pesticide: state.pesticide,
    treeStage: state.treeStage,
    goods: { ...state.goods },
    jobCursor: state.jobCursor,
    jobsDone: { ...state.jobsDone },
    solved: state.solved,
    wrong: state.wrong,
    cycles: state.cycles,
  };
}

export function newState(): GameState {
  return {
    version: SAVE_VERSION,
    money: START_MONEY,
    apples: 0,
    water: 0,
    fertilizer: 0,
    pesticide: 0,
    treeStage: 0,
    goods: { milk: 0, bread: 0, ball: 0 },
    jobCursor: 0,
    jobsDone: { cotton: 0, pond: 0, rice: 0 },
    solved: 0,
    wrong: 0,
    cycles: 0,
  };
}

function clampInt(v: unknown, min: number, max: number, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

export function normalizeState(raw: unknown, settings?: Partial<GameSettings>): GameState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const moneyMax = getMoneyMax(settings);
  const goods = (r.goods && typeof r.goods === 'object' ? r.goods : {}) as Record<string, unknown>;
  const jobsDone = (r.jobsDone && typeof r.jobsDone === 'object' ? r.jobsDone : {}) as Record<string, unknown>;

  return {
    version: SAVE_VERSION,
    money: clampInt(r.money, 0, moneyMax, START_MONEY),
    apples: clampInt(r.apples, 0, 999, 0),
    water: clampInt(r.water, 0, 99, 0),
    fertilizer: clampInt(r.fertilizer, 0, 99, 0),
    pesticide: clampInt(r.pesticide, 0, 99, 0),
    treeStage: clampInt(r.treeStage, 0, 5, 0),
    goods: {
      milk: clampInt(goods.milk, 0, 99, 0),
      bread: clampInt(goods.bread, 0, 99, 0),
      ball: clampInt(goods.ball, 0, 99, 0),
    },
    jobCursor: clampInt(r.jobCursor, 0, JOBS.length - 1, 0),
    jobsDone: {
      cotton: clampInt(jobsDone.cotton, 0, 9999, 0),
      pond: clampInt(jobsDone.pond, 0, 9999, 0),
      rice: clampInt(jobsDone.rice, 0, 9999, 0),
    },
    solved: clampInt(r.solved, 0, 999999, 0),
    wrong: clampInt(r.wrong, 0, 999999, 0),
    cycles: clampInt(r.cycles, 0, 99999, 0),
  };
}

export function itemById(id: string): MarketItemDef | null {
  return MARKET_ITEMS.find((i) => i.id === id) || null;
}

export function jobById(id: string): JobDef | null {
  return JOBS.find((j) => j.id === id) || null;
}

export function jobByScene(scene: string): JobDef | null {
  return JOBS.find((j) => j.scene === scene) || null;
}

export function evaluate(expr: MathExpr): number {
  let cur = expr.start;
  for (const s of expr.steps) {
    cur = s.op === '+' ? cur + s.n : cur - s.n;
  }
  return cur;
}

export function expressionText(expr: MathExpr): string {
  let out = String(expr.start);
  for (const s of expr.steps) {
    out += (s.op === '+' ? ' ＋ ' : ' － ') + s.n;
  }
  return out;
}

export function expressionSpeech(expr: MathExpr): string {
  let out = String(expr.start);
  for (const s of expr.steps) {
    out += (s.op === '+' ? ' 加 ' : ' 减 ') + s.n;
  }
  return out;
}

function randInt(rng: () => number, min: number, max: number): number {
  if (max <= min) return min;
  return min + Math.floor(rng() * (max - min + 1));
}

export interface GenExprOptions {
  terms?: 2 | 3;
  minAnswer?: number;
  maxAnswer?: number;
  maxNumber?: number;
  targetPattern?: MathPattern;
  rng?: () => number;
}

/**
 * Generate a valid expression where start in [1..maxNumber], each operand >= 1,
 * every intermediate value in [0..maxNumber], and final answer in [minAnswer..maxAnswer].
 */
export function generateExpression(opts: GenExprOptions = {}): MathExpr {
  const rng = opts.rng || Math.random;
  const maxNum = opts.maxNumber ?? 10;
  const minA = Math.max(0, opts.minAnswer ?? 1);
  const maxA = Math.min(maxNum, opts.maxAnswer ?? maxNum);
  const pattern = opts.targetPattern;

  let terms: 2 | 3 = opts.terms ?? 2;
  if (pattern === 'add3' || pattern === 'sub3' || pattern === 'addSub' || pattern === 'subAdd') {
    terms = 3;
  } else if (pattern === 'add2' || pattern === 'sub2' || pattern === 'subZero' || pattern === 'makeTen') {
    terms = 2;
  }

  const desiredOps = (): Array<'+' | '-'> => {
    if (pattern === 'add2' || pattern === 'makeTen') return ['+'];
    if (pattern === 'sub2' || pattern === 'subZero') return ['-'];
    if (pattern === 'add3') return ['+', '+'];
    if (pattern === 'sub3') return ['-', '-'];
    if (pattern === 'addSub') return ['+', '-'];
    if (pattern === 'subAdd') return ['-', '+'];
    if (terms === 2) return [rng() < 0.5 ? '+' : '-'];
    const modes: Array<Array<'+' | '-'>> = [
      ['+', '+'],
      ['-', '-'],
      ['+', '-'],
      ['-', '+'],
    ];
    return modes[Math.floor(rng() * modes.length)];
  };

  for (let attempt = 0; attempt < 240; attempt++) {
    const ops = desiredOps();
    if (pattern === 'makeTen' && maxNum >= 10 && minA <= 10 && maxA >= 10) {
      const a = randInt(rng, 1, 9);
      const b = 10 - a;
      return { start: a, steps: [{ op: '+', n: b }], answer: 10 };
    }
    if (pattern === 'subZero' && minA <= 0) {
      const a = randInt(rng, 1, Math.min(maxNum, 9));
      return { start: a, steps: [{ op: '-', n: a }], answer: 0 };
    }

    const start = randInt(rng, 1, maxNum);
    let cur = start;
    const steps: Array<{ op: '+' | '-'; n: number }> = [];
    let ok = true;

    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      if (op === '+') {
        const cap = Math.min(maxNum - 1, maxNum - cur);
        if (cap < 1) {
          ok = false;
          break;
        }
        const n = randInt(rng, 1, cap);
        cur += n;
        steps.push({ op: '+', n });
      } else {
        const cap = Math.min(maxNum - 1, cur);
        if (cap < 1) {
          ok = false;
          break;
        }
        const n = randInt(rng, 1, cap);
        cur -= n;
        steps.push({ op: '-', n });
      }
    }

    if (ok && cur >= minA && cur <= maxA) {
      return { start, steps, answer: cur };
    }
  }

  // Deterministic fallback guaranteed to satisfy all invariants
  const target = Math.max(minA, Math.min(maxA, Math.min(maxNum, Math.max(2, minA))));
  if (terms === 2) {
    if (target >= 2) {
      return { start: target - 1, steps: [{ op: '+', n: 1 }], answer: target };
    }
    return { start: target + 1, steps: [{ op: '-', n: 1 }], answer: target };
  }
  if (target >= 3) {
    return {
      start: target - 2,
      steps: [
        { op: '+', n: 1 },
        { op: '+', n: 1 },
      ],
      answer: target,
    };
  }
  return {
    start: target + 2,
    steps: [
      { op: '-', n: 1 },
      { op: '-', n: 1 },
    ],
    answer: target,
  };
}

export function describeJob(job: JobDef, expr: MathExpr): string {
  const s = expr.start;
  const u = job.unit;
  const v = job.verb;
  const n = job.noun;

  if (expr.steps.length === 1) {
    const st = expr.steps[0];
    if (st.op === '+') {
      return `小宝在${job.place}${v}${n}，先${v}了${s}${u}，又${v}了${st.n}${u}，一共${v}了多少${u}？`;
    }
    return `小宝要${v}${s}${u}${n}，已经${v}了${st.n}${u}，还要${v}多少${u}？`;
  }

  const s1 = expr.steps[0];
  const s2 = expr.steps[1];
  if (s1.op === '+' && s2.op === '+') {
    return `小宝在${job.place}${v}${n}，先${v}了${s}${u}，又${v}了${s1.n}${u}，再${v}了${s2.n}${u}，一共${v}了多少${u}？`;
  }
  if (s1.op === '-' && s2.op === '-') {
    return `小宝要${v}${s}${u}${n}，已经${v}了${s1.n}${u}，又${v}了${s2.n}${u}，还要${v}多少${u}？`;
  }
  if (s1.op === '-' && s2.op === '+') {
    return `小宝先${v}了${s}${u}${n}，${job.bad(s1.n)}，后来又补${v}了${s2.n}${u}，现在好的有多少${u}？`;
  }
  return `小宝先${v}了${s}${u}${n}，又${v}了${s1.n}${u}，${job.bad(s2.n)}，好的还有多少${u}？`;
}

export function makeJobQuestion(
  state: GameState,
  opts: {
    jobId?: JobId;
    settings?: GameSettings;
    profile?: LearningProfile;
    rng?: () => number;
  } = {},
): Question | null {
  const settings = opts.settings || DEFAULT_SETTINGS;
  const moneyMax = getMoneyMax(settings);
  if (state.money >= moneyMax) return null;

  const rng = opts.rng || Math.random;
  const job = (opts.jobId ? jobById(opts.jobId) : null) || JOBS[state.jobCursor] || JOBS[0];
  const reward = Math.min(JOB_REWARD, moneyMax - state.money);

  let targetPattern: MathPattern | undefined;
  let terms: 2 | 3 = 2;

  if (opts.profile) {
    targetPattern = pickAdaptivePattern(opts.profile, settings, state.solved, rng);
    terms =
      targetPattern === 'add3' || targetPattern === 'sub3' || targetPattern === 'addSub' || targetPattern === 'subAdd'
        ? 3
        : 2;
  } else {
    const canThree = settings.allowThreeTerms && state.solved >= 2;
    terms = canThree && rng() < 0.5 ? 3 : 2;
  }

  const expr = generateExpression({
    terms,
    minAnswer: 1,
    maxAnswer: settings.maxNumber,
    maxNumber: settings.maxNumber,
    targetPattern,
    rng,
  });

  return {
    kind: 'job',
    theme: job.id,
    icon: job.icon,
    objIcon: job.icon,
    expr,
    exprText: expressionText(expr),
    exprSpeech: expressionSpeech(expr),
    answer: expr.answer,
    text: describeJob(job, expr),
    pattern: classifyExpression(expr),
    maxKeypad: settings.maxNumber,
    meta: { jobId: job.id, reward },
  };
}

export function buildBuyQuestion(
  state: GameState,
  itemId: MarketItemId,
  settings: GameSettings = DEFAULT_SETTINGS,
): Question | null {
  const item = itemById(itemId);
  if (!item || state.money < item.price) return null;
  const expr: MathExpr = {
    start: state.money,
    steps: [{ op: '-', n: item.price }],
    answer: state.money - item.price,
  };
  return {
    kind: 'buy',
    theme: 'market',
    icon: item.id,
    objIcon: 'coin',
    expr,
    exprText: expressionText(expr),
    exprSpeech: expressionSpeech(expr),
    answer: expr.answer,
    text: `小宝有${state.money}个硬币，买${item.label}花了${item.price}个硬币，还剩几个硬币？`,
    pattern: classifyExpression(expr),
    maxKeypad: Math.max(settings.maxNumber, state.money),
    meta: { itemId: item.id, price: item.price },
  };
}

export function buildRobotQuestion(state: GameState, settings: GameSettings = DEFAULT_SETTINGS): Question | null {
  const cost = getRobotCost(settings);
  if (state.money < cost) return null;
  const expr: MathExpr = {
    start: state.money,
    steps: [{ op: '-', n: cost }],
    answer: state.money - cost,
  };
  return {
    kind: 'robot',
    theme: 'orchard',
    icon: 'robot',
    objIcon: 'coin',
    expr,
    exprText: expressionText(expr),
    exprSpeech: expressionSpeech(expr),
    answer: expr.answer,
    text: `请机器人摘苹果，要花${cost}个硬币。小宝有${state.money}个硬币，付了${cost}个硬币，还剩几个硬币？`,
    pattern: classifyExpression(expr),
    maxKeypad: Math.max(settings.maxNumber, state.money),
    meta: { cost, moneyBefore: state.money },
  };
}

export function buildSaleQuestion(
  state: GameState,
  opts: { settings?: GameSettings; rng?: () => number } = {},
): Question | null {
  const settings = opts.settings || DEFAULT_SETTINGS;
  const moneyMax = getMoneyMax(settings);
  if (state.apples <= 0 || state.money >= moneyMax) return null;
  const rng = opts.rng || Math.random;

  const sellCount = Math.min(state.apples, moneyMax - state.money);
  let expr: MathExpr;
  let text: string;

  if (sellCount === 1) {
    expr = { start: 1, steps: [], answer: 1 };
    text = `老板买走1个苹果，一个苹果卖${APPLE_PRICE}个硬币，能卖几个硬币？`;
  } else {
    const a = randInt(rng, 1, sellCount - 1);
    const b = sellCount - a;
    expr = { start: a, steps: [{ op: '+', n: b }], answer: sellCount };
    text = `老板先买走${a}个苹果，又买走${b}个苹果，一个苹果卖${APPLE_PRICE}个硬币，一共能卖几个硬币？`;
  }

  return {
    kind: 'sell',
    theme: 'market',
    icon: 'apple',
    objIcon: 'apple',
    expr,
    exprText: expressionText(expr),
    exprSpeech: expressionSpeech(expr),
    answer: expr.answer,
    text,
    pattern: classifyExpression(expr),
    maxKeypad: Math.max(settings.maxNumber, sellCount),
    meta: { sellCount, moneyBefore: state.money },
  };
}

export function applyWrong(
  state: GameState,
  settings: GameSettings = DEFAULT_SETTINGS,
): { state: GameState; deducted: number } {
  const next = cloneState(state);
  next.wrong += 1;
  let deducted = 0;
  if (settings.wrongPenalty && next.money > 0) {
    deducted = Math.min(WRONG_PENALTY, next.money);
    next.money -= deducted;
  }
  return { state: next, deducted };
}

export function rebuildAfterWrong(
  state: GameState,
  q: Question | null,
  settings: GameSettings = DEFAULT_SETTINGS,
): Question | null {
  if (!q) return null;
  const moneyMax = getMoneyMax(settings);
  if (q.kind === 'job') {
    if (state.money >= moneyMax) return null;
    if ((q.meta.reward ?? 0) > moneyMax - state.money) return null;
    return q;
  }
  if (q.kind === 'buy' && q.meta.itemId) return buildBuyQuestion(state, q.meta.itemId, settings);
  if (q.kind === 'sell') return buildSaleQuestion(state, { settings });
  if (q.kind === 'robot') return buildRobotQuestion(state, settings);
  return null;
}

export interface SuccessResult {
  ok: boolean;
  reason?: string;
  state: GameState;
  gain?: { coins?: number; apples?: number; item?: MarketItemId };
}

export function applySuccess(
  state: GameState,
  q: Question | null,
  settings: GameSettings = DEFAULT_SETTINGS,
): SuccessResult {
  if (!q) return { ok: false, reason: 'bad-question', state };
  const moneyMax = getMoneyMax(settings);
  const next = cloneState(state);

  if (q.kind === 'job') {
    const reward = q.meta.reward ?? 0;
    const jobId = q.meta.jobId || 'cotton';
    if (next.money + reward > moneyMax) return { ok: false, reason: 'piggy-full', state };
    next.money += reward;
    next.solved += 1;
    next.jobsDone[jobId] = (next.jobsDone[jobId] || 0) + 1;
    const idx = JOBS.findIndex((j) => j.id === jobId);
    next.jobCursor = (idx + 1) % JOBS.length;
    return { ok: true, state: next, gain: { coins: reward } };
  }

  if (q.kind === 'sell') {
    const sold = q.meta.sellCount ?? 0;
    const coins = q.answer;
    if (next.apples < sold) return { ok: false, reason: 'no-apples', state };
    if (next.money !== q.meta.moneyBefore) return { ok: false, reason: 'stale', state };
    if (next.money + coins > moneyMax) return { ok: false, reason: 'piggy-full', state };
    next.apples -= sold;
    next.money += coins;
    next.solved += 1;
    return { ok: true, state: next, gain: { coins, apples: -sold } };
  }

  if (q.kind === 'buy') {
    const item = q.meta.itemId ? itemById(q.meta.itemId) : null;
    if (!item) return { ok: false, reason: 'no-item', state };
    if (next.money < item.price) return { ok: false, reason: 'not-enough', state };
    if (next.money - item.price !== q.answer) return { ok: false, reason: 'stale', state };
    next.money -= item.price;
    next.solved += 1;
    if (item.id === 'water') next.water += 1;
    else if (item.id === 'fertilizer') next.fertilizer += 1;
    else if (item.id === 'pesticide') next.pesticide += 1;
    else next.goods[item.id] = (next.goods[item.id] || 0) + 1;
    next.jobCursor = (next.jobCursor + 1) % JOBS.length;
    return { ok: true, state: next, gain: { coins: -item.price, item: item.id } };
  }

  if (q.kind === 'robot') {
    const cost = q.meta.cost ?? getRobotCost(settings);
    const applesGain = getApplesPerHarvest(settings);
    if (next.treeStage !== 5) return { ok: false, reason: 'not-ripe', state };
    if (next.money < cost) return { ok: false, reason: 'not-enough', state };
    if (next.money - cost !== q.answer) return { ok: false, reason: 'stale', state };
    next.money -= cost;
    next.apples += applesGain;
    next.treeStage = 0;
    next.cycles += 1;
    next.solved += 1;
    next.jobCursor = (next.jobCursor + 1) % JOBS.length;
    return { ok: true, state: next, gain: { coins: -cost, apples: applesGain } };
  }

  return { ok: false, reason: 'unknown-kind', state };
}

export function waterTree(state: GameState): { ok: boolean; reason?: string; state: GameState } {
  if (state.treeStage > 2) return { ok: false, reason: 'wrong-stage', state };
  if (state.water < 1) return { ok: false, reason: 'no-item', state };
  const next = cloneState(state);
  next.water -= 1;
  next.treeStage += 1;
  return { ok: true, state: next };
}

export function useFertilizer(state: GameState): { ok: boolean; reason?: string; state: GameState } {
  if (state.treeStage !== 3) return { ok: false, reason: 'wrong-stage', state };
  if (state.fertilizer < 1) return { ok: false, reason: 'no-item', state };
  const next = cloneState(state);
  next.fertilizer -= 1;
  next.treeStage = 4;
  return { ok: true, state: next };
}

export function usePesticide(state: GameState): { ok: boolean; reason?: string; state: GameState } {
  if (state.treeStage !== 4) return { ok: false, reason: 'wrong-stage', state };
  if (state.pesticide < 1) return { ok: false, reason: 'no-item', state };
  const next = cloneState(state);
  next.pesticide -= 1;
  next.treeStage = 5;
  return { ok: true, state: next };
}

const WATER_STEP_SPEECH = [
  '苹果树睡醒了，它好渴呀，我们给它浇浇水吧！',
  '小嫩芽长出来啦！再给它浇点水，让它快快长大。',
  '苹果树开花啦！浇点水，小蜜蜂就会来帮忙授粉，结出小苹果。',
];
const WATER_BUY_SPEECH = [
  '苹果树睡醒了，它好渴呀。可是家里没有水了，去集市买一桶水吧，要1个硬币。',
  '小嫩芽长出来啦，要多浇水。家里没有水了，去集市买一桶水吧，要1个硬币。',
  '苹果树开花啦，要浇点水。家里没有水了，去集市买一桶水吧，要1个硬币。',
];

export function getOrchardStep(state: GameState, settings: GameSettings = DEFAULT_SETTINGS): OrchardStep {
  const job = JOBS[state.jobCursor] || JOBS[0];
  const robotCost = getRobotCost(settings);
  const earnBase = { kind: 'earn' as const, canDo: false, label: '去赚硬币', go: job.scene };

  if (state.treeStage <= 2) {
    const st = state.treeStage;
    if (state.water > 0) {
      return { kind: 'water', canDo: true, label: '浇水', go: null, speech: WATER_STEP_SPEECH[st] };
    }
    if (state.money >= WATER_PRICE) {
      return { kind: 'buy-water', canDo: false, label: '去集市买水', go: 'market', speech: WATER_BUY_SPEECH[st] };
    }
    return { ...earnBase, speech: '买水要1个硬币，硬币还不够，先去干活赚硬币吧！' };
  }
  if (state.treeStage === 3) {
    if (state.fertilizer > 0) {
      return {
        kind: 'fertilize',
        canDo: true,
        label: '施化肥',
        go: null,
        speech: '小苹果结出来啦！给苹果树施点肥，小苹果才能长得又大又甜。',
      };
    }
    if (state.money >= FERTILIZER_PRICE) {
      return {
        kind: 'buy-fertilizer',
        canDo: false,
        label: '去集市买化肥',
        go: 'market',
        speech: '小苹果结出来啦，要施肥才能长大。可是家里没有化肥了，去集市买一袋吧，要2个硬币。',
      };
    }
    return { ...earnBase, speech: '买化肥要2个硬币，硬币还不够，先去干活赚硬币吧！' };
  }
  if (state.treeStage === 4) {
    if (state.pesticide > 0) {
      return {
        kind: 'pesticide',
        canDo: true,
        label: '打农药',
        go: null,
        speech: '苹果长大啦！小虫子想来偷吃，快给苹果树打点农药，赶走小虫子。',
      };
    }
    if (state.money >= PESTICIDE_PRICE) {
      return {
        kind: 'buy-pesticide',
        canDo: false,
        label: '去集市买农药',
        go: 'market',
        speech: '苹果长大啦，小虫子想来偷吃。家里没有农药了，去集市买一瓶吧，要2个硬币。',
      };
    }
    return { ...earnBase, speech: '买农药要2个硬币，硬币还不够，先去干活赚硬币吧！' };
  }
  if (state.money >= robotCost) {
    return {
      kind: 'robot',
      canDo: true,
      label: '请机器人摘苹果',
      go: null,
      speech: `红彤彤的苹果成熟啦！请机器人来帮忙摘苹果吧，要花${robotCost}个硬币。点一点机器人，它还会和你说话哦。`,
    };
  }
  return { ...earnBase, speech: `请机器人摘苹果要${robotCost}个硬币，硬币还不够，先去干活赚硬币吧！` };
}

export function getGuide(state: GameState, settings: GameSettings = DEFAULT_SETTINGS): VillageGuide {
  const moneyMax = getMoneyMax(settings);
  const job = JOBS[state.jobCursor] || JOBS[0];

  if (state.apples > 0) {
    if (state.money < moneyMax) {
      return {
        place: 'market',
        label: '去集市卖苹果',
        action: '卖苹果',
        speech: `篮子里有${state.apples}个苹果，快去集市卖苹果吧！一个苹果能卖一个硬币。`,
      };
    }
    return {
      place: 'market',
      label: '去集市买点东西',
      action: '买点东西',
      speech: `存钱罐装满${moneyMax}个硬币啦！先去集市买点东西，腾出地方，再来卖苹果吧。`,
    };
  }

  if (state.treeStage === 5) {
    const robotCost = getRobotCost(settings);
    if (state.money >= robotCost) {
      return {
        place: 'orchard',
        label: '去果园请机器人',
        action: '请机器人摘苹果',
        speech: '红彤彤的苹果成熟啦！快去果园，请机器人帮忙摘苹果吧。',
      };
    }
    return {
      place: job.scene,
      label: job.arrowLabel,
      action: job.jobTitle,
      jobId: job.id,
      speech: `请机器人摘苹果要${robotCost}个硬币，小宝的硬币还不够。先去${job.sceneName}${job.jobTitle}，赚点硬币吧！`,
    };
  }

  if (state.treeStage === 3) {
    if (state.fertilizer > 0) {
      return {
        place: 'orchard',
        label: '去果园施肥',
        action: '给苹果树施肥',
        speech: '家里已经有化肥啦！快去果园，给苹果树施点肥吧。',
      };
    }
    if (state.money >= FERTILIZER_PRICE) {
      return {
        place: 'market',
        label: '去集市买化肥',
        action: '买化肥',
        speech: '小苹果结出来啦，需要施肥。去集市买一袋化肥吧，要2个硬币。',
      };
    }
    return {
      place: job.scene,
      label: job.arrowLabel,
      action: job.jobTitle,
      jobId: job.id,
      speech: `买化肥要2个硬币，小宝的硬币还不够。先去${job.sceneName}${job.jobTitle}，赚点硬币吧！`,
    };
  }

  if (state.treeStage === 4) {
    if (state.pesticide > 0) {
      return {
        place: 'orchard',
        label: '去果园打农药',
        action: '给苹果树打农药',
        speech: '家里已经有农药啦！快去果园，给苹果树打点农药，赶走小虫子吧。',
      };
    }
    if (state.money >= PESTICIDE_PRICE) {
      return {
        place: 'market',
        label: '去集市买农药',
        action: '买农药',
        speech: '苹果长大啦，要打农药赶走小虫子。去集市买一瓶农药吧，要2个硬币。',
      };
    }
    return {
      place: job.scene,
      label: job.arrowLabel,
      action: job.jobTitle,
      jobId: job.id,
      speech: `买农药要2个硬币，小宝的硬币还不够。先去${job.sceneName}${job.jobTitle}，赚点硬币吧！`,
    };
  }

  if (state.treeStage <= 2) {
    const st = state.treeStage;
    if (state.water > 0) {
      const speeches = [
        '春天到啦，苹果树睡醒了，可是它好渴呀。快去果园，给苹果树浇浇水吧！',
        '苹果树长出了小嫩芽，快去果园，再给它浇点水吧！',
        '苹果树开花啦，粉白色的小花真漂亮！快去果园，给它浇点水吧。',
      ];
      return { place: 'orchard', label: '去果园浇水', action: '给苹果树浇水', speech: speeches[st] };
    }
    if (state.money >= WATER_PRICE) {
      const buySpeeches = [
        '苹果树睡醒了，要喝水才能发芽。家里没有水了，去集市买一桶水吧，要1个硬币。',
        '苹果树长出了小嫩芽，要多浇水。去集市买一桶水吧，要1个硬币。',
        '苹果树开花啦，要浇点水。去集市买一桶水吧，要1个硬币。',
      ];
      return { place: 'market', label: '去集市买水', action: '买水', speech: buySpeeches[st] };
    }
    return {
      place: job.scene,
      label: job.arrowLabel,
      action: job.jobTitle,
      jobId: job.id,
      speech: `买水要1个硬币，小宝的硬币还不够。先去${job.sceneName}${job.jobTitle}，赚点硬币吧！`,
    };
  }

  if (state.money >= moneyMax) {
    return {
      place: 'market',
      label: '去集市买点东西',
      action: '买点东西',
      speech: `存钱罐装满${moneyMax}个硬币啦！去集市看看，需要买点什么吧。`,
    };
  }

  return {
    place: job.scene,
    label: job.arrowLabel,
    action: job.jobTitle,
    jobId: job.id,
    speech: `去${job.sceneName}${job.jobTitle}吧！每答对一题，赚2个硬币。`,
  };
}
