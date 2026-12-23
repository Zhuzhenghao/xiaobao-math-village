// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CompareChallenge, CountPickChallenge, NumberBondChallenge } from '../core/exploreEngine';
import { ExploreModal } from '../ui/ExploreModal';

describe('ExploreModal toy plugins (jsdom)', () => {
  let root: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="explore-modal" class="modal is-hidden"></div>';
    root = document.getElementById('explore-modal')!;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays Bear & Rabbit Apple Party with comedic feedback and completes after goal splits', () => {
    const onComplete = vi.fn();
    const onScalePop = vi.fn();
    const onBoing = vi.fn();
    const onCorrect = vi.fn();

    const modal = new ExploreModal(root, {
      onComplete,
      onClose: vi.fn(),
      onSpeak: vi.fn(),
      onTap: vi.fn(),
      onPop: vi.fn(),
      onScalePop,
      onBoing,
      onCorrect,
    });

    const challenge: NumberBondChallenge = {
      mode: 'number-bond',
      total: 3,
      goalWays: 2,
      icon: 'apple',
      prompt: '分 3 个苹果',
    };

    modal.open(challenge);
    expect(modal.isOpen()).toBe(true);

    // Initial split for total=3 is left=1, right=2 -> serve first way
    root.querySelector<HTMLButtonElement>('#ex-save-way')!.click();
    expect(onCorrect).toHaveBeenCalledTimes(1);

    // Repeat same split -> playful boing (zero punishment)
    root.querySelector<HTMLButtonElement>('#ex-save-way')!.click();
    expect(onBoing).toHaveBeenCalledTimes(1);

    // Move one apple from right (rabbit) to left (bear) -> left=2, right=1
    root.querySelector<HTMLButtonElement>('[data-move="to-left"]')!.click();
    expect(onScalePop).toHaveBeenCalledWith(2);

    // Serve second unique split -> completes party!
    root.querySelector<HTMLButtonElement>('#ex-save-way')!.click();
    vi.advanceTimersByTime(1300);
    expect(onComplete).toHaveBeenCalledWith(challenge);
    expect(modal.isOpen()).toBe(false);
  });

  it('plays Fill the Basket with add/remove and playful too-few/too-many feedback', () => {
    const onComplete = vi.fn();
    const onScalePop = vi.fn();
    const onBoing = vi.fn();

    const modal = new ExploreModal(root, {
      onComplete,
      onClose: vi.fn(),
      onSpeak: vi.fn(),
      onTap: vi.fn(),
      onPop: vi.fn(),
      onScalePop,
      onBoing,
      onCorrect: vi.fn(),
    });

    const challenge: CountPickChallenge = {
      mode: 'count-pick',
      jobId: 'pond',
      icon: 'fish',
      noun: '小鱼',
      unit: '条',
      verb: '捞',
      target: 2,
      poolCount: 5,
      prompt: '装 2 条小鱼',
    };

    modal.open(challenge);

    // Pick 1 -> too few -> playful boing
    root.querySelector<HTMLButtonElement>('[data-pool-id="0"]')!.click();
    expect(onScalePop).toHaveBeenCalledWith(1);
    root.querySelector<HTMLButtonElement>('#ex-check-pick')!.click();
    expect(onBoing).toHaveBeenCalledTimes(1);

    // Pick 2nd and 3rd -> too many -> playful boing
    root.querySelector<HTMLButtonElement>('[data-pool-id="1"]')!.click();
    root.querySelector<HTMLButtonElement>('[data-pool-id="2"]')!.click();
    root.querySelector<HTMLButtonElement>('#ex-check-pick')!.click();
    expect(onBoing).toHaveBeenCalledTimes(2);

    // Remove 1 from basket -> exact 2 -> complete!
    root.querySelector<HTMLButtonElement>('[data-basket-id="2"]')!.click();
    root.querySelector<HTMLButtonElement>('#ex-check-pick')!.click();
    vi.advanceTimersByTime(1300);
    expect(onComplete).toHaveBeenCalledWith(challenge);
  });

  it('plays Coin Line-Up compare flow (enough check -> tap missing slots -> diff answer)', () => {
    const onComplete = vi.fn();
    const onScalePop = vi.fn();

    const modal = new ExploreModal(root, {
      onComplete,
      onClose: vi.fn(),
      onSpeak: vi.fn(),
      onTap: vi.fn(),
      onPop: vi.fn(),
      onScalePop,
      onBoing: vi.fn(),
      onCorrect: vi.fn(),
    });

    const challenge: CompareChallenge = {
      mode: 'compare',
      itemId: 'ball',
      itemName: '小皮球',
      itemIcon: 'ball',
      have: 1,
      need: 3,
      enough: false,
      diff: 2,
      prompt: '比一比够不够',
    };

    modal.open(challenge);

    // Step 1: Choose "还不够"
    root.querySelector<HTMLButtonElement>('#cmp-no')!.click();

    // Step 2: Tap missing slots to count 1, 2
    root.querySelector<HTMLButtonElement>('[data-diff-col="1"]')!.click();
    expect(onScalePop).toHaveBeenCalledWith(1);
    root.querySelector<HTMLButtonElement>('[data-diff-col="2"]')!.click();
    expect(onScalePop).toHaveBeenCalledWith(2);

    // Select difference = 2
    root.querySelector<HTMLButtonElement>('[data-diff-ans="2"]')!.click();
    vi.advanceTimersByTime(1300);
    expect(onComplete).toHaveBeenCalledWith(challenge);
  });
});
