import type { Locale } from '../core/types';

function pickVoiceForLocale(voices: SpeechSynthesisVoice[], locale: Locale): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  if (locale === 'en-US') {
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('en-us') && /natural|google|samantha|aria/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      null
    );
  }
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const lang = String(v.lang || '')
      .toLowerCase()
      .replace('_', '-');
    let score = 0;
    if (lang === 'zh-cn' || lang === 'zh-hans-cn' || lang === 'cmn-hans-cn') score += 12;
    else if (lang.startsWith('zh') || lang.startsWith('cmn')) score += 6;
    else continue;

    const name = String(v.name || '');
    if (/natural|online/i.test(name)) score += 6;
    if (/xiaoxiao/i.test(name)) score += 9;
    else if (/xiaoyi/i.test(name)) score += 8;
    else if (/huihui/i.test(name)) score += 7;
    else if (/yaoyao|yunxi|yunyang/i.test(name)) score += 6;
    else if (/google/i.test(name)) score += 5;
    else if (/ting-?ting|mei-?jia|kangkang/i.test(name)) score += 4;
    if (/中文|普通话|chinese/i.test(name)) score += 3;
    if (v.localService) score += 1;
    if (v.default) score += 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

export class SpeechManager {
  private supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';
  private voices: SpeechSynthesisVoice[] = [];
  private voice: SpeechSynthesisVoice | null = null;
  private token = 0;
  private enabled = true;
  private rate = 0.9;
  private locale: Locale = 'zh-CN';
  private lastSpoken = '';
  private onSpeakingChange?: (speaking: boolean) => void;

  init(onSpeakingChange?: (speaking: boolean) => void): void {
    this.onSpeakingChange = onSpeakingChange;
    if (!this.supported) return;
    const load = () => {
      try {
        this.voices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.voices = [];
      }
      const picked = pickVoiceForLocale(this.voices, this.locale);
      if (picked) this.voice = picked;
    };
    load();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', load);
    } catch {
      /* ignore */
    }
    setTimeout(load, 400);
    setTimeout(load, 1500);
  }

  setEnabled(val: boolean): void {
    this.enabled = val;
    if (!val) this.stop();
  }

  setRate(rate: number): void {
    this.rate = Math.max(0.7, Math.min(1.2, rate));
  }

  setLocale(locale: Locale): void {
    this.locale = locale;
    this.voice = pickVoiceForLocale(this.voices, this.locale);
  }

  getLastSpoken(): string {
    return this.lastSpoken;
  }

  speak(text: string, opts?: { onend?: () => void }): void {
    this.lastSpoken = String(text || '');
    this.token += 1;
    const myToken = this.token;
    if (!this.supported) {
      opts?.onend?.();
      return;
    }
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
    if (!this.enabled || !text) {
      this.onSpeakingChange?.(false);
      opts?.onend?.();
      return;
    }
    if (!this.voice) {
      try {
        this.voices = window.speechSynthesis.getVoices() || [];
      } catch {
        this.voices = [];
      }
      this.voice = pickVoiceForLocale(this.voices, this.locale);
    }

    let u: SpeechSynthesisUtterance;
    try {
      u = new window.SpeechSynthesisUtterance(String(text));
    } catch {
      opts?.onend?.();
      return;
    }
    u.lang = this.locale;
    u.rate = this.rate;
    u.pitch = 1.08;
    u.volume = 1;
    if (this.voice) u.voice = this.voice;

    let finished = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const done = () => {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      if (myToken === this.token) this.onSpeakingChange?.(false);
      opts?.onend?.();
    };
    u.onstart = () => this.onSpeakingChange?.(true);
    u.onend = done;
    u.onerror = done;
    this.onSpeakingChange?.(true);
    try {
      window.speechSynthesis.speak(u);
    } catch {
      done();
      return;
    }
    timer = setTimeout(done, Math.max(5000, text.length * 460));
  }

  stop(): void {
    this.token += 1;
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    this.onSpeakingChange?.(false);
  }
}
