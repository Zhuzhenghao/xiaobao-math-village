import type { ExploreChallenge } from '../core/exploreEngine';
import { getToyPlugin } from '../toys';

export interface ExploreModalCallbacks {
  onComplete: (challenge: ExploreChallenge) => void;
  onClose: () => void;
  onSpeak: (text: string) => void;
  onTap: () => void;
  onPop: () => void;
  onScalePop: (step: number) => void;
  onBoing: () => void;
  onCorrect: () => void;
}

/**
 * Lightweight modal host that delegates rendering and interaction to
 * modular ToyPlugin implementations in `src/toys/`.
 */
export class ExploreModal {
  private el: HTMLElement;
  private cb: ExploreModalCallbacks;
  private current: ExploreChallenge | null = null;
  private locked = false;

  constructor(el: HTMLElement, cb: ExploreModalCallbacks) {
    this.el = el;
    this.cb = cb;
  }

  isOpen(): boolean {
    return this.current !== null;
  }

  open(challenge: ExploreChallenge): void {
    this.current = challenge;
    this.locked = false;

    const plugin = getToyPlugin(challenge.mode);
    plugin.mount(challenge, {
      container: this.el,
      isLocked: () => this.locked,
      speak: (text) => this.cb.onSpeak(text),
      tap: () => this.cb.onTap(),
      scalePop: (step) => this.cb.onScalePop(step),
      boing: () => this.cb.onBoing(),
      correct: () => this.cb.onCorrect(),
      setFeedback: (kind, text) => this.setFeedback(kind, text),
      finishSuccess: (message) => this.finishSuccess(challenge, message),
      close: () => {
        this.close();
        this.cb.onClose();
      },
    });

    this.el.classList.remove('is-hidden');
    this.cb.onSpeak(plugin.getOpeningSpeech(challenge));
  }

  close(): void {
    this.current = null;
    this.locked = false;
    this.el.classList.add('is-hidden');
    this.el.innerHTML = '';
  }

  private setFeedback(kind: 'ok' | 'playful' | 'info', text: string): void {
    const fb = this.el.querySelector('#ex-feedback');
    if (fb) {
      fb.className = `q-feedback is-${kind}`;
      fb.textContent = text;
    }
  }

  private finishSuccess(challenge: ExploreChallenge, message: string): void {
    this.locked = true;
    this.cb.onCorrect();
    this.setFeedback('ok', message);
    this.cb.onSpeak(message);
    setTimeout(() => {
      if (this.current !== challenge) return;
      this.close();
      this.cb.onComplete(challenge);
    }, 1250);
  }
}
