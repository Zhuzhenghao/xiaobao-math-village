import type { Question } from '../core/types';
import { iconSvg } from './icons';

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch,
  );
}

export interface QuestionModalCallbacks {
  onAnswer: (chosen: number, q: Question) => void;
  onClose: () => void;
  onSpeak: (text: string) => void;
  onTap: () => void;
  onPop: () => void;
  onScalePop: (step: number) => void;
}

export class QuestionModal {
  private el: HTMLElement;
  private cb: QuestionModalCallbacks;
  private current: Question | null = null;
  private locked = false;
  private counting = false;
  private wrongCount = 0;

  // Interactive exploration board state
  private totalAdded = 0;
  private totalSub = 0;
  private crossedIds = new Set<number>();
  private countedOrder: number[] = [];

  constructor(el: HTMLElement, cb: QuestionModalCallbacks) {
    this.el = el;
    this.cb = cb;
  }

  isOpen(): boolean {
    return this.current !== null;
  }

  open(q: Question, currentMoney: number, wrongCount = 0): void {
    this.current = q;
    this.locked = false;
    this.counting = false;
    this.wrongCount = wrongCount;
    this.crossedIds = new Set<number>();
    this.countedOrder = [];
    this.render(q, currentMoney);
    this.el.classList.remove('is-hidden');
  }

  close(): void {
    this.current = null;
    this.locked = false;
    this.counting = false;
    this.crossedIds.clear();
    this.countedOrder = [];
    this.el.classList.add('is-hidden');
    this.el.innerHTML = '';
  }

  setLocked(locked: boolean): void {
    this.locked = locked;
  }

  showFeedback(kind: 'ok' | 'wrong', text: string): void {
    const fb = this.el.querySelector('#q-feedback');
    if (fb) {
      fb.className = `q-feedback is-${kind}`;
      fb.textContent = text;
    }
  }

  private buildExplorationBoardHtml(q: Question): string {
    const icon = iconSvg(q.objIcon);
    const addGroups: number[] = [q.expr.start];
    let totalSub = 0;
    for (const s of q.expr.steps) {
      if (s.op === '+') addGroups.push(s.n);
      else totalSub += s.n;
    }

    this.totalAdded = addGroups.reduce((a, b) => a + b, 0);
    this.totalSub = totalSub;

    let globalId = 0;
    const groupHtml = addGroups
      .map((count, gIdx) => {
        const items: string[] = [];
        for (let i = 0; i < count; i++) {
          const id = globalId++;
          items.push(
            `<button type="button" class="count-item" data-item-id="${id}" aria-label="小图标">
              ${icon}
              <span class="count-badge" aria-hidden="true"></span>
              <span class="count-x" aria-hidden="true">×</span>
            </button>`,
          );
        }
        // Subtle 5-frame empty slots when a group has <= 5 items to nurture subitizing
        const emptySlots = count < 5 ? 5 - count : 0;
        for (let e = 0; e < emptySlots; e++) {
          items.push(`<span class="five-frame-empty" aria-hidden="true"></span>`);
        }

        const opPill = gIdx > 0 ? `<span class="explore-op-pill">＋</span>` : '';
        return `
          ${opPill}
          <div class="explore-group is-g${gIdx % 3}">
            <div class="five-frame-grid">${items.join('')}</div>
          </div>
        `;
      })
      .join('');

    const subPill =
      totalSub > 0
        ? `<div class="explore-sub-target" id="board-sub-pill">要划掉 <strong>${totalSub}</strong> 个</div>`
        : '';

    return `
      <div class="board-head">
        <div class="board-status" id="board-status"></div>
        <div class="board-head-actions">
          ${subPill}
          <button type="button" class="board-reset-btn is-hidden" id="board-reset">↺ 重新数</button>
        </div>
      </div>
      <div class="explore-groups">${groupHtml}</div>
    `;
  }

