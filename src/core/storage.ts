import { normalizeLocale } from '../i18n';
import { newLearningProfile, normalizeLearningProfile } from './adaptive';
import { DEFAULT_SETTINGS, normalizeState } from './mathEngine';
import type { DifficultyRange, GameSettings, GameState, LearningProfile } from './types';

const V1_SAVE_KEY = 'xiaobao-math-village-v1';
const V1_PREF_KEY = 'xiaobao-math-village-prefs-v1';
const SAVE_KEY = 'xiaobao-math-village-pro-save-v2';
const SETTINGS_KEY = 'xiaobao-math-village-pro-settings-v2';
const PROFILE_KEY = 'xiaobao-math-village-pro-profile-v2';

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      const maxNumber: DifficultyRange =
        parsed.maxNumber === 5 || parsed.maxNumber === 10 || parsed.maxNumber === 20
          ? parsed.maxNumber
          : DEFAULT_SETTINGS.maxNumber;
      return {
        maxNumber,
        allowThreeTerms:
          typeof parsed.allowThreeTerms === 'boolean' ? parsed.allowThreeTerms : DEFAULT_SETTINGS.allowThreeTerms,
        wrongPenalty: typeof parsed.wrongPenalty === 'boolean' ? parsed.wrongPenalty : DEFAULT_SETTINGS.wrongPenalty,
        adaptiveFocus:
          typeof parsed.adaptiveFocus === 'boolean' ? parsed.adaptiveFocus : DEFAULT_SETTINGS.adaptiveFocus,
        soundOn: typeof parsed.soundOn === 'boolean' ? parsed.soundOn : DEFAULT_SETTINGS.soundOn,
        bgmOn: typeof parsed.bgmOn === 'boolean' ? parsed.bgmOn : DEFAULT_SETTINGS.bgmOn,
        speechRate:
          typeof parsed.speechRate === 'number'
            ? Math.max(0.7, Math.min(1.2, parsed.speechRate))
            : DEFAULT_SETTINGS.speechRate,
        locale: normalizeLocale(parsed.locale),
      };
    }
    // Migrate v1 sound preference if available
    const v1Pref = localStorage.getItem(V1_PREF_KEY);
    if (v1Pref) {
      const parsed = JSON.parse(v1Pref) as { soundOn?: boolean };
      if (typeof parsed.soundOn === 'boolean') {
        return { ...DEFAULT_SETTINGS, soundOn: parsed.soundOn };
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}

export function loadSave(settings: GameSettings): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as { state?: unknown };
      return normalizeState(data?.state, settings);
    }
    // Seamless v1 migration!
    const v1 = localStorage.getItem(V1_SAVE_KEY);
    if (v1) {
      const data = JSON.parse(v1) as { state?: unknown };
      return normalizeState(data?.state, settings);
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ state, savedAt: Date.now() }));
  } catch {
    /* ignore */
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadProfile(): LearningProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return normalizeLearningProfile(JSON.parse(raw));
    }
  } catch {
    /* ignore */
  }
  return newLearningProfile();
}

export function saveProfile(profile: LearningProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
}

export function clearProfile(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    /* ignore */
  }
}

export function exportAllData(state: GameState, settings: GameSettings, profile: LearningProfile): string {
  return JSON.stringify(
    {
      app: 'xiaobao-math-village-pro',
      exportedAt: new Date().toISOString(),
      state,
      settings,
      profile,
    },
    null,
    2,
  );
}

export function importAllData(jsonText: string): {
  state: GameState | null;
  settings: GameSettings | null;
  profile: LearningProfile | null;
} | null {
  try {
    const data = JSON.parse(jsonText) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;
    const settings = data.settings ? { ...DEFAULT_SETTINGS, ...(data.settings as Partial<GameSettings>) } : null;
    const state = data.state ? normalizeState(data.state, settings || DEFAULT_SETTINGS) : null;
    const profile = data.profile ? normalizeLearningProfile(data.profile) : null;
    if (!state && !profile) return null;
    return { state, settings, profile };
  } catch {
    return null;
  }
}
