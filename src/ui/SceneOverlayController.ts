import {
  getMoneyMax,
  getOrchardStep,
  JOBS,
  jobByScene,
  MARKET_ITEMS,
  PLACE_NAMES,
  TREE_STAGES,
} from '../core/mathEngine';
import type { GameSettings, GameState, JobId, MarketItemId, PlaceId, VillageGuide } from '../core/types';
import { t } from '../i18n';
import { iconSvg } from './icons';

export interface SceneOverlayCallbacks {
  isLocked: () => boolean;
  onContinue: () => void;
  onStartNew: () => void;
  onGoMap: () => void;
  onGoPlace: (place: PlaceId) => void;
  onOrchardAction: (action: 'water' | 'fertilize' | 'pesticide' | 'robot') => void;
  onOpenNumberBond: () => void;
  onSellApples: () => void;
  onBuyItem: (itemId: MarketItemId) => void;
  onOpenCompare: (itemId?: MarketItemId) => void;
  onDoJob: (jobId: JobId) => void;
  onOpenCountPick: (jobId: JobId) => void;
  onHomeToy: (toy: 'coin' | 'apple' | 'water' | 'milk' | 'bread' | 'ball' | 'firework') => void;
  onNarrate: (text: string) => void;
  onTap: () => void;
}

/**
 * Renders the HTML HUD overlay for Start, Map, and all 6 Village Places
 * (Orchard, Market, Playable Home, and Job scenes), keeping main.ts clean and modular.
 */
export class SceneOverlayController {
  private el: HTMLElement;
  private cb: SceneOverlayCallbacks;

  constructor(el: HTMLElement, cb: SceneOverlayCallbacks) {
    this.el = el;
    this.cb = cb;
  }

  renderStart(hasExistingSave: boolean, settings: GameSettings): void {
    const loc = settings.locale;
    this.el.innerHTML = `
      <div class="start-hero">
        <div class="start-badge">${iconSvg('star')}<span>${t(loc, 'startBadge')}</span></div>
        <h1 class="start-title">${t(loc, 'appTitle')}</h1>
      </div>
      <div class="start-actions">
        ${
          hasExistingSave
            ? `<button type="button" class="btn btn-green" id="btn-continue">${t(loc, 'continuePlay')}</button>`
            : ''
        }
        <button type="button" class="btn btn-primary" id="btn-start">${hasExistingSave ? t(loc, 'newGame') : t(loc, 'startGame')}</button>
      </div>
    `;

    this.el.querySelector('#btn-continue')?.addEventListener('click', () => this.cb.onContinue());
    this.el.querySelector('#btn-start')?.addEventListener('click', () => this.cb.onStartNew());
  }

  renderMap(guide: VillageGuide, settings: GameSettings): void {
    const loc = settings.locale;
    this.el.innerHTML = `
      <div class="map-bar">
        <div class="scene-sub-pill">${t(loc, 'nextStepPrefix')}${guide.label}</div>
        <button type="button" class="btn btn-primary map-guide-btn" id="btn-go-guide">${t(loc, 'takeMeThere')}${guide.label}</button>
      </div>
      <div></div>
    `;

    this.el.querySelector('#btn-go-guide')?.addEventListener('click', () => {
      this.cb.onTap();
      this.cb.onGoPlace(guide.place);
    });
  }

