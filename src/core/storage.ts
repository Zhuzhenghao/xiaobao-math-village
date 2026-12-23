import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import { normalizeLocale } from '../i18n';
import { newLearningProfile, normalizeLearningProfile } from './adaptive';
import { DEFAULT_SETTINGS, normalizeState } from './mathEngine';
import type { DifficultyRange, GameSettings, GameState, LearningProfile } from './types';

const DB_NAME = 'xiaobao-math-village-db';
const DB_VERSION = 1;
const STORE_NAME = 'kv';

const V1_SAVE_KEY = 'xiaobao-math-village-v1';
const V1_PREF_KEY = 'xiaobao-math-village-prefs-v1';
const SAVE_KEY = 'xiaobao-math-village-pro-save-v2';
const SETTINGS_KEY = 'xiaobao-math-village-pro-settings-v2';
const PROFILE_KEY = 'xiaobao-math-village-pro-profile-v2';

interface MathVillageDB extends DBSchema {
  kv: {
    key: string;
    value: unknown;
  };
}

let dbPromise: Promise<IDBPDatabase<MathVillageDB>> | null = null;
let backend: 'indexeddb' | 'localstorage' = 'localstorage';
let hydrated = false;

const cache = new Map<string, unknown>();

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined';
}

function getLocalStorageItem(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function setLocalStorageItem(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  } catch {
    /* ignore quota/private-mode errors */
  }
}

function removeLocalStorageItem(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

async function getDb(): Promise<IDBPDatabase<MathVillageDB> | null> {
  if (!hasIndexedDB()) return null;
  try {
    if (!dbPromise) {
      dbPromise = openDB<MathVillageDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        },
      });
    }
    return await dbPromise;
  } catch {
    dbPromise = null;
    return null;
  }
}

function writeAsync(key: string, value: unknown): void {
  cache.set(key, value);
  setLocalStorageItem(key, JSON.stringify(value));
  void getDb().then((db) => {
    if (!db) return;
    return db.put(STORE_NAME, value, key).catch(() => {
      /* ignore write error */
    });
  });
}

function deleteAsync(key: string): void {
  cache.delete(key);
  removeLocalStorageItem(key);
  void getDb().then((db) => {
    if (!db) return;
    return db.delete(STORE_NAME, key).catch(() => {
      /* ignore delete error */
    });
  });
}

function parseSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const parsed = raw as Partial<GameSettings>;
  const maxNumber: DifficultyRange =
    parsed.maxNumber === 5 || parsed.maxNumber === 10 || parsed.maxNumber === 20
      ? parsed.maxNumber
      : DEFAULT_SETTINGS.maxNumber;
  return {
    maxNumber,
    allowThreeTerms:
      typeof parsed.allowThreeTerms === 'boolean' ? parsed.allowThreeTerms : DEFAULT_SETTINGS.allowThreeTerms,
    wrongPenalty: typeof parsed.wrongPenalty === 'boolean' ? parsed.wrongPenalty : DEFAULT_SETTINGS.wrongPenalty,
    adaptiveFocus: typeof parsed.adaptiveFocus === 'boolean' ? parsed.adaptiveFocus : DEFAULT_SETTINGS.adaptiveFocus,
    soundOn: typeof parsed.soundOn === 'boolean' ? parsed.soundOn : DEFAULT_SETTINGS.soundOn,
    bgmOn: typeof parsed.bgmOn === 'boolean' ? parsed.bgmOn : DEFAULT_SETTINGS.bgmOn,
    speechRate:
      typeof parsed.speechRate === 'number'
        ? Math.max(0.7, Math.min(1.2, parsed.speechRate))
        : DEFAULT_SETTINGS.speechRate,
    locale: normalizeLocale(parsed.locale),
  };
}

/**
 * Initialize IndexedDB via `idb`, hydrate in-memory cache, and seamlessly
 * migrate any pre-existing localStorage v1/v2 data into IndexedDB.
 */
