import { iconSvg } from './icons';

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] || ch,
  );
}

export class NarratorBar {
  private el: HTMLElement;
  private text = '';
  private onReplay: (text: string) => void;

  constructor(el: HTMLElement, onReplay: (text: string) => void) {
    this.el = el;
    this.onReplay = onReplay;
    this.el.addEventListener('click', () => {
      if (this.text) this.onReplay(this.text);
    });
    this.el.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && this.text) {
        e.preventDefault();
        this.onReplay(this.text);
      }
    });
  }

  setVisible(visible: boolean): void {
    this.el.classList.toggle('is-hidden', !visible);
  }

  setSpeaking(speaking: boolean): void {
    this.el.classList.toggle('is-speaking', speaking);
  }

  show(text: string): void {
    this.text = text;
    this.el.classList.remove('is-hidden');
    this.el.innerHTML = `
      <span class="narr-icon">${iconSvg('speaker')}</span>
      <span class="narr-text">${escapeHtml(text)}</span>
      <span class="narr-hint">点我再听一遍</span>
    `;
    this.el.classList.remove('is-pop');
    void this.el.offsetWidth;
    this.el.classList.add('is-pop');
  }
}
