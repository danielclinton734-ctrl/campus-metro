import assert from 'node:assert/strict';
import test from 'node:test';

import { createSampleClasses, SAMPLE_CLASSES } from '../src/data/sampleClasses.js';
import {
  DEFAULT_SETTINGS,
  exportTimetableJson,
  fetchInitialTimetable,
  loadDemoCourses,
  normalizeColorLine,
  normalizeSettings,
  normalizeThemeMode,
  parseImportedTimetable,
  persistTimetable,
  resetAllCourses,
  resetSingleCourse,
  resetWeekdayCourses,
  resolveInitialFilter,
} from '../src/services/timetableService.js';
import { STORAGE_KEY, loadStateDetailed, saveStateDetailed } from '../src/storage.js';
import {
  COLOR_LINE_OPTIONS,
  DAY_KEYS,
  LINES,
  THEME_OPTIONS,
  buildThemePalette,
  keyForDate,
  lineTextColor,
  palettes,
  tint,
} from '../src/theme.js';
import {
  countdownLabel,
  durationOf,
  findDepartures,
  formatDuration,
  formatTime,
  fromMinutes,
  normalizeTime,
  sortClasses,
  statusOf,
  suggestSlot,
  toMinutes,
} from '../src/utils/time.js';
import { isValidRecord, sanitizeRecord, validateClass } from '../src/utils/validation.js';

function createMemoryDriver(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    async getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    async setItem(k, v) {
      map.set(k, v);
    },
  };
}

test('time utilities parse, format, and normalize inputs accurately', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(toMinutes('25:00'), null);
  assert.equal(fromMinutes(570), '09:30');
  assert.equal(normalizeTime('930'), '09:30');
  assert.equal(normalizeTime('9'), '09:00');
  assert.equal(normalizeTime('14.45'), '14:45');
  assert.equal(normalizeTime('99:99'), '99:99');
  assert.equal(formatTime('14:30', true), '14:30');
  assert.equal(formatTime('14:30', false), '2:30 PM');
  assert.equal(formatTime('00:05', false), '12:05 AM');
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(60), '1h');
  assert.equal(formatDuration(45), '45m');
});

test('sortClasses supports time, code, and duration sorting', () => {
  const items = [
    { id: '1', day: 'MON', code: 'CS 391', start: '15:00', end: '17:00' },
    { id: '2', day: 'MON', code: 'CS 301', start: '09:00', end: '10:30' },
    { id: '3', day: 'MON', code: 'MA 220', start: '13:30', end: '14:30' },
  ];
  assert.deepEqual(
    sortClasses(items, 'time').map((x) => x.id),
    ['2', '3', '1']
  );
  assert.deepEqual(
    sortClasses(items, 'code').map((x) => x.id),
    ['2', '1', '3']
  );
  assert.deepEqual(
    sortClasses(items, 'duration').map((x) => x.id),
    ['1', '2', '3']
  );
});

test('statusOf, findDepartures, countdownLabel, and suggestSlot handle live schedule states', () => {
  const classes = createSampleClasses();
  // Monday 09:30 -> CS 301 (09:00-10:30) is boarding now, CS 305 (10:45-12:15) is next.
  const dep = findDepartures(classes, 'MON', 9 * 60 + 30);
  assert.equal(dep.current.code, 'CS 301');
  assert.equal(dep.next.code, 'CS 305');
  assert.equal(dep.dayOffset, 0);
  assert.equal(dep.minutesAway, 75);
  assert.equal(statusOf(dep.current, 'MON', 9 * 60 + 30), 'now');
  assert.equal(statusOf(dep.next, 'MON', 9 * 60 + 30), 'upcoming');
  assert.equal(statusOf(dep.current, 'MON', 11 * 60), 'done');
  assert.equal(countdownLabel(75), '1h 15m');

  // Sunday has no classes -> next departure is Monday morning.
  const sunDep = findDepartures(classes, 'SUN', 12 * 60);
  assert.equal(sunDep.current, null);
  assert.equal(sunDep.next.day, 'MON');
  assert.equal(sunDep.dayOffset, 1);

  // suggestSlot avoids overlaps on Monday.
  const slot = suggestSlot(classes, 'MON');
  assert.equal(slot.start, '17:00');
  assert.equal(slot.end, '18:00');
});

