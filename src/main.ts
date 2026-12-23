import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { SoundEngine } from './audio/soundEngine';
import { SpeechManager } from './audio/speech';
import { newLearningProfile, recordAttempt } from './core/adaptive';
import {
  buildCompareChallenge,
  buildCountPickChallenge,
  buildNumberBondChallenge,
  type ExploreChallenge,
} from './core/exploreEngine';
import {
  applySuccess,
  applyWrong,
  buildBuyQuestion,
  buildRobotQuestion,
  buildSaleQuestion,
  getGuide,
  getMoneyMax,
  getRobotCost,
  makeJobQuestion,
  newState,
  rebuildAfterWrong,
  useFertilizer,
  usePesticide,
  waterTree,
} from './core/mathEngine';
import {
  clearProfile,
  clearSave,
  initStorage,
  loadProfile,
  loadSave,
  loadSettings,
  saveGame,
  saveProfile,
  saveSettings,
} from './core/storage';
import type {
  GameSettings,
  GameState,
  LearningProfile,
  MarketItemId,
  PlaceId,
  Question,
  ScreenName,
} from './core/types';
import { GameApp } from './engine/GameApp';
import { MapScene } from './engine/scenes/MapScene';
import { PlaceScene } from './engine/scenes/PlaceScene';
import { StartScene } from './engine/scenes/StartScene';
import { ExploreModal } from './ui/ExploreModal';
import { HudController } from './ui/HudController';
import { NarratorBar } from './ui/NarratorBar';
import { ParentModal } from './ui/ParentModal';
import { QuestionModal } from './ui/QuestionModal';
import { SceneOverlayController } from './ui/SceneOverlayController';

const MAP_RETURN_DELAY = 2000;

const WATER_NARRATION = [
  '哗啦啦，下雨啦！苹果树喝饱了水。',
  '苹果树喝饱了水，小嫩芽使劲往上长！',
  '苹果树喝饱了水，花开得更漂亮啦！',
];

const BUY_DONE_TAIL: Partial<Record<MarketItemId, string>> = {
  water: '快拿去给苹果树浇水吧！',
  milk: '牛奶香香甜甜，回小宝的家就能点着喝哦！',
  bread: '面包松松软软，回小宝的家就能咔哧吃哦！',
  ball: '小皮球拍一拍，回小宝的家就能拍着数数玩哦！',
};

class MathVillageApp {
  private settings: GameSettings = loadSettings();
  private state: GameState = loadSave(this.settings) || newState();
  private hasExistingSave = loadSave(this.settings) !== null;
  private profile: LearningProfile = loadProfile();

  private screen: ScreenName = 'start';
  private currentPlace: PlaceId | null = null;
  private activeQuestion: Question | null = null;
  private wrongCount = 0;
  private ballBounceCount = 0;
  private mapReturnTimer: ReturnType<typeof setTimeout> | null = null;
  private uiLocked = false;

  private engine = new GameApp();
  private speech = new SpeechManager();
  private sound = new SoundEngine();

  private toastEl = document.getElementById('toast-root')!;
  private overlay!: SceneOverlayController;
  private hud!: HudController;
  private narrator!: NarratorBar;
  private questionModal!: QuestionModal;
  private exploreModal!: ExploreModal;
  private parentModal!: ParentModal;

