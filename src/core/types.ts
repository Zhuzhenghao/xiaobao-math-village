export type PlaceId = 'home' | 'orchard' | 'cotton' | 'pond' | 'rice' | 'market';
export type JobId = 'cotton' | 'pond' | 'rice';
export type MarketItemId = 'water' | 'fertilizer' | 'pesticide' | 'milk' | 'bread' | 'ball';

export type IconName =
  | 'xiaobao'
  | 'coin'
  | 'apple'
  | 'water'
  | 'fertilizer'
  | 'pesticide'
  | 'milk'
  | 'bread'
  | 'ball'
  | 'cotton'
  | 'fish'
  | 'rice'
  | 'robot'
  | 'speaker'
  | 'mute'
  | 'restart'
  | 'music'
  | 'parent'
  | 'star'
  | 'check'
  | 'home'
  | 'bulb';

export type MathPattern =
  | 'add2'
  | 'sub2'
  | 'subZero'
  | 'add3'
  | 'sub3'
  | 'addSub'
  | 'subAdd'
  | 'makeTen';

export interface ExprStep {
  op: '+' | '-';
  n: number;
}

export interface MathExpr {
  start: number;
  steps: ExprStep[];
  answer: number;
}

export type QuestionKind = 'job' | 'buy' | 'sell' | 'robot';

export interface Question {
  kind: QuestionKind;
  theme: string;
  icon: IconName;
  objIcon: IconName;
  expr: MathExpr;
  exprText: string;
  exprSpeech: string;
  answer: number;
  text: string;
  pattern: MathPattern;
  maxKeypad: number;
  meta: {
    jobId?: JobId;
    reward?: number;
    itemId?: MarketItemId;
    price?: number;
    sellCount?: number;
    moneyBefore?: number;
    cost?: number;
  };
}

export interface GoodsInventory {
  milk: number;
  bread: number;
  ball: number;
}

export interface JobsDoneCount {
  cotton: number;
  pond: number;
  rice: number;
}

export interface GameState {
  version: number;
  money: number;
  apples: number;
  water: number;
  fertilizer: number;
  pesticide: number;
  treeStage: number; // 0..5
  goods: GoodsInventory;
  jobCursor: number; // 0..2
  jobsDone: JobsDoneCount;
  solved: number;
  wrong: number;
  cycles: number;
}

export type DifficultyRange = 5 | 10 | 20;
export type AgePreset = 'age4' | 'age5' | 'age6';
export type Locale = 'zh-CN' | 'en-US';

export interface GameSettings {
  maxNumber: DifficultyRange;
  allowThreeTerms: boolean;
  wrongPenalty: boolean;
  adaptiveFocus: boolean;
  soundOn: boolean;
  bgmOn: boolean;
  speechRate: number;
  locale: Locale;
}

export interface SkillStat {
  attempts: number;
  correct: number;
  streak: number;
  lastSeenAt: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  solved: number;
  wrong: number;
  cycles: number;
}

export interface MistakeRecord {
  exprText: string;
  answer: number;
  chosen: number;
  pattern: MathPattern;
  at: number;
}

export interface LearningProfile {
  skills: Record<MathPattern, SkillStat>;
  daily: Record<string, DailyLog>;
  recentMistakes: MistakeRecord[];
  bestStreak: number;
  currentStreak: number;
}

export interface JobDef {
  id: JobId;
  icon: IconName;
  scene: PlaceId;
  sceneName: string;
  place: string;
  verb: string;
  unit: string;
  noun: string;
  jobTitle: string;
  arrowLabel: string;
  bad: (n: number) => string;
}

export interface MarketItemDef {
  id: MarketItemId;
  name: string;
  label: string;
  price: number;
  kind: 'supply' | 'goods';
  say: string;
}

export interface TreeStageDef {
  id: number;
  name: string;
  emoji: string;
  desc: string;
}

export interface OrchardStep {
  kind: 'water' | 'buy-water' | 'fertilize' | 'buy-fertilizer' | 'pesticide' | 'buy-pesticide' | 'robot' | 'earn';
  canDo: boolean;
  label: string;
  go: PlaceId | null;
  speech: string;
}

export interface VillageGuide {
  place: PlaceId;
  label: string;
  action: string;
  jobId?: JobId;
  speech: string;
}

export type ScreenName = 'start' | 'map' | 'scene';
