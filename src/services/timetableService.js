import { INSTITUTION_META, createSampleClasses } from '../data/sampleClasses';
import { loadStateDetailed, saveStateDetailed } from '../storage';
import { CLASS_TYPES, COLOR_LINE_BY_KEY, DAY_KEYS, SORT_OPTIONS, STARTUP_MODES, keyForDate } from '../theme';
import { newId } from '../utils/id';
import { toMinutes } from '../utils/time';
import { isValidRecord, sanitizeRecord, validateClass } from '../utils/validation';

export const DEFAULT_SETTINGS = {
  mode: 'day',
  colorLine: 'saffron',
  use24: true,
  starredOnly: false,
  typeFilter: 'ALL',
  sortBy: 'time',
  startupView: 'today',
  boardingAlerts: true,
};

export function normalizeThemeMode(rawMode) {
  if (rawMode === 'night' || rawMode === 'dark') return 'night';
  if (rawMode === 'day' || rawMode === 'light') return 'day';
  return DEFAULT_SETTINGS.mode;
}

export function normalizeColorLine(rawLine) {
  if (typeof rawLine === 'string') {
    const key = rawLine.trim().toLowerCase().replace(/\s+line$/, '');
    if (COLOR_LINE_BY_KEY[key]) return key;
  }
  return DEFAULT_SETTINGS.colorLine;
}

export function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    mode: normalizeThemeMode(s.mode),
    colorLine: normalizeColorLine(s.colorLine),
    use24: typeof s.use24 === 'boolean' ? s.use24 : DEFAULT_SETTINGS.use24,
    starredOnly: typeof s.starredOnly === 'boolean' ? s.starredOnly : DEFAULT_SETTINGS.starredOnly,
    typeFilter: s.typeFilter === 'ALL' || CLASS_TYPES.some((t) => t.key === s.typeFilter) ? s.typeFilter : 'ALL',
    sortBy: SORT_OPTIONS.some((o) => o.key === s.sortBy) ? s.sortBy : 'time',
    startupView: STARTUP_MODES.some((m) => m.key === s.startupView) ? s.startupView : 'today',
    boardingAlerts: typeof s.boardingAlerts === 'boolean' ? s.boardingAlerts : DEFAULT_SETTINGS.boardingAlerts,
  };
}

export function resolveInitialFilter(savedFilter, settings, now = new Date()) {
  const today = keyForDate(now);
  if (settings.startupView === 'all') return 'ALL';
  if (settings.startupView === 'last' && (savedFilter === 'ALL' || DAY_KEYS.includes(savedFilter))) {
    return savedFilter;
  }
  return today;
}

/**
 * Swappable timetable repository service.
 * Currently backed by local AsyncStorage + synthetic mock data fallback.
 */
export async function fetchInitialTimetable(driver) {
  const result = await loadStateDetailed(driver);
  const now = new Date();
  if (!result.ok) {
    const settings = { ...DEFAULT_SETTINGS };
    return {
      ok: false,
      source: 'demo',
      classes: createSampleClasses(),
      filter: resolveInitialFilter(null, settings, now),
      settings,
      recoveredCount: 0,
      error: result.error,
    };
  }
  if (!result.data) {
    const settings = { ...DEFAULT_SETTINGS };
    return {
      ok: true,
      source: 'demo',
      classes: createSampleClasses(),
      filter: resolveInitialFilter(null, settings, now),
      settings,
      recoveredCount: 0,
      error: null,
    };
  }
  const settings = normalizeSettings(result.data.settings);
  return {
    ok: true,
    source: 'storage',
    classes: result.data.classes,
    filter: resolveInitialFilter(result.data.filter, settings, now),
    settings,
    recoveredCount: result.recoveredCount,
    error: null,
  };
}

export async function persistTimetable(state, driver) {
  return saveStateDetailed(state, driver);
}

export async function resetSingleCourse(classes, courseId, settings, filter, driver) {
  const removed = classes.find((c) => c.id === courseId) || null;
  if (!removed) return { ok: true, classes, removed: null, error: null };
  const nextClasses = classes.filter((c) => c.id !== courseId);
  const res = await persistTimetable({ classes: nextClasses, filter, settings: normalizeSettings(settings) }, driver);
  return { ...res, classes: res.ok ? nextClasses : classes, removed };
}

export async function resetWeekdayCourses(classes, dayKey, settings, filter, driver) {
  const removedCount = classes.filter((c) => c.day === dayKey).length;
  if (removedCount === 0) return { ok: true, classes, removedCount: 0, error: null };
  const nextClasses = classes.filter((c) => c.day !== dayKey);
  const res = await persistTimetable({ classes: nextClasses, filter, settings: normalizeSettings(settings) }, driver);
  return { ...res, classes: res.ok ? nextClasses : classes, removedCount };
}

export async function resetAllCourses(settings, filter, driver) {
  const clearedSettings = {
    ...normalizeSettings(settings),
    starredOnly: false,
    typeFilter: 'ALL',
  };
  const res = await persistTimetable({ classes: [], filter, settings: clearedSettings }, driver);
  return { ...res, clearedSettings };
}

export async function loadDemoCourses(settings, filter, driver) {
  const demoClasses = createSampleClasses();
  const normalizedSettings = normalizeSettings(settings);
  const res = await persistTimetable({ classes: demoClasses, filter, settings: normalizedSettings }, driver);
  return { ...res, classes: demoClasses, settings: normalizedSettings };
}

export function getDemoTimetable() {
  return createSampleClasses();
}

export function exportTimetableJson(classes, settings) {
  return JSON.stringify(
    {
      app: 'campus-metro',
      version: 1,
      exportedAt: new Date().toISOString(),
      institution: INSTITUTION_META,
      settings: normalizeSettings(settings),
      classes,
    },
    null,
    2
  );
}

export function parseImportedTimetable(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch (e) {
    return { ok: false, classes: [], skippedCount: 0, error: 'Invalid JSON syntax. Paste a Campus Metro export.' };
  }

  const rawList = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.classes) ? parsed.classes : null;
  if (!rawList) {
    return { ok: false, classes: [], skippedCount: 0, error: 'JSON must be a class array or a Campus Metro backup object.' };
  }

  const accepted = [];
  let skippedCount = 0;

  for (const item of rawList) {
    const candidate = sanitizeRecord({ ...item, id: item?.id ? String(item.id) : newId() });
    if (!isValidRecord(candidate)) {
      skippedCount += 1;
      continue;
    }
    const errs = validateClass(candidate, accepted);
    if (Object.keys(errs).length > 0) {
      skippedCount += 1;
      continue;
    }
    // Ensure unique IDs across imported entries.
    const uniqueId = accepted.some((x) => x.id === candidate.id) ? newId() : candidate.id;
    const overlapping = accepted.some(
      (x) => x.day === candidate.day && toMinutes(x.start) < toMinutes(candidate.end) && toMinutes(candidate.start) < toMinutes(x.end)
    );
    if (overlapping) {
      skippedCount += 1;
      continue;
    }
    accepted.push({ ...candidate, id: uniqueId });
  }

  if (accepted.length === 0 && rawList.length > 0) {
    return {
      ok: false,
      classes: [],
      skippedCount,
      error: 'No valid, conflict-free classes found in the imported JSON.',
    };
  }

  const importedSettings =
    !Array.isArray(parsed) && parsed?.settings && typeof parsed.settings === 'object'
      ? normalizeSettings(parsed.settings)
      : null;

  return {
    ok: true,
    classes: accepted,
    settings: importedSettings,
    skippedCount,
    error: null,
  };
}
