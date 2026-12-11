import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import BackupModal from './src/components/BackupModal';
import ClassFormModal from './src/components/ClassFormModal';
import ConfirmDialog from './src/components/ConfirmDialog';
import StationSheet from './src/components/StationSheet';
import TabBar, { TAB_BAR_HEIGHT } from './src/components/TabBar';
import Toast from './src/components/Toast';
import ControlRoomScreen from './src/screens/ControlRoomScreen';
import NetworkScreen from './src/screens/NetworkScreen';
import RouteScreen from './src/screens/RouteScreen';
import {
  DEFAULT_SETTINGS,
  exportTimetableJson,
  fetchInitialTimetable,
  loadDemoCourses,
  persistTimetable,
  resetAllCourses,
  resetSingleCourse,
  resetWeekdayCourses,
} from './src/services/timetableService';
import { buildThemePalette, LINE_BY_KEY, MONO, ThemeContext, keyForDate, tint } from './src/theme';
import { newId } from './src/utils/id';
import { findDepartures, minutesOfDay, suggestSlot } from './src/utils/time';
import { useNow } from './src/utils/useNow';

const SHELL_MAX_WIDTH = 760;

export default function App() {
  return (
    <SafeAreaProvider>
      <Root />
    </SafeAreaProvider>
  );
}