  async start(): Promise<void> {
    registerSW({ immediate: true });
    await initStorage();

    this.settings = loadSettings();
    const existing = loadSave(this.settings);
    this.hasExistingSave = existing !== null;
    this.state = existing || newState();
    this.profile = loadProfile();

    this.sound.setSoundOn(this.settings.soundOn);
    this.sound.setBgmOn(this.settings.bgmOn);

    this.narrator = new NarratorBar(document.getElementById('narrator')!, (txt) => {
      this.sound.tap();
      this.speech.speak(txt);
    });

    this.speech.init((speaking) => this.narrator.setSpeaking(speaking));
    this.speech.setEnabled(this.settings.soundOn);
    this.speech.setRate(this.settings.speechRate);
    this.speech.setLocale(this.settings.locale);

    this.hud = new HudController(document.getElementById('hud')!, {
      onSpeakChip: (text) => {
        this.sound.tap();
        this.narrate(text);
      },
      onToggleSound: () => {
        this.settings = { ...this.settings, soundOn: !this.settings.soundOn };
        saveSettings(this.settings);
        this.sound.setSoundOn(this.settings.soundOn);
        this.speech.setEnabled(this.settings.soundOn);
        this.hud.render(this.state, this.settings);
        if (this.settings.soundOn) this.sound.tap();
      },
      onToggleBgm: () => {
        this.settings = { ...this.settings, bgmOn: !this.settings.bgmOn };
        saveSettings(this.settings);
        this.sound.setBgmOn(this.settings.bgmOn);
        this.sound.tap();
        this.hud.render(this.state, this.settings);
      },
      onOpenParent: () => {
        this.sound.tap();
        this.speech.stop();
        this.parentModal.open(this.state, this.settings, this.profile);
      },
    });

    this.overlay = new SceneOverlayController(document.getElementById('ui-overlay')!, {
      isLocked: () => this.uiLocked,
      onContinue: () => {
        this.sound.unlock();
        this.sound.tap();
        this.goMap();
      },
      onStartNew: () => {
        this.sound.unlock();
        this.sound.tap();
        this.state = newState();
        saveGame(this.state);
        const guide = getGuide(this.state, this.settings);
        this.goMap(`欢迎来到小宝的数学村！小宝有一座红色的小房子，赚到的硬币都放在那里。${guide.speech}`);
      },
      onGoMap: () => this.goMap(),
      onGoPlace: (place) => this.goPlace(place),
      onOrchardAction: (action) => {
        if (action === 'robot') {
          const q = buildRobotQuestion(this.state, this.settings);
          if (q) this.openQuestion(q);
        } else {
          this.doOrchardAction(action);
        }
      },
      onOpenNumberBond: () => this.exploreModal.open(buildNumberBondChallenge(this.settings)),
      onSellApples: () => {
        const q = buildSaleQuestion(this.state, { settings: this.settings });
        if (q) this.openQuestion(q);
      },
      onBuyItem: (itemId) => {
        const q = buildBuyQuestion(this.state, itemId, this.settings);
        if (q) this.openQuestion(q);
      },
      onOpenCompare: (itemId) => {
        const ch = itemId
          ? buildCompareChallenge({ money: this.state.money, itemId, settings: this.settings })
          : buildCompareChallenge({ settings: this.settings });
        this.exploreModal.open(ch);
      },
      onDoJob: (jobId) => {
        const q = makeJobQuestion(this.state, { jobId, settings: this.settings, profile: this.profile });
        if (q) this.openQuestion(q);
      },
      onOpenCountPick: (jobId) => this.exploreModal.open(buildCountPickChallenge(jobId, this.settings)),
      onHomeToy: (toy) => this.handleHomeToy(toy),
      onNarrate: (text) => this.narrate(text),
      onTap: () => this.sound.tap(),
    });

    this.questionModal = new QuestionModal(document.getElementById('question-modal')!, {
      onAnswer: (chosen, q) => void this.handleAnswer(chosen, q),
      onClose: () => {
        this.activeQuestion = null;
        this.questionModal.close();
        this.speech.stop();
      },
      onSpeak: (text) => this.speech.speak(text),
      onTap: () => this.sound.tap(),
      onPop: () => this.sound.pop(),
      onScalePop: (step) => this.sound.scalePop(step),
    });

    this.exploreModal = new ExploreModal(document.getElementById('explore-modal')!, {
      onComplete: (challenge) => this.handleExploreComplete(challenge),
      onClose: () => this.speech.stop(),
      onSpeak: (text) => this.speech.speak(text),
      onTap: () => this.sound.tap(),
      onPop: () => this.sound.pop(),
      onScalePop: (step) => this.sound.scalePop(step),
      onBoing: () => this.sound.playfulBoing(),
      onCorrect: () => this.sound.correct(),
    });

    this.parentModal = new ParentModal(document.getElementById('parent-modal')!, {
      onUpdateSettings: (next) => {
        this.settings = next;
        saveSettings(next);
        this.sound.setSoundOn(next.soundOn);
        this.sound.setBgmOn(next.bgmOn);
        this.speech.setEnabled(next.soundOn);
        this.speech.setRate(next.speechRate);
        this.speech.setLocale(next.locale);
        this.hud.render(this.state, this.settings);
      },
      onResetGame: () => {
        clearSave();
        this.state = newState();
        this.hasExistingSave = false;
        saveGame(this.state);
        this.goMap('重新开始啦！我们一起再种一棵大苹果树吧！');
      },
      onResetProfile: () => {
        clearProfile();
        this.profile = newLearningProfile();
        saveProfile(this.profile);
      },
      onImportData: (payload) => {
        if (payload.settings) {
          this.settings = payload.settings;
          saveSettings(this.settings);
          this.speech.setLocale(this.settings.locale);
        }
        if (payload.state) {
          this.state = payload.state;
          saveGame(this.state);
        }
        if (payload.profile) {
          this.profile = payload.profile;
          saveProfile(this.profile);
        }
        this.hud.render(this.state, this.settings);
        if (this.screen === 'map') this.goMap('备份已恢复好啦！');
      },
      onClose: () => {
        this.hud.render(this.state, this.settings);
        if (this.screen === 'start') this.overlay.renderStart(this.hasExistingSave, this.settings);
        else if (this.screen === 'map') this.overlay.renderMap(getGuide(this.state, this.settings), this.settings);
        else if (this.currentPlace) this.overlay.renderPlace(this.currentPlace, this.state, this.settings);
      },
    });

    await this.engine.init(document.getElementById('canvas-root')!);
    this.showStartScreen();
  }

