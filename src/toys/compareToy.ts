import type { CompareChallenge } from '../core/exploreEngine';
import { iconSvg } from '../ui/icons';
import { escapeHtml, type ToyContext, type ToyPlugin } from './types';

export const compareToy: ToyPlugin<CompareChallenge> = {
  mode: 'compare',

  getOpeningSpeech(c) {
    return c.prompt;
  },

  mount(c, ctx: ToyContext) {
    let compareStep: 'enough' | 'diff' = 'enough';
    const countedDiff = new Set<number>();

    const render = () => {
      const cols = Math.max(c.have, c.need);
      const coinSvg = iconSvg('coin');

      const colHtml: string[] = [];
      for (let i = 0; i < cols; i++) {
        const hasCoin = i < c.have;
        const needCoin = i < c.need;
        const isDiffCol = hasCoin !== needCoin;
        const isCounted = countedDiff.has(i);
        const countOrder = Array.from(countedDiff).indexOf(i) + 1;

        const topCell = hasCoin
          ? `<div class="cmp-cell is-filled${isDiffCol && compareStep === 'diff' ? ' is-diff-focus' : ''}">${coinSvg}</div>`
          : `<button type="button" class="cmp-cell is-missing${isDiffCol && compareStep === 'diff' ? ' is-diff-tap' : ''}${isCounted ? ' is-lit' : ''}" data-diff-col="${i}">
              ${isCounted ? `<span class="cmp-count-num">${countOrder}</span>` : '<span>?</span>'}
            </button>`;

        const botCell = needCoin
          ? `<div class="cmp-cell is-need-filled${isDiffCol && compareStep === 'diff' ? ' is-diff-focus' : ''}">${coinSvg}</div>`
          : `<button type="button" class="cmp-cell is-extra-empty${isDiffCol && compareStep === 'diff' ? ' is-diff-tap' : ''}${isCounted ? ' is-lit' : ''}" data-diff-col="${i}">
              ${isCounted ? `<span class="cmp-count-num">${countOrder}</span>` : '<span>多</span>'}
            </button>`;

        colHtml.push(`
          <div class="cmp-col${isDiffCol ? ' is-diff-col' : ' is-matched-col'}">
            ${topCell}
            <div class="cmp-link">${isDiffCol ? '↕' : '＝'}</div>
            ${botCell}
          </div>
        `);
      }

      const diffMax = Math.max(5, c.diff);
      const diffKeys = Array.from({ length: diffMax }, (_, idx) => idx + 1)
        .map((n) => `<button type="button" class="q-num cmp-num" data-diff-ans="${n}">${n}</button>`)
        .join('');

      const stepHtml =
        compareStep === 'enough'
          ? `
            <div class="cmp-question">上下排排队看一看，小宝的硬币<strong>够不够</strong>买${escapeHtml(c.itemName)}呀？</div>
            <div class="ex-actions">
              <button type="button" class="btn btn-green" id="cmp-yes">😊 够买啦</button>
              <button type="button" class="btn btn-primary" id="cmp-no">🤔 还不够</button>
            </div>
          `
          : `
            <div class="cmp-question">
              ${c.enough ? `哇，多出了几个硬币呢？` : `还差几个硬币就能买到啦？`}
              <small>（点一点发亮的格子听听音乐数一数）</small>
            </div>
            <div class="cmp-keypad">${diffKeys}</div>
          `;

      ctx.container.innerHTML = `
        <div class="q-card ex-card">
          <div class="q-top">
            <button type="button" class="q-pill-btn" id="ex-close">✕ 先不玩</button>
            <div class="q-money-pill">${iconSvg(c.itemIcon)}<span>硬币排排队 · ${escapeHtml(c.itemName)}</span></div>
            <button type="button" class="q-pill-btn q-pill-warm" id="ex-replay">${iconSvg('speaker')}<span>再听一遍</span></button>
          </div>

          <div class="ex-prompt">${escapeHtml(c.prompt)}</div>

          <div class="cmp-board">
            <div class="cmp-labels">
              <div class="cmp-lbl">小宝有 <strong>${c.have}</strong> 个</div>
              <div class="cmp-lbl-mid">排排队</div>
              <div class="cmp-lbl">${escapeHtml(c.itemName)}要 <strong>${c.need}</strong> 个</div>
            </div>
            <div class="cmp-cols">${colHtml.join('')}</div>
          </div>

          <div class="q-feedback" id="ex-feedback"></div>

          ${stepHtml}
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

      if (compareStep === 'enough') {
        const handleEnoughPick = (pickedEnough: boolean) => {
          if (ctx.isLocked()) return;
          if (pickedEnough === c.enough) {
            ctx.correct();
            if (c.diff === 0) {
              ctx.finishSuccess(`哇！${c.have} 个和 ${c.need} 个排得整整齐齐一样多，正好够买！`);
            } else {
              compareStep = 'diff';
              render();
              const msg = c.enough
                ? `对啦，够买哦！点一点多出来的格子，看看多出几个硬币吧！`
                : `对啦，还差一点点！点一点问号格子，数一数还差几个硬币吧！`;
              ctx.setFeedback('ok', msg);
              ctx.speak(msg);
            }
          } else {
            ctx.boing();
            const hint = c.enough
              ? `咦，仔细看看上面的硬币，排得比下面还长呢，其实够买哦！`
              : `咦，下面还有空出来的问号格子呢，好像还差一点点哦！`;
            ctx.setFeedback('playful', hint);
            ctx.speak(hint);
          }
        };

        ctx.container.querySelector('#cmp-yes')?.addEventListener('click', () => handleEnoughPick(true));
        ctx.container.querySelector('#cmp-no')?.addEventListener('click', () => handleEnoughPick(false));
      } else {
        ctx.container.querySelectorAll<HTMLButtonElement>('[data-diff-col]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (ctx.isLocked()) return;
            const col = Number(btn.dataset.diffCol);
            if (countedDiff.has(col)) {
              countedDiff.delete(col);
              ctx.tap();
            } else {
              countedDiff.add(col);
              ctx.scalePop(countedDiff.size);
              ctx.speak(String(countedDiff.size));
            }
            render();
          });
        });

        ctx.container.querySelectorAll<HTMLButtonElement>('[data-diff-ans]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (ctx.isLocked()) return;
            const val = Number(btn.dataset.diffAns);
            if (val === c.diff) {
              const msg = c.enough
                ? `太棒啦！${c.have} 比 ${c.need} 多 ${c.diff} 个硬币！`
                : `太棒啦！再赚 ${c.diff} 个硬币就能买到${c.itemName}啦！`;
              ctx.finishSuccess(msg);
            } else {
              ctx.boing();
              const hint = `再点一点亮起来的格子，听着音乐一个一个数一数吧～`;
              ctx.setFeedback('playful', hint);
              ctx.speak(hint);
            }
          });
        });
      }
    };

    render();
  },
};