test('validateClass enforces required fields, bounds, and track conflict detection', () => {
  const existing = createSampleClasses();
  const emptyErrs = validateClass({ code: '', title: '', room: '', day: 'MON', type: 'Lecture', start: 'bad', end: 'bad' }, existing);
  assert.ok(emptyErrs.code);
  assert.ok(emptyErrs.title);
  assert.ok(emptyErrs.room);
  assert.ok(emptyErrs.start);
  assert.ok(emptyErrs.end);

  const clashErrs = validateClass(
    { id: null, code: 'CS 400', title: 'Compilers', room: 'C-101', day: 'MON', type: 'Lecture', start: '09:30', end: '10:30' },
    existing
  );
  assert.match(clashErrs.conflict, /CS 301/);

  // Editing the same class against its own slot should NOT self-conflict.
  const selfEdit = { ...existing[0] };
  assert.deepEqual(validateClass(selfEdit, existing), {});
});

test('sample classes are valid and conflict-free across the week', () => {
  assert.equal(SAMPLE_CLASSES.length, 17);
  for (const cls of SAMPLE_CLASSES) {
    assert.equal(isValidRecord(cls), true);
    assert.deepEqual(validateClass(cls, SAMPLE_CLASSES), {});
    assert.ok(durationOf(cls) >= 15);
  }
  assert.equal(DAY_KEYS.length, 7);
  assert.equal(LINES.length, 7);
  assert.equal(keyForDate(new Date('2026-12-11T10:00:00')), 'FRI');
  assert.equal(tint('#E5484D', 0.2), '#E5484D33');
});

test('storage guards corrupted entries and surfaces storage errors', async () => {
  const driver = createMemoryDriver({
    [STORAGE_KEY]: JSON.stringify({
      version: 1,
      filter: 'MON',
      settings: { mode: 'day', use24: false },
      classes: [
        SAMPLE_CLASSES[0],
        { id: 'bad', day: 'XYZ', start: '99:99', end: '10:00', code: 'X', title: 'Bad' },
      ],
    }),
  });
  const loaded = await loadStateDetailed(driver);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.data.classes.length, 1);
  assert.equal(loaded.recoveredCount, 1);

  const brokenDriver = createMemoryDriver({ [STORAGE_KEY]: '{not-json' });
  const broken = await loadStateDetailed(brokenDriver);
  assert.equal(broken.ok, false);
  assert.ok(broken.error);

  const failingWriteDriver = {
    async getItem() {
      return null;
    },
    async setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  const saveRes = await saveStateDetailed({ classes: [], filter: 'ALL', settings: DEFAULT_SETTINGS }, failingWriteDriver);
  assert.equal(saveRes.ok, false);
  assert.match(saveRes.error, /QuotaExceededError/);
});

test('timetableService handles startup resolution, persistence, export, and import validation', async () => {
  const driver = createMemoryDriver();
  const initial = await fetchInitialTimetable(driver);
  assert.equal(initial.ok, true);
  assert.equal(initial.source, 'demo');
  assert.equal(initial.classes.length, 17);

  const customSettings = normalizeSettings({ mode: 'day', use24: false, startupView: 'last', sortBy: 'code' });
  await persistTimetable({ classes: [SAMPLE_CLASSES[0]], filter: 'MON', settings: customSettings }, driver);
  const restored = await fetchInitialTimetable(driver);
  assert.equal(restored.source, 'storage');
  assert.equal(restored.classes.length, 1);
  assert.equal(restored.filter, 'MON');
  assert.equal(restored.settings.mode, 'day');

  assert.equal(resolveInitialFilter('TUE', { startupView: 'all' }), 'ALL');
  assert.equal(resolveInitialFilter('TUE', { startupView: 'last' }), 'TUE');

  const json = exportTimetableJson([SAMPLE_CLASSES[0]], customSettings);
  const imported = parseImportedTimetable(json);
  assert.equal(imported.ok, true);
  assert.equal(imported.classes.length, 1);
  assert.equal(imported.classes[0].code, SAMPLE_CLASSES[0].code);
  assert.equal(imported.settings.mode, 'day');

  const badImport = parseImportedTimetable('{broken');
  assert.equal(badImport.ok, false);

  const conflictImport = parseImportedTimetable(
    JSON.stringify([
      SAMPLE_CLASSES[0],
      { ...SAMPLE_CLASSES[0], id: 'dup_overlap' },
      sanitizeRecord({ id: 'ok2', day: 'SUN', code: 'CS 101', title: 'Extra Seminar', start: '10:00', end: '11:00', room: 'A-1' }),
    ])
  );
  assert.equal(conflictImport.ok, true);
  assert.equal(conflictImport.classes.length, 2);
  assert.equal(conflictImport.skippedCount, 1);
});