  private narrate(text: string): void {
    this.narrator.show(text);
    this.speech.speak(text);
  }

  private clearReturnTimer(): void {
    if (this.mapReturnTimer) {
      clearTimeout(this.mapReturnTimer);
      this.mapReturnTimer = null;
    }
    this.toastEl.innerHTML = '';
    this.uiLocked = false;
  }

  private scheduleReturnToMap(): void {
    this.clearReturnTimer();
    this.uiLocked = true;
    this.toastEl.innerHTML = `<div class="return-pill" id="return-pill">回村子喽～</div>`;
    this.mapReturnTimer = setTimeout(() => {
      this.toastEl.innerHTML = '';
      this.uiLocked = false;
      this.goMap();
    }, MAP_RETURN_DELAY);
  }

  private showStartScreen(): void {
    this.clearReturnTimer();
    this.screen = 'start';
    this.currentPlace = null;
    this.hud.setVisible(false);
    this.narrator.setVisible(false);
    this.engine.setScene(new StartScene());
    this.overlay.renderStart(this.hasExistingSave, this.settings);
  }

  private goMap(customSpeech?: string): void {
    this.clearReturnTimer();
    this.screen = 'map';
    this.currentPlace = null;
    this.hud.setVisible(true);
    this.hud.render(this.state, this.settings);

    const guide = getGuide(this.state, this.settings);
    const mapScene = new MapScene((place) => {
      if (this.uiLocked) return;
      this.sound.tap();
      this.goPlace(place);
    });
    mapScene.setTreeStage(this.state.treeStage);
    mapScene.setGuide(guide);
    this.engine.setScene(mapScene);

    this.overlay.renderMap(guide, this.settings);
    this.narrate(customSpeech || `回到村子里啦。${guide.speech}`);
  }

  private goPlace(place: PlaceId): void {
    this.clearReturnTimer();
    this.screen = 'scene';
    this.currentPlace = place;
    if (place === 'home') this.ballBounceCount = 0;
    this.hud.setVisible(true);
    this.hud.render(this.state, this.settings);

    const robotCost = getRobotCost(this.settings);
    const scene = new PlaceScene(place, this.state, {
      onRobotClick: () => {
        this.sound.robotBeep();
        if (this.state.treeStage === 5 && this.state.money >= robotCost) {
          this.narrate('需要我帮忙摘苹果吗？点一下请机器人摘苹果，我就帮你把红苹果全摘下来！');
        } else if (this.state.treeStage === 5) {
          this.narrate(`需要我帮忙摘苹果吗？请我摘苹果要 ${robotCost} 个硬币，先去赚够硬币再来找我吧！`);
        } else {
          this.narrate('需要我帮忙摘苹果吗？等苹果树结出红彤彤的大苹果，我再来帮你摘！');
        }
      },
    });
    this.engine.setScene(scene);
    this.overlay.renderPlace(place, this.state, this.settings);
  }