function Root() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = useNow();

  const [ready, setReady] = useState(false);
  const [classes, setClasses] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [tab, setTab] = useState('route');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(null); // { mode: 'add' | 'edit', initial }
  const [detailId, setDetailId] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [backupMode, setBackupMode] = useState(null); // null | 'export' | 'import'
  const [storageNotice, setStorageNotice] = useState(null); // { message, canRetry }
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const alertedRef = useRef(new Set());
  const resetLockRef = useRef(false);
  const isDesktop = width >= SHELL_MAX_WIDTH;

  const showToast = useCallback((message, actionLabel = undefined, onAction = undefined) => {
    setToast({ message, actionLabel, onAction, key: Date.now() });
  }, []);
  const hideToast = useCallback(() => setToast(null), []);

  const loadInitial = useCallback(async () => {
    setReady(false);
    const res = await fetchInitialTimetable();
    setClasses(res.classes);
    setFilter(res.filter);
    setSettings(res.settings);
    if (!res.ok && res.error) {
      setStorageNotice({
        message: `Storage recovery: ${res.error} Loaded demo timetable instead.`,
        canRetry: false,
      });
    } else if (res.recoveredCount > 0) {
      setStorageNotice({
        message: `Skipped ${res.recoveredCount} corrupted course record${res.recoveredCount > 1 ? 's' : ''} during load.`,
        canRetry: false,
      });
    } else {
      setStorageNotice(null);
    }
    setReady(true);
  }, []);

  // Restore persisted state (courses, selected weekday, settings) on launch.
  useEffect(() => {
    let alive = true;
    (async () => {
      const res = await fetchInitialTimetable();
      if (!alive) return;
      setClasses(res.classes);
      setFilter(res.filter);
      setSettings(res.settings);
      if (!res.ok && res.error) {
        setStorageNotice({
          message: `Storage recovery: ${res.error} Loaded demo timetable instead.`,
          canRetry: false,
        });
      } else if (res.recoveredCount > 0) {
        setStorageNotice({
          message: `Skipped ${res.recoveredCount} corrupted course record${res.recoveredCount > 1 ? 's' : ''} during load.`,
          canRetry: false,
        });
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const saveCurrentState = useCallback(async (nextClasses, nextFilter, nextSettings) => {
    setIsSaving(true);
    const res = await persistTimetable({ classes: nextClasses, filter: nextFilter, settings: nextSettings });
    setIsSaving(false);
    if (!res.ok) {
      setStorageNotice({ message: res.error || 'Could not save to local storage.', canRetry: true });
    } else {
      setStorageNotice((prev) => (prev?.canRetry ? null : prev));
    }
  }, []);

  // Persist on every change after initial load.
  useEffect(() => {
    if (!ready) return;
    saveCurrentState(classes, filter, settings);
  }, [ready, classes, filter, settings, saveCurrentState]);

  // Subtle in-app boarding alert (zero OS permissions) when a course is starting soon or boarding now.
  useEffect(() => {
    if (!ready || !settings.boardingAlerts || classes.length === 0) return;
    const todayKey = keyForDate(now);
    const nowMin = minutesOfDay(now);
    const { current, next, dayOffset, minutesAway } = findDepartures(classes, todayKey, nowMin);
    const target = current || (dayOffset === 0 && minutesAway != null && minutesAway <= 5 ? next : null);
    if (!target) return;
    const alertKey = `${todayKey}_${target.id}_${current ? 'now' : 'soon'}`;
    if (alertedRef.current.has(alertKey)) return;
    alertedRef.current.add(alertKey);
    const msg = current
      ? `Boarding now: ${target.code} in ${target.room}`
      : `${target.code} departs in ${minutesAway} min (${target.room})`;
    showToast(msg, 'VIEW', () => setDetailId(target.id));
  }, [ready, settings.boardingAlerts, classes, now, showToast]);

  const theme = useMemo(
    () => ({
      c: buildThemePalette(settings.mode, settings.colorLine),
      mode: settings.mode,
      colorLine: settings.colorLine,
      use24: settings.use24,
    }),
    [settings.mode, settings.colorLine, settings.use24]
  );
  const { c } = theme;

  // Apply consistent page background, colorScheme, and keyboard focus-visible outline on Web.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.colorScheme = settings.mode === 'night' ? 'dark' : 'light';
    document.body.style.backgroundColor = c.bg;
    let styleEl = document.getElementById('campus-metro-focus');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'campus-metro-focus';
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `
      [tabindex]:focus-visible, button:focus-visible, a:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible {
        outline: 2px solid ${c.accentInk} !important;
        outline-offset: 2px !important;
      }
    `;
  }, [settings.mode, c.bg, c.accentInk]);

  const updateSettings = useCallback((patch) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const openAdd = useCallback(() => {
    const day = filter === 'ALL' ? keyForDate(now) : filter;
    const slot = suggestSlot(classes, day);
    setForm({
      mode: 'add',
      initial: { id: null, code: '', title: '', room: '', instructor: '', notes: '', type: 'Lecture', day, ...slot, starred: false },
    });
  }, [classes, filter, now]);

  const openEdit = useCallback((cls) => {
    setDetailId(null);
    setForm({ mode: 'edit', initial: { notes: '', instructor: '', ...cls } });
  }, []);

  const openDuplicate = useCallback(
    (cls) => {
      setDetailId(null);
      const slot = suggestSlot(classes, cls.day);
      setForm({
        mode: 'add',
        initial: {
          ...cls,
          id: null,
          ...slot,
          notes: cls.notes || '',
          instructor: cls.instructor || '',
        },
      });
    },
    [classes]
  );

  const saveClass = useCallback(
    (draft) => {
      if (form?.mode === 'edit') {
        setClasses((cs) => cs.map((x) => (x.id === draft.id ? draft : x)));
        showToast('Course updated');
      } else {
        const created = { ...draft, id: newId() };
        setClasses((cs) => [...cs, created]);
        if (filter !== 'ALL' && filter !== created.day) setFilter(created.day);
        showToast(`Added to ${LINE_BY_KEY[created.day].day}`);
      }
      setForm(null);
    },
    [filter, form?.mode, showToast]
  );

  const performResetCourse = useCallback(
    async (cls) => {
      if (resetLockRef.current) return;
      resetLockRef.current = true;
      setIsResetting(true);
      const backup = classes;
      try {
        const res = await resetSingleCourse(classes, cls.id, settings, filter);
        if (!res.ok) {
          setStorageNotice({ message: res.error || 'Could not reset course.', canRetry: true });
          showToast('Could not reset course');
          return;
        }
        setClasses(res.classes);
        setDetailId(null);
        showToast(`Reset ${cls.code}`, 'UNDO', () => setClasses(backup));
      } finally {
        resetLockRef.current = false;
        setIsResetting(false);
      }
    },
    [classes, settings, filter, showToast]
  );

  const requestResetCourse = useCallback(
    (cls) => {
      if (resetLockRef.current || isResetting) return;
      setDetailId(null);
      const line = LINE_BY_KEY[cls.day];
      setConfirm({
        title: `Reset ${cls.code}?`,
        message: `Only ${cls.code} · ${cls.title} on ${line.day} will be cleared. All other courses will remain intact.`,
        confirmLabel: 'Reset course',
        cancelLabel: 'Cancel',
        destructive: true,
        busy: isResetting,
        onConfirm: () => performResetCourse(cls),
      });
    },
    [isResetting, performResetCourse]
  );

  const performResetDay = useCallback(
    async (dayKey) => {
      if (resetLockRef.current) return;
      resetLockRef.current = true;
      setIsResetting(true);
      const backup = classes;
      const line = LINE_BY_KEY[dayKey];
      try {
        const res = await resetWeekdayCourses(classes, dayKey, settings, filter);
        if (!res.ok) {
          setStorageNotice({ message: res.error || `Could not reset ${line.day}.`, canRetry: true });
          showToast(`Could not reset ${line.day}`);
          return;
        }
        setClasses(res.classes);
        setDetailId((id) => (res.classes.some((c) => c.id === id) ? id : null));
        showToast(`Cleared ${line.day} (${res.removedCount})`, 'UNDO', () => setClasses(backup));
      } finally {
        resetLockRef.current = false;
        setIsResetting(false);
      }
    },
    [classes, settings, filter, showToast]
  );

  const requestResetDay = useCallback(
    (dayKey) => {
      if (resetLockRef.current || isResetting) return;
      const line = LINE_BY_KEY[dayKey];
      const dayCount = classes.filter((c) => c.day === dayKey).length;
      if (!line || dayCount === 0) return;
      setConfirm({
        title: `Reset ${line.day}?`,
        message: `This will clear only the ${dayCount} course${dayCount === 1 ? '' : 's'} on ${line.day} (${line.name}). Courses on all other weekdays will stay intact.`,
        confirmLabel: `Reset ${line.day}`,
        cancelLabel: 'Cancel',
        destructive: true,
        busy: isResetting,
        onConfirm: () => performResetDay(dayKey),
      });
    },
    [classes, isResetting, performResetDay]
  );

  const toggleStar = useCallback((id) => {
    setClasses((cs) => cs.map((x) => (x.id === id ? { ...x, starred: !x.starred } : x)));
  }, []);

  const rideLine = useCallback((key) => {
    setFilter(key);
    setTab('route');
  }, []);

  const filterByClassType = useCallback(
    (typeKey) => {
      setFilter('ALL');
      updateSettings({ typeFilter: typeKey, starredOnly: false });
      setQuery('');
      setTab('route');
    },
    [updateSettings]
  );

  const performLoadDemo = useCallback(async () => {
    if (resetLockRef.current) return;
    resetLockRef.current = true;
    setIsResetting(true);
    const backup = classes;
    try {
      const res = await loadDemoCourses(settings, filter);
      if (!res.ok) {
        setStorageNotice({ message: res.error || 'Could not restore demo courses.', canRetry: true });
        showToast('Could not load demo courses');
        return;
      }
      setClasses(res.classes);
      setDetailId(null);
      setStorageNotice(null);
      showToast('Demo courses restored', 'UNDO', () => setClasses(backup));
    } finally {
      resetLockRef.current = false;
      setIsResetting(false);
    }
  }, [classes, settings, filter, showToast]);

  const requestLoadDemo = useCallback(() => {
    if (resetLockRef.current || isResetting) return;
    if (classes.length === 0) {
      performLoadDemo();
      return;
    }
    setConfirm({
      title: 'Load demo courses?',
      message: 'This restores the original 17 sample courses and their weekday assignments, replacing your current list.',
      confirmLabel: 'Load demo courses',
      cancelLabel: 'Cancel',
      busy: isResetting,
      onConfirm: performLoadDemo,
    });
  }, [classes.length, isResetting, performLoadDemo]);

  const performResetAll = useCallback(async () => {
    if (resetLockRef.current) return;
    resetLockRef.current = true;
    setIsResetting(true);
    const backup = { classes, settings, query };
    try {
      const res = await resetAllCourses(settings, filter);
      if (!res.ok) {
        setStorageNotice({ message: res.error || 'Could not reset courses in local storage.', canRetry: true });
        showToast('Reset failed: storage unavailable');
        return;
      }
      setClasses([]);
      setSettings(res.clearedSettings);
      setQuery('');
      setDetailId(null);
      alertedRef.current.clear();
      setStorageNotice(null);
      showToast('All courses and progress cleared', 'UNDO', () => {
        setClasses(backup.classes);
        setSettings((s) => ({
          ...s,
          starredOnly: backup.settings.starredOnly,
          typeFilter: backup.settings.typeFilter,
        }));
        setQuery(backup.query);
      });
    } finally {
      resetLockRef.current = false;
      setIsResetting(false);
    }
  }, [classes, settings, query, filter, showToast]);

  const requestResetAll = useCallback(() => {
    if (resetLockRef.current || isResetting || classes.length === 0) return;
    setConfirm({
      title: 'Reset all courses?',
      message: `All ${classes.length} courses across every weekday and their saved progress (starred items and active filters) will be cleared.`,
      confirmLabel: 'Reset all',
      cancelLabel: 'Cancel',
      destructive: true,
      busy: isResetting,
      onConfirm: performResetAll,
    });
  }, [classes.length, isResetting, performResetAll]);

  const resetPreferences = useCallback(
    () =>
      setConfirm({
        title: 'Reset display & filter preferences?',
        message: 'Resets appearance to Light, color line to Saffron Line, clock format, sort order, and filters without removing courses.',
        confirmLabel: 'Reset',
        onConfirm: () => {
          setSettings(DEFAULT_SETTINGS);
          setQuery('');
          showToast('Preferences reset');
        },
      }),
    [showToast]
  );

  const handleImportResult = useCallback(
    (res) => {
      const backup = classes;
      setClasses(res.classes);
      if (res.settings) setSettings(res.settings);
      setBackupMode(null);
      const skippedText = res.skippedCount ? ` (${res.skippedCount} skipped)` : '';
      showToast(`Imported ${res.classes.length} courses${skippedText}`, 'UNDO', () => setClasses(backup));
    },
    [classes, showToast]
  );

  const detail = classes.find((x) => x.id === detailId) || null;
  const exportJson = useMemo(() => (backupMode === 'export' ? exportTimetableJson(classes, settings) : ''), [backupMode, classes, settings]);

  return (
    <ThemeContext.Provider value={theme}>
      <View style={[styles.viewport, { backgroundColor: c.bg, paddingTop: insets.top }]}>
        <StatusBar style={settings.mode === 'night' ? 'light' : 'dark'} />
        <View
          style={[
            styles.shell,
            isDesktop && {
              maxWidth: SHELL_MAX_WIDTH,
              borderLeftWidth: 1,
              borderRightWidth: 1,
              borderColor: c.border,
            },
          ]}
        >
          {!ready ? (
            <View style={styles.loading}>
              <ActivityIndicator color={c.accent} size="large" />
              <Text style={{ color: c.sub, fontFamily: MONO, marginTop: 12 }}>Loading timetable…</Text>
            </View>
          ) : (
            <>
              {isDesktop && (
                <TabBar
                  tab={tab}
                  onChange={setTab}
                  variant="top"
                  themeMode={settings.mode}
                  colorLine={settings.colorLine}
                  onThemeChange={(mode) => updateSettings({ mode })}
                  onColorLineChange={(colorLine) => updateSettings({ colorLine })}
                />
              )}

              {storageNotice && (
                <View style={[styles.notice, { backgroundColor: tint(c.danger, 0.14), borderBottomColor: c.danger }]}>
                  <Text style={{ color: c.text, fontSize: 12, fontWeight: '600', flex: 1 }}>
                    ⚠ {storageNotice.message}
                  </Text>
                  {storageNotice.canRetry ? (
                    <Pressable
                      onPress={() => saveCurrentState(classes, filter, settings)}
                      accessibilityRole="button"
                      style={[styles.noticeBtn, { backgroundColor: c.danger }]}
                    >
                      <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '800' }}>Retry</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={loadInitial} accessibilityRole="button" style={[styles.noticeBtn, { backgroundColor: c.surface2 }]}>
                      <Text style={{ color: c.text, fontSize: 11, fontWeight: '800' }}>Reload</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => setStorageNotice(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Dismiss warning">
                    <Text style={{ color: c.sub, fontWeight: '800', fontSize: 13 }}>✕</Text>
                  </Pressable>
                </View>
              )}

              <View style={{ flex: 1 }}>
                {tab === 'route' && (
                  <RouteScreen
                    classes={classes}
                    filter={filter}
                    onFilter={setFilter}
                    query={query}
                    onQuery={setQuery}
                    starredOnly={settings.starredOnly}
                    onToggleStarred={() => updateSettings({ starredOnly: !settings.starredOnly })}
                    typeFilter={settings.typeFilter}
                    onTypeFilter={(typeFilter) => updateSettings({ typeFilter })}
                    sortBy={settings.sortBy}
                    onSortBy={(sortBy) => updateSettings({ sortBy })}
                    showMobileThemeToggle={!isDesktop}
                    onThemeChange={(mode) => updateSettings({ mode })}
                    onColorLineChange={(colorLine) => updateSettings({ colorLine })}
                    isResetting={isResetting}
                    onResetCourse={requestResetCourse}
                    onResetDay={requestResetDay}
                    onResetAll={requestResetAll}
                    onLoadDemo={requestLoadDemo}
                    now={now}
                    onOpen={setDetailId}
                    onAdd={openAdd}
                    onToggleStar={toggleStar}
                  />
                )}
                {tab === 'network' && (
                  <NetworkScreen
                    classes={classes}
                    now={now}
                    showMobileThemeToggle={!isDesktop}
                    onThemeChange={(mode) => updateSettings({ mode })}
                    onColorLineChange={(colorLine) => updateSettings({ colorLine })}
                    onRideLine={rideLine}
                    onOpenClass={setDetailId}
                    onFilterType={filterByClassType}
                    onAdd={openAdd}
                    onLoadDemo={requestLoadDemo}
                  />
                )}
                {tab === 'control' && (
                  <ControlRoomScreen
                    settings={settings}
                    onSettings={updateSettings}
                    classCount={classes.length}
                    isSaving={isSaving}
                    isResetting={isResetting}
                    onResetDemo={requestLoadDemo}
                    onResetAll={requestResetAll}
                    onResetPreferences={resetPreferences}
                    onOpenExport={() => setBackupMode('export')}
                    onOpenImport={() => setBackupMode('import')}
                    onRideLine={rideLine}
                  />
                )}

                {tab !== 'control' && (
                  <Pressable
                    onPress={openAdd}
                    accessibilityRole="button"
                    accessibilityLabel="Add course"
                    style={({ pressed }) => [
                      styles.fab,
                      { backgroundColor: c.accent, transform: [{ scale: pressed ? 0.94 : 1 }] },
                    ]}
                  >
                    <Text style={[styles.fabPlus, { color: c.onAccent }]}>+</Text>
                  </Pressable>
                )}
              </View>
              {!isDesktop && <TabBar tab={tab} onChange={setTab} bottomInset={insets.bottom} />}
            </>
          )}

          <Toast
            toast={toast}
            onHide={hideToast}
            bottom={(isDesktop ? 16 : TAB_BAR_HEIGHT + insets.bottom + 16)}
          />
          <ConfirmDialog dialog={confirm} onClose={() => setConfirm(null)} />
        </View>
      </View>

      <StationSheet
        cls={detail}
        now={now}
        activeFilter={filter}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
        onDuplicate={openDuplicate}
        onDelete={requestResetCourse}
        onToggleStar={toggleStar}
        onGoToLine={(dayKey) => {
          setDetailId(null);
          rideLine(dayKey);
        }}
      />
      <ClassFormModal form={form} classes={classes} onCancel={() => setForm(null)} onSave={saveClass} />
      <BackupModal
        mode={backupMode}
        exportJson={exportJson}
        onClose={() => setBackupMode(null)}
        onImport={handleImportResult}
      />
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, alignItems: 'center' },
  shell: { flex: 1, width: '100%' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  noticeBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  fabPlus: { fontSize: 32, fontWeight: '600', marginTop: -2 },
});
