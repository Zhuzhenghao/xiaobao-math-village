// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Question } from '../core/types';
import { QuestionModal } from '../ui/QuestionModal';

function makeAddQuestion(): Question {
  return {
    kind: 'job',
    theme: 'pond',
    icon: 'fish',
    objIcon: 'fish',
    expr: { start: 2, steps: [{ op: '+', n: 3 }], answer: 5 },
    exprText: '2 ＋ 3',
    exprSpeech: '2 加 3',
    answer: 5,
    text: '小宝捞了 2 条小鱼，又捞了 3 条，一共几条？',
    pattern: 'add2',
    maxKeypad: 5,
    meta: { jobId: 'pond', reward: 2 },
  };
}

function makeSubQuestion(): Question {
  return {
    kind: 'buy',
    theme: 'market',
    icon: 'milk',
    objIcon: 'coin',
    expr: { start: 4, steps: [{ op: '-', n: 2 }], answer: 2 },
    exprText: '4 － 2',
    exprSpeech: '4 减 2',
    answer: 2,
    text: '小宝有 4 个硬币，花了 2 个，还剩几个？',
    pattern: 'sub2',
    maxKeypad: 5,
    meta: { itemId: 'milk', price: 2 },
  };
}

describe('QuestionModal tactile exploration board (jsdom)', () => {
  let root: HTMLElement;

  beforeEach(() => {
    document.body.innerHTML = '<div id="question-modal" class="modal is-hidden"></div>';
    root = document.getElementById('question-modal')!;
  });

  it('hides spoiler badges initially and counts sequentially with ascending scalePop', () => {
    const onScalePop = vi.fn();
    const onSpeak = vi.fn();
    const onAnswer = vi.fn();

    const modal = new QuestionModal(root, {
      onAnswer,
      onClose: vi.fn(),
      onSpeak,
      onTap: vi.fn(),
      onPop: vi.fn(),
      onScalePop,
    });

    modal.open(makeAddQuestion(), 3);

    const items = root.querySelectorAll<HTMLButtonElement>('.count-item');
    expect(items.length).toBe(5);
    // No spoiler badges before tapping
    items.forEach((item) => {
      expect(item.querySelector('.count-badge')?.textContent).toBe('');
    });

    // Tap 3rd item first, then 1st item -> dynamic sequential badges 1, 2
    items[2].click();
    expect(items[2].classList.contains('is-lit')).toBe(true);
    expect(items[2].querySelector('.count-badge')?.textContent).toBe('1');
    expect(onScalePop).toHaveBeenCalledWith(1);

    items[0].click();
    expect(items[0].querySelector('.count-badge')?.textContent).toBe('2');
    expect(onScalePop).toHaveBeenCalledWith(2);

    // Tap keypad answer 5
    const key5 = root.querySelector<HTMLButtonElement>('.q-num[data-num="5"]')!;
    key5.click();
    expect(onAnswer).toHaveBeenCalledWith(5, expect.objectContaining({ answer: 5 }));
  });

  it('supports manual cross-out subtraction and undo before counting remaining items', () => {
    const onPop = vi.fn();
    const onScalePop = vi.fn();

    const modal = new QuestionModal(root, {
      onAnswer: vi.fn(),
      onClose: vi.fn(),
      onSpeak: vi.fn(),
      onTap: vi.fn(),
      onPop,
      onScalePop,
    });

    modal.open(makeSubQuestion(), 4);
    const items = root.querySelectorAll<HTMLButtonElement>('.count-item');
    expect(items.length).toBe(4);

    // Phase 1: Cross out 2 items manually
    items[3].click();
    expect(items[3].classList.contains('is-crossed')).toBe(true);
    expect(onPop).toHaveBeenCalledTimes(1);

    // Undo cross-out by clicking again
    items[3].click();
    expect(items[3].classList.contains('is-crossed')).toBe(false);

    // Cross out 2 items
    items[3].click();
    items[2].click();
    expect(root.querySelectorAll('.count-item.is-crossed').length).toBe(2);

    // Phase 2: Now tapping remaining items counts them with ascending scalePop
    items[0].click();
    expect(items[0].classList.contains('is-lit')).toBe(true);
    expect(items[0].querySelector('.count-badge')?.textContent).toBe('1');
    expect(onScalePop).toHaveBeenCalledWith(1);
  });
});
