import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ColorLineSelector from '../components/ColorLineSelector';
import EmptyState from '../components/EmptyState';
import LineSelector from '../components/LineSelector';
import NextDepartureCard from '../components/NextDepartureCard';
import Roundel from '../components/Roundel';
import SearchBar from '../components/SearchBar';
import StationRow from '../components/StationRow';
import ThemeToggle from '../components/ThemeToggle';
import {
  CLASS_TYPES,
  DAY_KEYS,
  LINE_BY_KEY,
  MONO,
  SORT_OPTIONS,
  keyForDate,
  lineTextColor,
  tint,
  useTheme,
} from '../theme';
import {
  durationOf,
  findDepartures,
  formatDuration,
  formatTime,
  minutesOfDay,
  sortClasses,
  statusOf,
} from '../utils/time';

const PAGE_SIZE = 12;

export default function RouteScreen({
  classes,
  filter,
  onFilter,
  query,
  onQuery,
  starredOnly,
  onToggleStarred,
  typeFilter = 'ALL',
  onTypeFilter,
  sortBy = 'time',
  onSortBy,
  showMobileThemeToggle = true,
  onThemeChange,
  onColorLineChange = undefined,
  isResetting = false,
  onResetCourse,
  onResetDay,
  onResetAll,
  onLoadDemo,
  now,
  onOpen,
  onAdd,
  onToggleStar,
}) {
  const { c, use24, mode, colorLine } = useTheme();
  const [pageLimit, setPageLimit] = useState(PAGE_SIZE);
  const todayKey = keyForDate(now);
  const nowMin = minutesOfDay(now);

  useEffect(() => {
    setPageLimit(PAGE_SIZE);
  }, [filter, query, starredOnly, typeFilter, sortBy]);

  const counts = useMemo(() => {
    const out = {};
    classes.forEach((cl) => {
      out[cl.day] = (out[cl.day] || 0) + 1;
    });
    return out;
  }, [classes]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      sortClasses(
        classes.filter(
          (cl) =>
            (filter === 'ALL' || cl.day === filter) &&
            (!starredOnly || cl.starred) &&
            (typeFilter === 'ALL' || cl.type === typeFilter) &&
            (!q || [cl.code, cl.title, cl.room, cl.instructor, cl.type, cl.notes].join(' ').toLowerCase().includes(q))
        ),
        sortBy
      ),
    [classes, filter, starredOnly, typeFilter, q, sortBy]
  );

  const paged = useMemo(() => visible.slice(0, pageLimit), [visible, pageLimit]);
  const remainingCount = Math.max(0, visible.length - paged.length);

  const groups =
    filter === 'ALL'
      ? DAY_KEYS.map((k) => ({ key: k, items: paged.filter((v) => v.day === k) })).filter((g) => g.items.length)
      : [{ key: filter, items: paged }].filter((g) => g.items.length);

  const departures = useMemo(() => findDepartures(classes, todayKey, nowMin), [classes, todayKey, nowMin]);
  const line = filter === 'ALL' ? null : LINE_BY_KEY[filter];
  const totalMin = visible.reduce((s, v) => s + durationOf(v), 0);
  const filtersActive = !!q || starredOnly || typeFilter !== 'ALL';
  const dayOfMonth = now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const dayClassCount = line ? counts[line.key] || 0 : 0;
  const resetDayDisabled = dayClassCount === 0 || isResetting;
  const resetAllDisabled = classes.length === 0 || isResetting;

  const currentSort = SORT_OPTIONS.find((o) => o.key === sortBy) || SORT_OPTIONS[0];
  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((o) => o.key === sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    onSortBy?.(next.key);
  };

  const clearAllFilters = () => {
    onQuery('');
    if (starredOnly) onToggleStarred();
    if (typeFilter !== 'ALL') onTypeFilter?.('ALL');
  };

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 150 }}
      keyboardShouldPersistTaps="handled"
      stickyHeaderIndices={[1]}
    >
      {/* Departure-board header */}
      <View style={styles.header}>
        <View style={styles.boardRow}>
          <Text style={[styles.brand, { color: c.accentInk }]}>CAMPUS METRO</Text>
          <Text style={[styles.clock, { color: c.sub }]}>
            {LINE_BY_KEY[todayKey].short.toUpperCase()} {dayOfMonth} · {formatTime(
              `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
              use24
            )}
          </Text>
        </View>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: c.text }]}>
            {line ? line.day : 'All lines'}
            {line && filter === todayKey ? (
              <Text style={{ color: lineTextColor(line, mode) }}> · today</Text>
            ) : null}
          </Text>
        </View>
        {showMobileThemeToggle && (onThemeChange || onColorLineChange) && (
          <View style={styles.mobileThemeRow}>
            {onColorLineChange && (
              <ColorLineSelector value={colorLine} onChange={onColorLineChange} compact />
            )}
            {onThemeChange && <ThemeToggle value={mode} onChange={onThemeChange} compact />}
          </View>
        )}
        <View style={styles.subRow}>
          {line ? <Roundel color={line.color} label={line.badge} size={20} /> : null}
          <Text style={[styles.sub, { color: c.sub }]}>
            {line ? `${line.name} · ` : 'Whole week · '}
            {visible.length} station{visible.length === 1 ? '' : 's'} · {formatDuration(totalMin)} on board
          </Text>
        </View>
      </View>

      <View style={{ backgroundColor: c.bg }}>
        <LineSelector value={filter} onChange={onFilter} counts={counts} todayKey={todayKey} />
      </View>

      <NextDepartureCard departures={departures} nowMin={nowMin} onOpen={onOpen} />
      <SearchBar
        value={query}
        onChange={onQuery}
        starredOnly={starredOnly}
        onToggleStarred={onToggleStarred}
      />

      {/* Compact sort & class-type filter strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        accessibilityRole="toolbar"
      >
        {onSortBy && (
          <Pressable
            onPress={cycleSort}
            accessibilityRole="button"
            accessibilityLabel={`Sort classes by ${currentSort.label}. Tap to switch sort order.`}
            style={({ pressed }) => [
              styles.filterPill,
              {
                backgroundColor: sortBy !== 'time' ? c.accent : c.surface,
                borderColor: sortBy !== 'time' ? c.accent : c.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={{ color: sortBy !== 'time' ? c.onAccent : c.text, fontSize: 12, fontWeight: '800' }}>
              ↕ {currentSort.label}
            </Text>
          </Pressable>
        )}

        {onTypeFilter &&
          [{ key: 'ALL', label: 'All types' }, ...CLASS_TYPES.map((t) => ({ key: t.key, label: `${t.glyph} ${t.key}` }))].map(
            (item) => {
              const active = typeFilter === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => onTypeFilter(item.key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Filter by ${item.key === 'ALL' ? 'all class types' : item.key}`}
                  style={({ pressed }) => [
                    styles.filterPill,
                    {
                      backgroundColor: active ? c.surface2 : c.surface,
                      borderColor: active ? c.accent : c.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? c.accentInk : c.sub,
                      fontSize: 12,
                      fontWeight: active ? '800' : '600',
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            }
          )}
      </ScrollView>

      {/* Courses list bar with Load demo courses, Reset <Weekday>, and Reset all */}
      <View style={styles.listHeader}>
        <Text style={[styles.listCount, { color: c.faint }]}>
          COURSES · {visible.length}
          {classes.length !== visible.length ? ` OF ${classes.length}` : ''}
        </Text>
        <View style={styles.listActions}>
          {onLoadDemo && (
            <Pressable
              onPress={onLoadDemo}
              disabled={isResetting}
              accessibilityRole="button"
              accessibilityState={{ disabled: isResetting }}
              accessibilityLabel="Load demo courses"
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: c.surface,
                  borderColor: c.border,
                  opacity: isResetting ? 0.45 : pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={{ color: c.accentInk, fontSize: 12, fontWeight: '800' }}>
                Load demo courses
              </Text>
            </Pressable>
          )}
          {line && onResetDay && (
            <Pressable
              onPress={() => onResetDay(line.key)}
              disabled={resetDayDisabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: resetDayDisabled }}
              accessibilityLabel={`Reset ${line.day}`}
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: resetDayDisabled ? c.surface : tint(c.danger, 0.1),
                  borderColor: resetDayDisabled ? c.border : c.danger,
                  opacity: resetDayDisabled ? 0.45 : pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={{ color: resetDayDisabled ? c.faint : c.danger, fontSize: 12, fontWeight: '800' }}>
                Reset {line.day}
              </Text>
            </Pressable>
          )}
          {onResetAll && (
            <Pressable
              onPress={onResetAll}
              disabled={resetAllDisabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: resetAllDisabled }}
              accessibilityLabel="Reset all"
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: resetAllDisabled ? c.surface : tint(c.danger, 0.14),
                  borderColor: resetAllDisabled ? c.border : c.danger,
                  opacity: resetAllDisabled ? 0.45 : pressed ? 0.75 : 1,
                },
              ]}
            >
              {isResetting && <ActivityIndicator size="small" color={c.danger} style={{ marginRight: 6 }} />}
              <Text style={{ color: resetAllDisabled ? c.faint : c.danger, fontSize: 12, fontWeight: '800' }}>
                {isResetting ? 'Resetting…' : 'Reset all'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {groups.length === 0 ? (
        filtersActive && classes.length > 0 ? (
          <EmptyState
            color={line ? line.color : c.faint}
            title="No stations match"
            message={
              q
                ? `Nothing found for “${query.trim()}”${starredOnly ? ' in saved classes' : ''}${typeFilter !== 'ALL' ? ` (${typeFilter})` : ''}.`
                : typeFilter !== 'ALL'
                  ? `No ${typeFilter.toLowerCase()} classes match your current filters.`
                  : 'You have no saved classes here yet. Tap ☆ on a class to save it.'
            }
            actionLabel="Clear filters"
            onAction={clearAllFilters}
          />
        ) : classes.length === 0 ? (
          <EmptyState
            color={line ? line.color : c.faint}
            title="No courses scheduled"
            message="All courses have been cleared. Add a course to build your schedule, or restore the demo courses."
            actionLabel="Add course"
            onAction={onAdd}
            secondaryLabel={onLoadDemo ? 'Load demo courses' : ''}
            onSecondaryAction={onLoadDemo}
          />
        ) : (
          <EmptyState
            color={line ? line.color : c.faint}
            title={`No courses on ${line ? line.day : 'this line'}`}
            message={`${line ? line.day : 'This day'} is empty. Add a course here or restore the demo courses.`}
            actionLabel="Add course"
            onAction={onAdd}
            secondaryLabel={onLoadDemo ? 'Load demo courses' : ''}
            onSecondaryAction={onLoadDemo}
          />
        )
      ) : (
        <>
          {groups.map((g) => {
            const gl = LINE_BY_KEY[g.key];
            return (
              <View key={g.key} style={{ marginBottom: 6 }}>
                {filter === 'ALL' && (
                  <View style={styles.groupHead}>
                    <Roundel color={gl.color} label={gl.badge} size={24} />
                    <Text style={[styles.groupTitle, { color: c.text }]}>{gl.day}</Text>
                    <Text style={[styles.groupSub, { color: c.faint }]}>{gl.name}</Text>
                    {g.key === todayKey && (
                      <Text style={[styles.todayTag, { backgroundColor: gl.color }]}>TODAY</Text>
                    )}
                    <View style={{ flex: 1 }} />
                    {onResetDay && (
                      <Pressable
                        onPress={() => onResetDay(gl.key)}
                        disabled={isResetting}
                        accessibilityRole="button"
                        accessibilityState={{ disabled: isResetting }}
                        accessibilityLabel={`Reset ${gl.day}`}
                        style={({ pressed }) => [
                          styles.groupResetBtn,
                          {
                            borderColor: c.border,
                            backgroundColor: c.surface,
                            opacity: isResetting ? 0.45 : pressed ? 0.75 : 1,
                          },
                        ]}
                      >
                        <Text style={{ color: c.danger, fontSize: 11, fontWeight: '800' }}>Reset {gl.day}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
                {g.items.map((cl, i) => (
                  <StationRow
                    key={cl.id}
                    cls={cl}
                    line={gl}
                    status={statusOf(cl, todayKey, nowMin)}
                    isFirst={i === 0}
                    isLast={i === g.items.length - 1}
                    nowMin={nowMin}
                    isResetting={isResetting}
                    onPress={() => onOpen(cl.id)}
                    onToggleStar={() => onToggleStar(cl.id)}
                    onReset={onResetCourse ? () => onResetCourse(cl) : undefined}
                  />
                ))}
              </View>
            );
          })}

          {remainingCount > 0 && (
            <View style={styles.paginationRow}>
              <Pressable
                onPress={() => setPageLimit((p) => p + PAGE_SIZE)}
                accessibilityRole="button"
                accessibilityLabel={`Show more stations, ${remainingCount} remaining`}
                style={({ pressed }) => [
                  styles.pageBtn,
                  { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 13 }}>
                  Show {Math.min(PAGE_SIZE, remainingCount)} more ({remainingCount} left)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPageLimit(visible.length)}
                accessibilityRole="button"
                accessibilityLabel="Show all matching stations"
                style={({ pressed }) => [
                  styles.pageAllBtn,
                  { backgroundColor: c.surface2, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <Text style={{ color: c.sub, fontWeight: '700', fontSize: 13 }}>Show all</Text>
              </Pressable>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 14 },
  boardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontFamily: MONO, fontWeight: '900', fontSize: 12, letterSpacing: 3 },
  clock: { fontFamily: MONO, fontSize: 12, fontWeight: '700' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10 },
  mobileThemeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  title: { fontSize: 34, fontWeight: '900', letterSpacing: -1, flexShrink: 1 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  sub: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  filterRow: { paddingHorizontal: 16, gap: 6, marginBottom: 12 },
  filterPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  listCount: { fontFamily: MONO, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  listActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginTop: 8, marginBottom: 10 },
  groupTitle: { fontSize: 17, fontWeight: '900' },
  groupSub: { fontSize: 12, fontWeight: '600' },
  todayTag: { color: '#FFF', fontSize: 10, fontWeight: '900', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', letterSpacing: 1 },
  groupResetBtn: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  paginationRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginTop: 8 },
  pageBtn: { flex: 1, borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  pageAllBtn: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' },
});