  private handleHomeToy(toy: 'coin' | 'apple' | 'water' | 'milk' | 'bread' | 'ball' | 'firework'): void {
    if (toy === 'firework') {
      this.sound.win();
      this.engine.burstParticles(640, 260, 'confetti', 40);
      this.engine.burstParticles(520, 300, 'sparkle', 24);
      this.narrate('砰啪！五颜六色的小烟花飞上天啦！');
    } else if (toy === 'coin') {
      this.sound.coin();
      this.engine.burstParticles(640, 320, 'coin', 10);
      this.narrate(`叮当叮当！存钱罐里有 ${this.state.money} 个闪亮亮的硬币！`);
    } else if (toy === 'apple') {
      this.sound.scalePop(Math.max(1, Math.min(8, this.state.apples || 1)));
      this.engine.burstParticles(640, 320, 'sparkle', 14);
      this.narrate(
        this.state.apples > 0
          ? `篮子里有 ${this.state.apples} 个红彤彤的大苹果，闻起来香喷喷的！`
          : '篮子里还没有苹果，去苹果园照顾小树吧！',
      );
    } else if (toy === 'water') {
      this.sound.water();
      this.engine.burstParticles(640, 300, 'water', 20);
      this.narrate(`哗啦啦！家里有 ${this.state.water} 桶清凉凉的水。`);
    } else if (toy === 'milk') {
      this.sound.gulp();
      this.engine.burstParticles(640, 320, 'sparkle', 16);
      this.narrate(
        this.state.goods.milk > 0
          ? '咕咚咕咚！小宝喝了一口香甜的牛奶，真好喝呀！'
          : '家里还没有牛奶呢，去集市买一盒香香的牛奶吧！',
      );
    } else if (toy === 'bread') {
      this.sound.gulp();
      this.engine.burstParticles(640, 320, 'confetti', 16);
      this.narrate(
        this.state.goods.bread > 0
          ? '咔哧咔哧！松松软软的面包真好吃呀！'
          : '家里还没有面包呢，去集市买一个香喷喷的面包吧！',
      );
    } else if (toy === 'ball') {
      if (this.state.goods.ball > 0) {
        this.ballBounceCount = (this.ballBounceCount % 10) + 1;
        this.sound.scalePop(this.ballBounceCount);
        this.engine.burstParticles(640, 300, 'sparkle', 18);
        this.narrate(`砰！拍皮球，第 ${this.ballBounceCount} 下！`);
      } else {
        this.sound.playfulBoing();
        this.narrate('去集市买一个小皮球，就能在家里拍着数数玩啦！');
      }
    }
  }

  private doOrchardAction(action: 'water' | 'fertilize' | 'pesticide'): void {
    const prevStage = this.state.treeStage;
    const res =
      action === 'water'
        ? waterTree(this.state)
        : action === 'fertilize'
          ? useFertilizer(this.state)
          : usePesticide(this.state);

    if (!res.ok) return;
    this.state = res.state;
    saveGame(this.state);

    const placeScene = this.engine.getScene<PlaceScene>();
    placeScene?.refreshTreeStage(this.state.treeStage);

    if (action === 'water') {
      this.sound.water();
      this.engine.burstParticles(640, 260, 'water', 32);
      this.hud.render(this.state, this.settings, ['water']);
      this.narrate(WATER_NARRATION[prevStage] || '苹果树喝饱了水！');
    } else if (action === 'fertilize') {
      this.sound.win();
      this.engine.burstParticles(640, 350, 'sparkle', 28);
      this.hud.render(this.state, this.settings, ['fertilizer']);
      this.narrate('施好化肥啦！小苹果吸饱了营养，变得又大又圆！');
    } else {
      this.sound.win();
      this.engine.burstParticles(640, 330, 'mist', 30);
      this.hud.render(this.state, this.settings, ['pesticide']);
      this.narrate('打完农药，小虫子全跑光啦！红彤彤的大苹果熟啦！');
    }

    this.scheduleReturnToMap();
  }

  private openQuestion(q: Question): void {
    this.activeQuestion = q;
    this.wrongCount = 0;
    this.questionModal.open(q, this.state.money, 0);
    this.speech.speak(`${q.text} ${q.exprSpeech} 等于几？`);
  }

  private handleExploreComplete(challenge: ExploreChallenge): void {
    const moneyMax = getMoneyMax(this.settings);
    const reward = this.state.money < moneyMax ? 1 : 0;
    if (reward > 0) {
      this.state = {
        ...this.state,
        money: this.state.money + reward,
        solved: this.state.solved + 1,
      };
      saveGame(this.state);
      this.sound.coin();
      this.engine.burstParticles(640, 320, 'coin', 10);
    }
    this.engine.burstParticles(640, 340, 'confetti', 30);
    this.hud.render(this.state, this.settings, reward > 0 ? ['coin'] : []);

    const modeTitle =
      challenge.mode === 'count-pick'
        ? '装满小篮子'
        : challenge.mode === 'number-bond'
          ? '小熊小兔分苹果派对'
          : '硬币排排队';
    const rewardTail = reward > 0 ? `，奖励小宝 ${reward} 个硬币！` : '，小宝真是个数学小达人！';
    if (this.currentPlace) {
      this.overlay.renderPlace(this.currentPlace, this.state, this.settings);
    }
    this.narrate(`完成${modeTitle}啦${rewardTail}`);
  }