function contrastRatio(hex1, hex2) {
  const lum = (hex) => {
    const clean = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(clean.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(hex1);
  const l2 = lum(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('theme defaults to Light, has exactly Light and Dark choices, and persists preference across reload', async () => {
  assert.deepEqual(
    THEME_OPTIONS.map((t) => t.label),
    ['Light', 'Dark']
  );
  assert.deepEqual(
    COLOR_LINE_OPTIONS.map((c) => c.label),
    ['Ruby Line', 'Saffron Line', 'Jade Line', 'Cobalt Line', 'Violet Line']
  );
  assert.equal(DEFAULT_SETTINGS.mode, 'day');
  assert.equal(DEFAULT_SETTINGS.colorLine, 'saffron');
  assert.equal(normalizeThemeMode(undefined), 'day');
  assert.equal(normalizeThemeMode('light'), 'day');
  assert.equal(normalizeThemeMode('dark'), 'night');
  assert.equal(normalizeColorLine('Violet Line'), 'violet');
  assert.equal(normalizeColorLine('unknown'), 'saffron');
  assert.ok(palettes.day.accent && palettes.day.secondaryAccent);
  assert.ok(palettes.night.accent && palettes.night.secondaryAccent);
  assert.notEqual(lineTextColor(LINES[1], 'day'), LINES[1].color);

  // Verify WCAG AA (>= 4.5:1) contrast for every color line in both Light and Dark appearances.
  for (const mode of ['day', 'night']) {
    for (const opt of COLOR_LINE_OPTIONS) {
      const p = buildThemePalette(mode, opt.key);
      assert.ok(
        contrastRatio(p.onAccent, p.accent) >= 4.5,
        `${mode}/${opt.key} onAccent contrast too low`
      );
      assert.ok(
        contrastRatio(p.accentInk, p.surface) >= 4.5,
        `${mode}/${opt.key} accentInk on surface contrast too low`
      );
    }
  }

  const driver = createMemoryDriver();
  const firstLoad = await fetchInitialTimetable(driver);
  assert.equal(firstLoad.settings.mode, 'day');
  assert.equal(firstLoad.settings.colorLine, 'saffron');

  const customSettings = normalizeSettings({ ...firstLoad.settings, mode: 'night', colorLine: 'jade' });
  await persistTimetable({ classes: firstLoad.classes, filter: 'MON', settings: customSettings }, driver);

  const reloaded = await fetchInitialTimetable(driver);
  assert.equal(reloaded.settings.mode, 'night');
  assert.equal(reloaded.settings.colorLine, 'jade');
  assert.equal(reloaded.classes.length, firstLoad.classes.length);

  // Changing appearance independently preserves colorLine, and changing colorLine preserves appearance.
  const lightJade = normalizeSettings({ ...reloaded.settings, mode: 'day' });
  await persistTimetable({ classes: reloaded.classes, filter: 'MON', settings: lightJade }, driver);
  const reloadedLightJade = await fetchInitialTimetable(driver);
  assert.equal(reloadedLightJade.settings.mode, 'day');
  assert.equal(reloadedLightJade.settings.colorLine, 'jade');
});

test('resetSingleCourse clears only the targeted course and persists', async () => {
  const driver = createMemoryDriver();
  const initial = await fetchInitialTimetable(driver);
  const target = initial.classes.find((c) => c.day === 'MON');
  const res = await resetSingleCourse(initial.classes, target.id, initial.settings, 'MON', driver);
  assert.equal(res.ok, true);
  assert.equal(res.removed.id, target.id);
  assert.equal(res.classes.length, initial.classes.length - 1);
  assert.equal(res.classes.some((c) => c.id === target.id), false);

  const reloaded = await fetchInitialTimetable(driver);
  assert.equal(reloaded.classes.length, initial.classes.length - 1);
  assert.equal(reloaded.classes.some((c) => c.id === target.id), false);
});

test('resetWeekdayCourses clears only that weekday while leaving other weekdays intact, and loadDemoCourses restores all', async () => {
  const driver = createMemoryDriver();
  const initial = await fetchInitialTimetable(driver);
  const monCount = initial.classes.filter((c) => c.day === 'MON').length;
  const tueCount = initial.classes.filter((c) => c.day === 'TUE').length;
  assert.ok(monCount > 0 && tueCount > 0);

  const monReset = await resetWeekdayCourses(initial.classes, 'MON', initial.settings, 'ALL', driver);
  assert.equal(monReset.ok, true);
  assert.equal(monReset.removedCount, monCount);
  assert.equal(monReset.classes.filter((c) => c.day === 'MON').length, 0);
  assert.equal(monReset.classes.filter((c) => c.day === 'TUE').length, tueCount);

  const afterMonReload = await fetchInitialTimetable(driver);
  assert.equal(afterMonReload.classes.filter((c) => c.day === 'MON').length, 0);
  assert.equal(afterMonReload.classes.filter((c) => c.day === 'TUE').length, tueCount);

  const restored = await loadDemoCourses(afterMonReload.settings, 'ALL', driver);
  assert.equal(restored.ok, true);
  assert.equal(restored.classes.length, 17);
  assert.equal(restored.classes.filter((c) => c.day === 'MON').length, monCount);

  const afterDemoReload = await fetchInitialTimetable(driver);
  assert.equal(afterDemoReload.classes.length, 17);
  assert.equal(afterDemoReload.classes.filter((c) => c.day === 'MON').length, monCount);
});

test('resetAllCourses clears courses and saved progress, persists empty state, and handles storage failures', async () => {
  const driver = createMemoryDriver();
  const initial = await fetchInitialTimetable(driver);
  const activeSettings = normalizeSettings({
    ...initial.settings,
    mode: 'night',
    starredOnly: true,
    typeFilter: 'Lab',
  });

  const resetRes = await resetAllCourses(activeSettings, 'MON', driver);
  assert.equal(resetRes.ok, true);
  assert.equal(resetRes.clearedSettings.starredOnly, false);
  assert.equal(resetRes.clearedSettings.typeFilter, 'ALL');
  assert.equal(resetRes.clearedSettings.mode, 'night');

  const afterReset = await fetchInitialTimetable(driver);
  assert.equal(afterReset.source, 'storage');
  assert.equal(afterReset.classes.length, 0);
  assert.equal(afterReset.settings.starredOnly, false);
  assert.equal(afterReset.settings.typeFilter, 'ALL');
  assert.equal(afterReset.settings.mode, 'night');

  // Add a course after reset and confirm persistence.
  const added = { ...SAMPLE_CLASSES[0], id: 'after_reset_1' };
  await persistTimetable({ classes: [added], filter: 'MON', settings: afterReset.settings }, driver);
  const afterAdd = await fetchInitialTimetable(driver);
  assert.equal(afterAdd.classes.length, 1);
  assert.equal(afterAdd.classes[0].id, 'after_reset_1');

  // Failing storage driver reports error cleanly.
  const failingDriver = {
    async getItem() {
      return null;
    },
    async setItem() {
      throw new Error('Disk full');
    },
  };
  const failedReset = await resetAllCourses(activeSettings, 'MON', failingDriver);
  assert.equal(failedReset.ok, false);
  assert.match(failedReset.error, /Disk full/);
});