export async function initStorage(): Promise<'indexeddb' | 'localstorage'> {
  const db = await getDb();
  if (!db) {
    backend = 'localstorage';
    hydrated = true;
    return backend;
  }

  backend = 'indexeddb';
  try {
    const [idbSettings, idbSave, idbProfile] = await Promise.all([
      db.get(STORE_NAME, SETTINGS_KEY),
      db.get(STORE_NAME, SAVE_KEY),
      db.get(STORE_NAME, PROFILE_KEY),
    ]);

    if (idbSettings !== undefined) {
      cache.set(SETTINGS_KEY, idbSettings);
    } else {
      const legacy = getLocalStorageItem(SETTINGS_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        cache.set(SETTINGS_KEY, parsed);
        await db.put(STORE_NAME, parsed, SETTINGS_KEY);
      }
    }

    if (idbSave !== undefined) {
      cache.set(SAVE_KEY, idbSave);
    } else {
      const legacy = getLocalStorageItem(SAVE_KEY) || getLocalStorageItem(V1_SAVE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        cache.set(SAVE_KEY, parsed);
        await db.put(STORE_NAME, parsed, SAVE_KEY);
      }
    }

    if (idbProfile !== undefined) {
      cache.set(PROFILE_KEY, idbProfile);
    } else {
      const legacy = getLocalStorageItem(PROFILE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy);
        cache.set(PROFILE_KEY, parsed);
        await db.put(STORE_NAME, parsed, PROFILE_KEY);
      }
    }
  } catch {
    /* fall back gracefully to whatever was loaded */
  }

  hydrated = true;
  return backend;
}

export function getStorageBackend(): 'indexeddb' | 'localstorage' {
  return backend;
}

export function resetStorageCacheForTests(): void {
  cache.clear();
  hydrated = false;
  dbPromise = null;
  backend = 'localstorage';
}

export function loadSettings(): GameSettings {
  try {
    if (cache.has(SETTINGS_KEY)) {
      return parseSettings(cache.get(SETTINGS_KEY));
    }
    const raw = getLocalStorageItem(SETTINGS_KEY);
    if (raw) {
      return parseSettings(JSON.parse(raw));
    }
    const v1Pref = getLocalStorageItem(V1_PREF_KEY);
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
  writeAsync(SETTINGS_KEY, settings);
}

export function loadSave(settings: GameSettings): GameState | null {
  try {
    if (cache.has(SAVE_KEY)) {
      const data = cache.get(SAVE_KEY) as { state?: unknown };
      return normalizeState(data?.state, settings);
    }
    if (!hydrated) {
      const raw = getLocalStorageItem(SAVE_KEY) || getLocalStorageItem(V1_SAVE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as { state?: unknown };
        return normalizeState(data?.state, settings);
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function saveGame(state: GameState): void {
  writeAsync(SAVE_KEY, { state, savedAt: Date.now() });
}

export function clearSave(): void {
  deleteAsync(SAVE_KEY);
}

export function loadProfile(): LearningProfile {
  try {
    if (cache.has(PROFILE_KEY)) {
      return normalizeLearningProfile(cache.get(PROFILE_KEY));
    }
    const raw = getLocalStorageItem(PROFILE_KEY);
    if (raw) {
      return normalizeLearningProfile(JSON.parse(raw));
    }
  } catch {
    /* ignore */
  }
  return newLearningProfile();
}

export function saveProfile(profile: LearningProfile): void {
  writeAsync(PROFILE_KEY, profile);
}

export function clearProfile(): void {
  deleteAsync(PROFILE_KEY);
}

export function exportAllData(state: GameState, settings: GameSettings, profile: LearningProfile): string {
  return JSON.stringify(
    {
      app: 'xiaobao-math-village',
      storage: backend,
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
    const settings = data.settings ? parseSettings(data.settings) : null;
    const state = data.state ? normalizeState(data.state, settings || DEFAULT_SETTINGS) : null;
    const profile = data.profile ? normalizeLearningProfile(data.profile) : null;
    if (!state && !profile) return null;
    return { state, settings, profile };
  } catch {
    return null;
  }
}