  private async handleAnswer(chosen: number, q: Question): Promise<void> {
    if (!this.activeQuestion) return;
    this.questionModal.setLocked(true);

    if (chosen === q.answer) {
      this.sound.correct();
      const res = applySuccess(this.state, q, this.settings);
      if (!res.ok) {
        this.questionModal.close();
        this.activeQuestion = null;
        return;
      }

      this.state = res.state;
      this.profile = recordAttempt(this.profile, {
        pattern: q.pattern,
        correct: true,
        exprText: q.exprText,
        answer: q.answer,
        chosen,
        harvestedCycle: q.kind === 'robot',
      });
      saveGame(this.state);
      saveProfile(this.profile);

      this.questionModal.showFeedback('ok', `答对啦！就是 ${q.answer}！`);
      this.engine.burstParticles(640, 340, 'confetti', 34);
      if ((res.gain?.coins ?? 0) > 0) {
        this.sound.coin();
        this.engine.burstParticles(640, 320, 'coin', 14);
      }

      await new Promise((r) => setTimeout(r, 850));
      this.questionModal.close();
      this.activeQuestion = null;

      const bumps: string[] = [];
      if (res.gain?.coins) bumps.push('coin');
      if (res.gain?.apples) bumps.push('apple');
      if (res.gain?.item && ['water', 'fertilizer', 'pesticide'].includes(res.gain.item)) {
        bumps.push(res.gain.item);
      }
      this.hud.render(this.state, this.settings, bumps);

      if (q.kind === 'robot') {
        const ps = this.engine.getScene<PlaceScene>();
        ps?.triggerRobotHarvest();
        ps?.refreshTreeStage(this.state.treeStage);
        this.sound.win();
        this.narrate(`答对啦！机器人伸出机械臂，帮小宝摘了 ${res.gain?.apples} 个大红苹果！`);
      } else if (q.kind === 'job') {
        this.narrate(`太棒啦！答对了！小宝赚到了 ${res.gain?.coins} 个硬币！`);
      } else if (q.kind === 'sell') {
        this.narrate(`卖掉苹果啦！小宝收到了 ${res.gain?.coins} 个硬币！`);
      } else if (q.kind === 'buy' && q.meta.itemId) {
        const tail = BUY_DONE_TAIL[q.meta.itemId] || '已经收进小宝的家里啦！';
        this.narrate(`买到啦！${tail}`);
      }

      this.scheduleReturnToMap();
      return;
    }

    // Wrong answer
    this.sound.playfulBoing();
    this.wrongCount += 1;
    const wrongRes = applyWrong(this.state, this.settings);
    this.state = wrongRes.state;
    this.profile = recordAttempt(this.profile, {
      pattern: q.pattern,
      correct: false,
      exprText: q.exprText,
      answer: q.answer,
      chosen,
    });
    saveGame(this.state);
    saveProfile(this.profile);
    this.hud.render(this.state, this.settings, wrongRes.deducted > 0 ? ['coin'] : []);

    const penaltyMsg =
      wrongRes.deducted > 0
        ? '哎呀差一点点哦，扣掉 1 个硬币，点“一起数一数”再试一次吧！'
        : '哎呀差一点点哦，没关系，点“一起数一数”再试一次吧！';
    this.questionModal.showFeedback('wrong', penaltyMsg);
    this.speech.speak(penaltyMsg);

    await new Promise((r) => setTimeout(r, 1100));

    const rebuilt = rebuildAfterWrong(this.state, q, this.settings);
    if (!rebuilt) {
      this.questionModal.close();
      this.activeQuestion = null;
      this.narrate('硬币不够啦，先去干活赚点硬币，再回来吧！');
      if (this.currentPlace) this.overlay.renderPlace(this.currentPlace, this.state, this.settings);
      return;
    }

    this.activeQuestion = rebuilt;
    this.questionModal.open(rebuilt, this.state.money, this.wrongCount);
  }
}

const app = new MathVillageApp();
void app.start();
