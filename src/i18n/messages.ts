export type Locale = 'zh-CN' | 'en-US';

export interface MessageDict {
  appTitle: string;
  startBadge: string;
  continuePlay: string;
  newGame: string;
  startGame: string;
  backToVillage: string;
  nextStepPrefix: string;
  takeMeThere: string;
  toyBearRabbit: string;
  toyFillBasket: string;
  toyCoinLineup: string;
  homeTitle: string;
  homeFirework: string;
  parentCenterTitle: string;
  presetAge4: string;
  presetAge5: string;
  presetAge6: string;
  presetTitle: string;
  presetDesc: string;
  langTitle: string;
  langDesc: string;
}

export const MESSAGES: Record<Locale, MessageDict> = {
  'zh-CN': {
    appTitle: '小宝的数学村',
    startBadge: '4岁数学兴趣启蒙 · 玩具化探索 · 离线可用',
    continuePlay: '继续玩',
    newGame: '新开始',
    startGame: '开始玩',
    backToVillage: '回村子',
    nextStepPrefix: '下一步：',
    takeMeThere: '带我去 · ',
    toyBearRabbit: '🍎 请小熊小兔吃苹果',
    toyFillBasket: '🧺 装满小篮子',
    toyCoinLineup: '🪙 硬币排排队',
    homeTitle: '小宝的秘密基地 · 点一点家里的宝贝一起玩！',
    homeFirework: '🎉 放小烟花',
    parentCenterTitle: '家长中心 · 小宝成长看板',
    presetAge4: '4岁启蒙 (5以内·零惩罚)',
    presetAge5: '5岁进阶 (10以内·两数)',
    presetAge6: '6岁衔接 (20以内·连加减)',
    presetTitle: '一键年龄档位',
    presetDesc: '根据宝宝年龄自动匹配最合适的数字范围与温柔规则',
    langTitle: '界面与语音语言',
    langDesc: '支持中英文切换，社区可轻松扩展更多语言',
  },
  'en-US': {
    appTitle: "Xiaobao's Math Village",
    startBadge: 'Playful Math for Age 4+ · Toy-First · Offline PWA',
    continuePlay: 'Continue',
    newGame: 'New Game',
    startGame: 'Play Now',
    backToVillage: 'Village',
    nextStepPrefix: 'Next: ',
    takeMeThere: 'Go · ',
    toyBearRabbit: '🍎 Bear & Rabbit Apple Party',
    toyFillBasket: '🧺 Fill the Basket',
    toyCoinLineup: '🪙 Coin Line-Up',
    homeTitle: "Xiaobao's Playroom · Tap toys to play!",
    homeFirework: '🎉 Fireworks',
    parentCenterTitle: 'Parent Center · Growth Dashboard',
    presetAge4: 'Age 4 Starter (0-5, Gentle)',
    presetAge5: 'Age 5 Builder (0-10, 2-Term)',
    presetAge6: 'Age 6 Bridge (0-20, 3-Term)',
    presetTitle: 'Age Preset',
    presetDesc: 'Automatically tunes number range and gentle rules for your child',
    langTitle: 'Language & Voice',
    langDesc: 'Switch between Chinese and English (community-extensible)',
  },
};
