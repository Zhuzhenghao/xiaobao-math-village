import { getMoneyMax } from '../core/mathEngine';
import type { GameSettings, GameState } from '../core/types';
import { iconSvg } from './icons';

export interface HudCallbacks {
  onSpeakChip: (text: string) => void;
  onToggleSound: () => void;
  onToggleBgm: () => void;
  onOpenParent: () => void;
}

export class HudController {
  private el: HTMLElement;
  private cb: HudCallbacks;

  constructor(el: HTMLElement, cb: HudCallbacks) {
    this.el = el;
    this.cb = cb;
  }

  setVisible(visible: boolean): void {
    this.el.classList.toggle('is-hidden', !visible);
  }

  render(state: GameState, settings: GameSettings, bumps: string[] = []): void {
    const moneyMax = getMoneyMax(settings);
    this.el.innerHTML = `
      <button class="hud-avatar" type="button" data-say="我是小宝，今年四岁啦！">
        <img class="hud-avatar-img" src="./assets/xiaobao-avatar.png" alt="小宝" /><span>小宝</span>
      </button>
      <button class="hud-chip${state.money === 0 ? ' is-zero' : ''}" id="hud-coin" type="button" data-say="存钱罐里有${state.money}个硬币，最多可以存${moneyMax}个。">
        ${iconSvg('coin')}<span class="hud-meta"><span class="hud-lbl">硬币</span><span class="hud-val">${state.money}<small>/${moneyMax}</small></span></span>
      </button>
      <button class="hud-chip${state.apples === 0 ? ' is-zero' : ''}" id="hud-apple" type="button" data-say="篮子里有${state.apples}个苹果。">
        ${iconSvg('apple')}<span class="hud-meta"><span class="hud-lbl">苹果</span><span class="hud-val">${state.apples}</span></span>
      </button>
      <button class="hud-chip${state.water === 0 ? ' is-zero' : ''}" id="hud-water" type="button" data-say="家里有${state.water}桶水。">
        ${iconSvg('water')}<span class="hud-meta"><span class="hud-lbl">水</span><span class="hud-val">${state.water}</span></span>
      </button>
      <button class="hud-chip${state.fertilizer === 0 ? ' is-zero' : ''}" id="hud-fertilizer" type="button" data-say="家里有${state.fertilizer}袋化肥。">
        ${iconSvg('fertilizer')}<span class="hud-meta"><span class="hud-lbl">化肥</span><span class="hud-val">${state.fertilizer}</span></span>
      </button>
      <button class="hud-chip${state.pesticide === 0 ? ' is-zero' : ''}" id="hud-pesticide" type="button" data-say="家里有${state.pesticide}瓶农药。">
        ${iconSvg('pesticide')}<span class="hud-meta"><span class="hud-lbl">农药</span><span class="hud-val">${state.pesticide}</span></span>
      </button>
      <div class="hud-spacer"></div>
      <button class="hud-btn${settings.bgmOn && settings.soundOn ? '' : ' is-off'}" id="btn-bgm" type="button" aria-label="背景音乐">
        ${iconSvg('music')}<span>音乐${settings.bgmOn && settings.soundOn ? '开' : '关'}</span>
      </button>
      <button class="hud-btn${settings.soundOn ? '' : ' is-off'}" id="btn-sound" type="button" aria-label="声音开关">
        ${iconSvg(settings.soundOn ? 'speaker' : 'mute')}<span>声音${settings.soundOn ? '开' : '关'}</span>
      </button>
      <button class="hud-btn hud-btn-parent" id="btn-parent" type="button" aria-label="家长中心">
        ${iconSvg('parent')}<span>家长</span>
      </button>
    `;

    this.el.querySelectorAll<HTMLElement>('[data-say]').forEach((node) => {
      node.addEventListener('click', () => {
        const txt = node.dataset.say;
        if (txt) this.cb.onSpeakChip(txt);
      });
    });

    this.el.querySelector('#btn-sound')?.addEventListener('click', () => this.cb.onToggleSound());
    this.el.querySelector('#btn-bgm')?.addEventListener('click', () => this.cb.onToggleBgm());
    this.el.querySelector('#btn-parent')?.addEventListener('click', () => this.cb.onOpenParent());

    for (const id of bumps) {
      const chip = this.el.querySelector(`#hud-${id}`);
      if (chip) {
        chip.classList.remove('is-bump');
        void (chip as HTMLElement).offsetWidth;
        chip.classList.add('is-bump');
      }
    }
  }
}
