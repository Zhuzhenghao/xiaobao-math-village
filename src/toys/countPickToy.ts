import { checkCountPick, type CountPickChallenge } from '../core/exploreEngine';
import { iconSvg } from '../ui/icons';
import type { ToyContext, ToyPlugin } from './types';

export const countPickToy: ToyPlugin<CountPickChallenge> = {
  mode: 'count-pick',

  getOpeningSpeech(c) {
    return `小宝想装 ${c.target} ${c.unit}${c.noun}放进篮子里，点一点装进去吧！`;
  },

  mount(c, ctx: ToyContext) {
    const pickedIds = new Set<number>();
    let pickMood: 'idle' | 'few' | 'many' | 'happy' = 'idle';

    const render = () => {
      const icon = iconSvg(c.icon);
      const pickedList = Array.from(pickedIds);
      const basketSlots: string[] = [];

      pickedList.forEach((id, idx) => {
        basketSlots.push(
          `<button type="button" class="ex-token is-in-basket" data-basket-id="${id}" aria-label="从篮子拿回">
            ${icon}
            <span class="ex-token-num">${idx + 1}</span>
          </button>`
        );
      });

      const minFrames = Math.max(5, c.target);
      const emptySlots = Math.max(0, minFrames - pickedList.length);
      for (let i = 0; i < emptySlots; i++) {
        basketSlots.push(`<span class="five-frame-empty ex-slot-empty" aria-hidden="true"></span>`);
      }

      const poolTokens: string[] = [];
      for (let id = 0; id < c.poolCount; id++) {
        const taken = pickedIds.has(id);
        poolTokens.push(
          `<button type="button" class="ex-token is-in-pool${taken ? ' is-taken' : ''}" data-pool-id="${id}" ${taken ? 'disabled' : ''} aria-label="放进篮子">
            ${icon}
          </button>`
        );
      }

      const moodEmoji =
        pickMood === 'happy' ? '🥳' : pickMood === 'few' ? '🥺' : pickMood === 'many' ? '🤪' : '😊';

      ctx.container.innerHTML = `
        <div class="q-card ex-card">
          <div class="q-top">
            <button type="button" class="q-pill-btn" id="ex-close">✕ 先不玩</button>
            <div class="q-money-pill">${moodEmoji} 装进篮子 · 要 <strong>${c.target}</strong> ${c.unit}</div>
            <button type="button" class="q-pill-btn q-pill-warm" id="ex-replay">${iconSvg('speaker')}<span>再听一遍</span></button>
          </div>

          <div class="ex-prompt">小宝想装 <strong>${c.target}</strong> ${c.unit}${c.noun}，点一点装进篮子吧！</div>

          <div class="ex-basket-box">
            <div class="ex-box-head">
              <span>🧺 小宝的篮子（现在有 <strong>${pickedList.length}</strong> ${c.unit}）</span>
              <small>点篮子里的可以拿出来玩</small>
            </div>
            <div class="ex-five-grid">${basketSlots.join('')}</div>
          </div>

          <div class="ex-pool-box">
            <div class="ex-box-head">
              <span>🌿 点一点跳进篮子</span>
              <small>每点一个都会唱歌哦</small>
            </div>
            <div class="ex-pool-grid">${poolTokens.join('')}</div>
          </div>

          <div class="q-feedback" id="ex-feedback"></div>

          <div class="ex-actions">
            <button type="button" class="btn btn-green" id="ex-check-pick">✨ 装好啦，看看够不够！</button>
          </div>
        </div>
      `;

      ctx.container.querySelector('#ex-close')?.addEventListener('click', () => {
        if (ctx.isLocked()) return;
        ctx.tap();
        ctx.close();
      });

      ctx.container.querySelector('#ex-replay')?.addEventListener('click', () => {
        ctx.tap();
        ctx.speak(this.getOpeningSpeech(c));
      });

      ctx.container.querySelectorAll<HTMLButtonElement>('[data-pool-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.isLocked()) return;
          pickedIds.add(Number(btn.dataset.poolId));
          pickMood = 'idle';
          ctx.scalePop(pickedIds.size);
          ctx.speak(String(pickedIds.size));
          render();
        });
      });

      ctx.container.querySelectorAll<HTMLButtonElement>('[data-basket-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.isLocked()) return;
          pickedIds.delete(Number(btn.dataset.basketId));
          pickMood = 'idle';
          ctx.boing();
          ctx.speak(pickedIds.size > 0 ? `拿出来啦，现在有 ${pickedIds.size} ${c.unit}` : '篮子空空啦');
          render();
        });
      });

      ctx.container.querySelector('#ex-check-pick')?.addEventListener('click', () => {
        if (ctx.isLocked()) return;
        const res = checkCountPick(c, pickedIds.size);
        if (res.ok) {
          pickMood = 'happy';
          render();
          ctx.finishSuccess(`耶！不多不少，正好 ${c.target} ${c.unit}${c.noun}，小宝太棒啦！`);
        } else if (res.status === 'too-few') {
          pickMood = 'few';
          ctx.boing();
          render();
          const msg = `咦？篮子里有 ${pickedIds.size} ${c.unit}，好像还差 ${res.diff} ${c.unit}才装满哦～`;
          ctx.setFeedback('playful', msg);
          ctx.speak(msg);
        } else {
          pickMood = 'many';
          ctx.boing();
          render();
          const msg = `哎呀，篮子装得鼓鼓的，多出 ${res.diff} ${c.unit}都要滚出来啦！点篮子里的拿出来一点吧～`;
          ctx.setFeedback('playful', msg);
          ctx.speak(msg);
        }
      });
    };

    render();
  },
};
