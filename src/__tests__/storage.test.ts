// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { newLearningProfile } from '../core/adaptive';
import { DEFAULT_SETTINGS, newState } from '../core/mathEngine';
import {
  clearSave,
  exportAllData,
  importAllData,
  initStorage,
  loadProfile,
  loadSave,
  loadSettings,
  resetStorageCacheForTests,
  saveGame,
  saveProfile,
  saveSettings,
} from '../core/storage';

describe('storage layer (IndexedDB with localStorage fallback & migration)', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    resetStorageCacheForTests();
  });

  it('persists and loads settings, game state, and learning profile cleanly', async () => {
    await initStorage();

    const customSettings = { ...DEFAULT_SETTINGS, maxNumber: 10 as const, locale: 'en-US' as const };
    saveSettings(customSettings);
    expect(loadSettings()).toEqual(customSettings);

    const state = { ...newState(), money: 6, apples: 4, cycles: 1 };
    saveGame(state);
    expect(loadSave(customSettings)?.money).toBe(6);
    expect(loadSave(customSettings)?.apples).toBe(4);

    const profile = { ...newLearningProfile(), bestStreak: 9 };
    saveProfile(profile);
    expect(loadProfile().bestStreak).toBe(9);

    clearSave();
    expect(loadSave(customSettings)).toBeNull();
  });

  it('exports and imports full JSON backup cleanly', () => {
    const state = { ...newState(), money: 5, cycles: 2 };
    const settings = { ...DEFAULT_SETTINGS, maxNumber: 10 as const };
    const profile = { ...newLearningProfile(), bestStreak: 7 };

    const json = exportAllData(state, settings, profile);
    const restored = importAllData(json);

    expect(restored).not.toBeNull();
    expect(restored!.state?.money).toBe(5);
    expect(restored!.state?.cycles).toBe(2);
    expect(restored!.settings?.maxNumber).toBe(10);
    expect(restored!.profile?.bestStreak).toBe(7);
  });
});
