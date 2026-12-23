import { evaluateNumberBondSplit, type NumberBondChallenge } from '../core/exploreEngine';
import { iconSvg } from '../ui/icons';
import type { ToyContext, ToyPlugin } from './types';

export const numberBondToy: ToyPlugin<NumberBondChallenge> = {
  mode: 'number-bond',

  getOpeningSpeech(c) {
    return `小熊和小兔来做客啦！桌上有 ${c.total} 个大苹果，点一点苹果分到两个盘子里，请他们吃吧！`;
  },

  mount(c, ctx: ToyContext) {
    let leftCount = Math.max(1, Math.floor(c.total / 2));
    const discoveredWays: Array<[number, number]> = [];

    const render = () => {
      const icon = iconSvg(c.icon);
      const rightCount = c.total - leftCount;

      const bearFace = leftCount === 0 ? '🥺' : leftCount >= rightCount ? '🤩' : '😋';
      const bearSay =
        leftCount === 0
          ? '咕噜噜，分我一个好不好？'
          : leftCount === c.total
            ? '哇，全是我的呀！小兔也想吃呢～'
            : `我有 ${leftCount} 个大苹果！`;

      const rabbitFace = rightCount === 0 ? '🥺' : rightCount >= leftCount ? '🤩' : '😋';
      const rabbitSay =
        rightCount === 0
          ? '哎呀，我盘子空空的～'
          : rightCount === c.total
            ? '哇，好多呀！分小熊一点吧～'
            : `我有 ${rightCount} 个大苹果！`;

      const leftItems = Array.from({ length: leftCount }, (_, i) =>
        `<button type="button" class="ex-token is-bond-apple" data-move="to-right" aria-label="分给小兔">${icon}<span class="ex-token-num">${i + 1}</span></button>`
      ).join('');

      const rightItems = Array.from({ length: rightCount }, (_, i) =>
        `<button type="button" class="ex-token is-bond-apple" data-move="to-left" aria-label="分给小熊">${icon}<span class="ex-token-num">${i + 1}</span></button>`
      ).join('');

      const starBadges: string[] = [];
      for (let i = 0; i < c.goalWays; i++) {
        const found = discoveredWays[i];
        starBadges.push(
          found
            ? `<span class="ex-way-pill is-found">🌟 ${found[0]} 和 ${found[1]}</span>`
            : `<span class="ex-way-pill">☆ 小星星</span>`
        );
      }

      ctx.container.innerHTML = `
        <div class="q-card ex-card">
          <div class="q-top">
            <button type="button" class="q-pill-btn" id="ex-close">✕ 先不玩</button>
            <div class="q-money-pill">🐻🐰 分苹果派对 · 共 <strong>${c.total}</strong> 个</div>
            <button type="button" class="q-pill-btn q-pill-warm" id="ex-replay">${iconSvg('speaker')}<span>再听一遍</span></button>
          </div>

          <div class="ex-bond-banner">
            <span class="ex-bond-num is-red">🐻 ${leftCount}</span>
            <span class="ex-bond-op">和</span>
            <span class="ex-bond-num is-blue">🐰 ${rightCount}</span>
            <span class="ex-bond-op">一共</span>
            <span class="ex-bond-total">🍎 ${c.total}</span>
          </div>

          <div class="ex-baskets-row">
            <div class="ex-split-basket is-red">
              <div class="ex-animal-head">
                <span class="ex-animal-face">${bearFace}</span>
                <div>
                  <div class="ex-animal-name">小熊的盘子（${leftCount} 个）</div>
                  <div class="ex-animal-say">${bearSay}</div>
                </div>
              </div>
              <div class="ex-basket-items">${leftItems || '<span class="ex-empty-hint">空盘子，点右边苹果分给小熊</span>'}</div>
            </div>
            <div class="ex-split-basket is-blue">
              <div class="ex-animal-head">
                <span class="ex-animal-face">${rabbitFace}</span>
                <div>
                  <div class="ex-animal-name">小兔的盘子（${rightCount} 个）</div>
                  <div class="ex-animal-say">${rabbitSay}</div>
                </div>
              </div>
              <div class="ex-basket-items">${rightItems || '<span class="ex-empty-hint">空盘子，点左边苹果分给小兔</span>'}</div>
            </div>
          </div>

          <div class="ex-ways-row">${starBadges.join('')}</div>

          <div class="q-feedback" id="ex-feedback"></div>

          <div class="ex-actions">
            <button type="button" class="btn btn-primary" id="ex-save-way">🎉 请他们吃苹果！</button>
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

      ctx.container.querySelectorAll<HTMLButtonElement>('[data-move="to-right"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.isLocked() || leftCount <= 0) return;
          leftCount -= 1;
          const r = c.total - leftCount;
          ctx.scalePop(r);
          ctx.speak(
            leftCount === 0
              ? `小熊盘子空啦，小兔有 ${r} 个苹果！`
              : `小熊 ${leftCount} 个，小兔 ${r} 个`
          );
          render();
        });
      });

      ctx.container.querySelectorAll<HTMLButtonElement>('[data-move="to-left"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (ctx.isLocked() || leftCount >= c.total) return;
          leftCount += 1;
          const r = c.total - leftCount;
          ctx.scalePop(leftCount);
          ctx.speak(
            r === 0
              ? `小兔盘子空啦，小熊有 ${leftCount} 个苹果！`
              : `小熊 ${leftCount} 个，小兔 ${r} 个`
          );
          render();
        });
      });

      ctx.container.querySelector('#ex-save-way')?.addEventListener('click', () => {
        if (ctx.isLocked()) return;
        const res = evaluateNumberBondSplit(c.total, leftCount, discoveredWays);
        if (!res.valid) {
          ctx.boing();
          const cuteMsg =
            leftCount === 0
              ? '小熊摸摸肚子说：咕噜噜，分我一个苹果好不好？'
              : '小兔竖起耳朵说：我也想吃苹果，分我一个吧！';
          ctx.setFeedback('playful', cuteMsg);
          ctx.speak(cuteMsg);
          return;
        }
        if (!res.isNew) {
          ctx.boing();
          const repeatMsg = `小熊 ${leftCount} 个、小兔 ${res.right} 个刚才吃过啦！点苹果换个新分法逗逗他们吧～`;
          ctx.setFeedback('playful', repeatMsg);
          ctx.speak(repeatMsg);
          return;
        }

        discoveredWays.push([leftCount, res.right]);
        ctx.correct();

        if (discoveredWays.length >= c.goalWays) {
          render();
          ctx.finishSuccess(`哇！小熊和小兔吃得好开心！原来 ${c.total} 个苹果有这么多好玩的分法呢！`);
        } else {
          render();
          const nextMsg = `咔哧咔哧真甜！${leftCount} 和 ${res.right} 合起来是 ${c.total}！再点苹果换一种分法玩玩吧！`;
          ctx.setFeedback('ok', nextMsg);
          ctx.speak(nextMsg);
        }
      });
    };

    render();
  },
};