  renderPlace(place: PlaceId, state: GameState, settings: GameSettings): void {
    const loc = settings.locale;
    const backBtn = `<button type="button" class="scene-back-btn" id="btn-back">${iconSvg('home')}<span>${t(loc, 'backToVillage')}</span></button>`;

    if (place === 'orchard') {
      this.renderOrchard(backBtn, state, settings);
    } else if (place === 'market') {
      this.renderMarket(backBtn, state, settings);
    } else if (place === 'home') {
      this.renderHome(backBtn, state, settings);
    } else {
      this.renderJob(place, backBtn, state, settings);
    }

    this.el.querySelector('#btn-back')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onGoMap();
    });
  }

  private renderOrchard(backBtn: string, state: GameState, settings: GameSettings): void {
    const step = getOrchardStep(state, settings);
    const dots = TREE_STAGES.map((st) => {
      const cls = st.id === state.treeStage ? 'is-now' : st.id < state.treeStage ? 'is-done' : '';
      return `<span class="stage-dot ${cls}">${st.emoji} ${st.name}</span>`;
    }).join('');

    this.el.innerHTML = `
      <div class="scene-top">
        ${backBtn}
        <div class="stage-strip">${dots}</div>
      </div>
      <div class="scene-bottom">
        <div class="scene-cta-row">
          <button type="button" class="btn ${step.canDo ? 'btn-green' : 'btn-primary'}" id="btn-orchard-act">
            ${step.label}
          </button>
          <button type="button" class="btn btn-blue" id="btn-explore-bond">${t(settings.locale, 'toyBearRabbit')}</button>
        </div>
      </div>
    `;

    this.el.querySelector('#btn-explore-bond')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onOpenNumberBond();
    });

    this.el.querySelector('#btn-orchard-act')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      if (step.go) {
        this.cb.onGoPlace(step.go);
      } else if (
        step.kind === 'water' ||
        step.kind === 'fertilize' ||
        step.kind === 'pesticide' ||
        step.kind === 'robot'
      ) {
        this.cb.onOrchardAction(step.kind);
      }
    });

    this.cb.onNarrate(step.speech);
  }

  private renderMarket(backBtn: string, state: GameState, settings: GameSettings): void {
    const moneyMax = getMoneyMax(settings);
    const canSell = state.apples > 0 && state.money < moneyMax;
    const sellHint =
      state.apples === 0
        ? '篮子里还没有苹果'
        : state.money >= moneyMax
          ? `存钱罐装满 ${moneyMax} 个硬币啦，先买点东西吧`
          : `篮子里有 ${state.apples} 个苹果，1 个卖 1 硬币`;

    const cards = MARKET_ITEMS.map((item) => {
      const afford = state.money >= item.price;
      return `
        <button type="button" class="market-card${afford ? '' : ' is-disabled'}" data-item="${item.id}">
          ${iconSvg(item.id)}
          <span class="mc-info">
            <span class="mc-name">${item.name}</span>
            <span class="mc-price">${afford ? `${item.price} 个硬币` : '点我比比还差几个'}</span>
          </span>
        </button>
      `;
    }).join('');

    this.el.innerHTML = `
      <div class="scene-top">
        ${backBtn}
        <div class="scene-sub-pill">集市 · 逛一逛买喜欢的宝贝吧</div>
      </div>
      <div class="market-panel interactive-panel">
        <div class="market-sell-row">
          <span class="mc-name">${iconSvg('apple')} ${sellHint}</span>
          <div class="market-row-btns">
            <button type="button" class="btn btn-blue market-cmp-btn" id="btn-explore-compare">${t(settings.locale, 'toyCoinLineup')}</button>
            <button type="button" class="btn btn-green" id="btn-sell" ${canSell ? '' : 'disabled'}>卖苹果</button>
          </div>
        </div>
        <div class="market-grid">${cards}</div>
      </div>
    `;

    this.el.querySelector('#btn-explore-compare')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onOpenCompare();
    });

    this.el.querySelector('#btn-sell')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onSellApples();
    });

    this.el.querySelectorAll<HTMLButtonElement>('.market-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (this.cb.isLocked()) return;
        const id = card.dataset.item as MarketItemId;
        const item = MARKET_ITEMS.find((i) => i.id === id);
        if (!item) return;
        this.cb.onTap();
        if (state.money < item.price) {
          this.cb.onOpenCompare(id);
          return;
        }
        this.cb.onBuyItem(id);
      });
    });

    this.cb.onNarrate(
      canSell
        ? `欢迎来到集市！篮子里有${state.apples}个苹果，可以卖掉换硬币，也可以买水、化肥、农药和小零食。`
        : '欢迎来到集市！点一点想买的东西，带回家一起玩吧。',
    );
  }

  private renderHome(backBtn: string, state: GameState, settings: GameSettings): void {
    const loc = settings.locale;
    this.el.innerHTML = `
      <div class="scene-top">
        ${backBtn}
        <div class="scene-sub-pill">${t(loc, 'homeTitle')}</div>
      </div>
      <div class="home-panel interactive-panel">
        <div class="home-head-row">
          <h3 class="home-title">家里的宝贝（已种出 ${state.cycles} 棵大苹果树）</h3>
          <button type="button" class="btn btn-primary home-firework-btn" id="btn-home-firework">${t(loc, 'homeFirework')}</button>
        </div>
        <div class="home-grid">
          <button type="button" class="home-card is-toy" data-toy="coin">${iconSvg('coin')}<span>硬币 ${state.money}</span><small>点我听叮当声</small></button>
          <button type="button" class="home-card is-toy" data-toy="apple">${iconSvg('apple')}<span>苹果 ${state.apples}</span><small>红彤彤大苹果</small></button>
          <button type="button" class="home-card is-toy" data-toy="water">${iconSvg('water')}<span>水 ${state.water} 桶</span><small>哗啦啦浇果树</small></button>
          <button type="button" class="home-card is-toy" data-toy="milk">${iconSvg('milk')}<span>牛奶 ${state.goods.milk}</span><small>点我咕咚喝一口</small></button>
          <button type="button" class="home-card is-toy" data-toy="bread">${iconSvg('bread')}<span>面包 ${state.goods.bread}</span><small>点我咔哧咬一口</small></button>
          <button type="button" class="home-card is-toy" data-toy="ball">${iconSvg('ball')}<span>小皮球 ${state.goods.ball}</span><small>点我拍皮球数数</small></button>
        </div>
      </div>
    `;

    this.el.querySelector('#btn-home-firework')?.addEventListener('click', () => {
      this.cb.onHomeToy('firework');
    });

    this.el.querySelectorAll<HTMLButtonElement>('[data-toy]').forEach((card) => {
      card.addEventListener('click', () => {
        card.classList.remove('is-bounce');
        void card.offsetWidth;
        card.classList.add('is-bounce');
        const toy = card.dataset.toy as 'coin' | 'apple' | 'water' | 'milk' | 'bread' | 'ball';
        this.cb.onHomeToy(toy);
      });
    });

    this.cb.onNarrate('欢迎来到小宝的秘密基地！点一点家里的宝贝和烟花，就能一起玩哦！');
  }

  private renderJob(place: PlaceId, backBtn: string, state: GameState, settings: GameSettings): void {
    const job = jobByScene(place) || JOBS[0];
    const moneyMax = getMoneyMax(settings);
    const isFull = state.money >= moneyMax;

    this.el.innerHTML = `
      <div class="scene-top">
        ${backBtn}
        <div class="scene-sub-pill">${PLACE_NAMES[place]} · 玩一玩赚硬币</div>
      </div>
      <div class="scene-bottom">
        <div class="scene-cta-row">
          <button type="button" class="btn btn-primary" id="btn-do-job" ${isFull ? 'disabled' : ''}>
            ${isFull ? '存钱罐满啦，先去花钱吧' : `开始${job.jobTitle}`}
          </button>
          <button type="button" class="btn btn-blue" id="btn-explore-pick">${t(settings.locale, 'toyFillBasket')}</button>
        </div>
      </div>
    `;

    this.el.querySelector('#btn-explore-pick')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onOpenCountPick(job.id);
    });

    this.el.querySelector('#btn-do-job')?.addEventListener('click', () => {
      if (this.cb.isLocked()) return;
      this.cb.onTap();
      this.cb.onDoJob(job.id);
    });

    this.cb.onNarrate(
      isFull
        ? `存钱罐已经装满${moneyMax}个硬币啦，先去集市买点东西，再来干活吧！`
        : `欢迎来到${job.sceneName}！可以点“装满小篮子”玩游戏，也可以开始${job.jobTitle}赚硬币哦！`,
    );
  }
}
