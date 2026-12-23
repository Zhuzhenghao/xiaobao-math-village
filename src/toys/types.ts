import type { ExploreChallenge, ExploreMode } from '../core/exploreEngine';

export interface ToyContext {
  container: HTMLElement;
  isLocked: () => boolean;
  speak: (text: string) => void;
  tap: () => void;
  scalePop: (step: number) => void;
  boing: () => void;
  correct: () => void;
  setFeedback: (kind: 'ok' | 'playful' | 'info', text: string) => void;
  finishSuccess: (message: string) => void;
  close: () => void;
}

export interface ToyPlugin<T extends ExploreChallenge = ExploreChallenge> {
  readonly mode: ExploreMode;
  getOpeningSpeech(challenge: T): string;
  mount(challenge: T, ctx: ToyContext): void;
}

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch,
  );
}
