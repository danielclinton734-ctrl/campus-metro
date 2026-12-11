import AsyncStorage from '@react-native-async-storage/async-storage';
import { DAY_KEYS } from './theme';
import { isValidRecord, sanitizeRecord } from './utils/validation';

export const STORAGE_KEY = 'campus-metro/state/v1';

/**
 * Loads raw persisted state with corrupted-data guards.
 * Accepts an optional storage driver for testing or swapping backends.
 */
export async function loadStateDetailed(driver = AsyncStorage) {
  try {
    const raw = await driver.getItem(STORAGE_KEY);
    if (!raw) return { ok: true, data: null, recoveredCount: 0, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.classes)) {
      return { ok: false, data: null, recoveredCount: 0, error: 'Saved timetable format was invalid.' };
    }
    const valid = parsed.classes.filter(isValidRecord).map(sanitizeRecord);
    const recoveredCount = parsed.classes.length - valid.length;
    return {
      ok: true,
      data: {
        classes: valid,
        filter: parsed.filter === 'ALL' || DAY_KEYS.includes(parsed.filter) ? parsed.filter : null,
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
      },
      recoveredCount,
      error: null,
    };
  } catch (e) {
    return {
      ok: false,
      data: null,
      recoveredCount: 0,
      error: e instanceof Error ? e.message : 'Unable to read saved timetable.',
    };
  }
}

export async function saveStateDetailed(state, driver = AsyncStorage) {
  try {
    await driver.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...state }));
    return { ok: true, error: null };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : 'Unable to save changes to device storage.',
    };
  }
}

export async function loadState(driver = AsyncStorage) {
  const res = await loadStateDetailed(driver);
  return res.ok ? res.data : null;
}

export async function saveState(state, driver = AsyncStorage) {
  const res = await saveStateDetailed(state, driver);
  return res.ok;
}