  private syncBoardVisuals(): void {
    const statusEl = this.el.querySelector('#board-status');
    const resetBtn = this.el.querySelector('#board-reset');
    const items = this.el.querySelectorAll<HTMLButtonElement>('.count-item');

    const needCross = this.totalSub > 0 && this.crossedIds.size < this.totalSub;
    const remainingTotal = Math.max(0, this.totalAdded - this.crossedIds.size);

    items.forEach((btn) => {
      const id = Number(btn.dataset.itemId);
      const isCrossed = this.crossedIds.has(id);
      const countIdx = this.countedOrder.indexOf(id);
      const isLit = countIdx >= 0;

      btn.classList.toggle('is-crossed', isCrossed);
      btn.classList.toggle('is-lit', isLit && !isCrossed);
      btn.classList.toggle('is-cross-target', needCross && !isCrossed);

      const badge = btn.querySelector('.count-badge');
      if (badge) {
        badge.textContent = isLit && !isCrossed ? String(countIdx + 1) : '';
      }
    });

    if (statusEl) {
      if (this.totalSub > 0 && this.crossedIds.size < this.totalSub) {
        statusEl.className = 'board-status is-sub-phase';
        statusEl.textContent = `👇 先点小图标，亲手划掉 ${this.totalSub} 个（已划掉 ${this.crossedIds.size}/${this.totalSub}）`;
      } else if (this.totalSub > 0 && remainingTotal === 0) {
        statusEl.className = 'board-status is-done-phase';
        statusEl.textContent = `✨ 全部划掉啦，一个也不剩，是 0！`;
      } else if (this.totalSub > 0) {
        statusEl.className = 'board-status is-done-phase';
        statusEl.textContent =
          this.countedOrder.length > 0
            ? `✨ 拿走好啦！剩下已数到 ${this.countedOrder.length} 个`
            : `✨ 拿走好啦！现在点剩下的图标数一数吧`;
      } else {
        statusEl.className = 'board-status';
        statusEl.textContent =
          this.countedOrder.length > 0
            ? `👆 已数到 ${this.countedOrder.length} 个（继续点或点下方数字）`
            : `👆 点一点小图标，自己一个一个数吧`;
      }
    }

    if (resetBtn) {
      const hasAction = this.crossedIds.size > 0 || this.countedOrder.length > 0;
      resetBtn.classList.toggle('is-hidden', !hasAction);
    }
  }

  private handleItemTap(id: number): void {
    if (this.counting || this.locked) return;

    // If this item is already crossed out, tapping it undoes the cross
    if (this.crossedIds.has(id)) {
      this.crossedIds.delete(id);
      this.countedOrder = [];
      this.cb.onTap();
      this.syncBoardVisuals();
      return;
    }

    // Phase 1: Manual subtraction (crossing out)
    if (this.totalSub > 0 && this.crossedIds.size < this.totalSub) {
      this.crossedIds.add(id);
      this.countedOrder = [];
      this.cb.onPop();
      this.syncBoardVisuals();

      const crossed = this.crossedIds.size;
      if (crossed < this.totalSub) {
        this.cb.onSpeak(`划掉 ${crossed} 个`);
      } else {
        const left = Math.max(0, this.totalAdded - this.totalSub);
        if (left === 0) {
          this.cb.onSpeak(`划掉 ${crossed} 个啦，一个也不剩，是 0！`);
        } else {
          this.cb.onSpeak(`划掉 ${crossed} 个啦！现在数一数还剩几个吧！`);
        }
      }
      return;
    }

    // Phase 2 (or pure addition): Tactile sequential counting without spoiler badges
    const existingIdx = this.countedOrder.indexOf(id);
    if (existingIdx >= 0) {
      this.countedOrder.splice(existingIdx, 1);
      this.cb.onTap();
      this.syncBoardVisuals();
      return;
    }

    this.countedOrder.push(id);
    this.cb.onScalePop(this.countedOrder.length);
    this.syncBoardVisuals();
    this.cb.onSpeak(String(this.countedOrder.length));
  }

  private render(q: Question, currentMoney: number): void {
    const maxKey = q.maxKeypad;
    const keys: string[] = [];
    for (let n = 0; n <= maxKey; n++) {
      keys.push(`<button type="button" class="q-num" data-num="${n}">${n}</button>`);
    }
    const keypadClass = maxKey > 10 ? 'q-keypad is-wide' : 'q-keypad';

    this.el.innerHTML = `
      <div class="q-card">
        <div class="q-top">
          <button type="button" class="q-pill-btn" id="q-close">✕ 先不做</button>
          <div class="q-money-pill">${iconSvg('coin')}<span>小宝的硬币 <strong>${currentMoney}</strong></span></div>
          <button type="button" class="q-pill-btn q-pill-warm" id="q-replay">${iconSvg('speaker')}<span>再听一遍</span></button>
        </div>

        <div class="q-body">
          <div class="q-art">${iconSvg(q.icon)}</div>
          <div class="q-prompt">
            <div class="q-text">${escapeHtml(q.text)}</div>
            <div class="q-expr"><span>${escapeHtml(q.exprText)}</span> <span class="q-eq">= ?</span></div>
          </div>
        </div>

        <div class="q-board q-explore-board" id="q-board" aria-label="动手探索板">${this.buildExplorationBoardHtml(q)}</div>

        <div class="q-feedback" id="q-feedback"></div>

        <div class="${keypadClass}">${keys.join('')}</div>

        <div class="q-foot">
          <button type="button" class="q-pill-btn q-count-btn${this.wrongCount >= 2 ? ' is-pulse' : ''}" id="q-count-all">
            ${iconSvg('bulb')}<span>一起数一数</span>
          </button>
          <span class="q-tip">${this.totalSub > 0 ? '先点小图标划掉要减去的数量，再数剩下的' : '点小图标自己数，再点数字选答案'}</span>
        </div>
      </div>
    `;

    this.syncBoardVisuals();

    this.el.querySelector('#q-close')?.addEventListener('click', () => {
      if (this.locked) return;
      this.cb.onTap();
      this.cb.onClose();
    });

    this.el.querySelector('#q-replay')?.addEventListener('click', () => {
      this.cb.onTap();
      this.cb.onSpeak(`${q.text} ${q.exprSpeech} 等于几？`);
    });

    this.el.querySelector('#board-reset')?.addEventListener('click', () => {
      if (this.counting || this.locked) return;
      this.cb.onTap();
      this.crossedIds.clear();
      this.countedOrder = [];
      this.syncBoardVisuals();
    });

    this.el.querySelectorAll<HTMLButtonElement>('.count-item').forEach((item) => {
      item.addEventListener('click', () => {
        const id = Number(item.dataset.itemId);
        this.handleItemTap(id);
      });
    });

    this.el.querySelector('#q-count-all')?.addEventListener('click', () => {
      void this.runGuidedCount(q);
    });

    this.el.querySelectorAll<HTMLButtonElement>('.q-num').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.locked || this.counting) return;
        const val = Number(btn.dataset.num);
        this.cb.onAnswer(val, q);
      });
    });
  }

  private async runGuidedCount(q: Question): Promise<void> {
    if (this.counting || this.locked) return;
    this.counting = true;
    this.crossedIds.clear();
    this.countedOrder = [];
    this.syncBoardVisuals();

    // Step 1: Animate crossing out subtracted items from the end
    if (this.totalSub > 0) {
      for (let i = 0; i < this.totalSub; i++) {
        if (!this.current) return;
        const targetId = this.totalAdded - 1 - i;
        if (targetId >= 0) {
          this.crossedIds.add(targetId);
          this.cb.onPop();
          this.syncBoardVisuals();
          this.cb.onSpeak(`拿走 ${i + 1} 个`);
          await new Promise((r) => setTimeout(r, 480));
        }
      }
      if (!this.current) return;
      await new Promise((r) => setTimeout(r, 320));
    }

    // Step 2: Count remaining items one by one
    const remainingIds: number[] = [];
    for (let id = 0; id < this.totalAdded; id++) {
      if (!this.crossedIds.has(id)) remainingIds.push(id);
    }

    if (remainingIds.length === 0) {
      this.cb.onPop();
      this.cb.onSpeak('一个也不剩啦，是 0，点数字 0 吧！');
      this.counting = false;
      return;
    }

    for (let i = 0; i < remainingIds.length; i++) {
      if (!this.current) return;
      this.countedOrder.push(remainingIds[i]);
      this.cb.onScalePop(i + 1);
      this.syncBoardVisuals();
      this.cb.onSpeak(String(i + 1));
      await new Promise((r) => setTimeout(r, 520));
    }

    if (!this.current) return;
    const summary =
      this.totalSub > 0
        ? `还剩 ${q.answer} 个，点数字 ${q.answer} 吧！`
        : `合起来一共是 ${q.answer} 个，点数字 ${q.answer} 吧！`;
    this.cb.onSpeak(summary);
    this.counting = false;
  }
}
