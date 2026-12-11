import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ColorLineSelector from '../components/ColorLineSelector';
import Roundel from '../components/Roundel';
import ThemeToggle from '../components/ThemeToggle';
import { CLASS_TYPES, LINES, MONO, keyForDate, lineTextColor, tint, useTheme } from '../theme';
import { durationOf, formatDuration, minutesOfDay, toMinutes } from '../utils/time';

// Whole-week "network map": every weekday is drawn as a metro line with class blocks on a time axis.
export default function NetworkScreen({
  classes,
  now,
  showMobileThemeToggle = true,
  onThemeChange = undefined,
  onColorLineChange = undefined,
  onRideLine,
  onOpenClass,
  onFilterType,
  onAdd,
  onLoadDemo,
}) {
  const { c, mode, colorLine } = useTheme();
  const todayKey = keyForDate(now);
  const nowMin = minutesOfDay(now);

  const { minH, maxH, perDay, total, busiest, freeLines, typeCounts } = useMemo(() => {
    const starts = classes.map((x) => toMinutes(x.start));
    const ends = classes.map((x) => toMinutes(x.end));
    const lo = Math.min(8, ...starts.map((m) => Math.floor(m / 60)));
    const hi = Math.max(18, ...ends.map((m) => Math.ceil(m / 60)));
    const pd = LINES.map((l) => {
      const items = classes.filter((x) => x.day === l.key);
      return { line: l, items, minutes: items.reduce((s, x) => s + durationOf(x), 0) };
    });
    const tot = pd.reduce((s, d) => s + d.minutes, 0);
    const bus = [...pd].sort((a, b) => b.minutes - a.minutes)[0];
    const tc = CLASS_TYPES.map((t) => ({ ...t, count: classes.filter((x) => x.type === t.key).length }));
    return {
      minH: lo,
      maxH: hi,
      perDay: pd,
      total: tot,
      busiest: bus && bus.minutes ? bus : null,
      freeLines: pd.filter((d) => !d.items.length),
      typeCounts: tc,
    };
  }, [classes]);

  const span = (maxH - minH) * 60;
  const pct = (mins) => `${((mins - minH * 60) / span) * 100}%`;
  const ticks = [];
  for (let h = minH; h <= maxH; h += 2) ticks.push(h);
  const maxDay = Math.max(60, ...perDay.map((d) => d.minutes));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <View style={styles.headerRow}>
        <Text style={[styles.brand, { color: c.accentInk }]}>NETWORK MAP</Text>
        {showMobileThemeToggle && (onThemeChange || onColorLineChange) && (
          <View style={styles.mobileControls}>
            {onColorLineChange && (
              <ColorLineSelector value={colorLine} onChange={onColorLineChange} compact />
            )}
            {onThemeChange && <ThemeToggle value={mode} onChange={onThemeChange} compact />}
          </View>
        )}
      </View>
      <Text style={[styles.title, { color: c.text }]}>Your week</Text>
      <Text style={[styles.sub, { color: c.sub }]}>Each line is a weekday. Tap a line or block to inspect.</Text>

      {classes.length === 0 && (onAdd || onLoadDemo) && (
        <View style={[styles.emptyBanner, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.emptyTitle, { color: c.text }]}>No stations scheduled yet</Text>
          <Text style={[styles.emptySub, { color: c.sub }]}>
            Add your first class or load the sample timetable to populate the network map.
          </Text>
          <View style={styles.emptyActions}>
            {onAdd && (
              <Pressable
                onPress={onAdd}
                accessibilityRole="button"
                style={({ pressed }) => [styles.emptyBtn, { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={{ color: c.onAccent, fontWeight: '900', fontSize: 13 }}>Add course</Text>
              </Pressable>
            )}
            {onLoadDemo && (
              <Pressable
                onPress={onLoadDemo}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.emptyBtn,
                  { backgroundColor: c.surface2, borderColor: c.border, borderWidth: 1, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Text style={{ color: c.text, fontWeight: '800', fontSize: 13 }}>Load demo courses</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Map */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.axisRow}>
          <View style={{ width: 44 }} />
          <View style={styles.axis}>
            {ticks.map((h) => (
              <Text key={h} style={[styles.tick, { color: c.faint, left: pct(h * 60) }]}>
                {String(h).padStart(2, '0')}
              </Text>
            ))}
          </View>
        </View>
        {perDay.map(({ line, items }) => {
          const isToday = line.key === todayKey;
          return (
            <Pressable
              key={line.key}
              onPress={() => onRideLine(line.key)}
              accessibilityRole="button"
              accessibilityLabel={`${line.day}: ${items.length} classes. Open line`}
              style={({ pressed }) => [
                styles.mapRow,
                { backgroundColor: isToday ? tint(line.color, 0.1) : 'transparent', opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <View style={{ width: 44, alignItems: 'center' }}>
                <Roundel color={line.color} label={line.badge} size={26} ring={isToday ? c.text : undefined} />
              </View>
              <View style={styles.track}>
                <View style={[styles.rail, { backgroundColor: items.length ? tint(line.color, 0.3) : c.border }]} />
                {items.map((x) => (
                  <Pressable
                    key={x.id}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      if (onOpenClass) onOpenClass(x.id);
                      else onRideLine(line.key);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${x.code} ${x.title}, ${x.start} to ${x.end}`}
                    style={({ pressed }) => [
                      styles.block,
                      {
                        backgroundColor: line.color,
                        left: pct(toMinutes(x.start)),
                        width: `${(durationOf(x) / span) * 100}%`,
                        borderColor: c.surface,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  />
                ))}
                {isToday && nowMin >= minH * 60 && nowMin <= maxH * 60 && (
                  <View style={[styles.nowMark, { left: pct(nowMin), backgroundColor: c.text }]} />
                )}
              </View>
            </Pressable>
          );
        })}
        <Text style={[styles.legend, { color: c.faint }]}>Blocks = classes · ring = today · bar = now</Text>
      </View>

      {/* Stats */}
      <View style={styles.statsGrid}>
        <Stat
          label="STATIONS"
          value={String(classes.length)}
          caption="classes per week"
          onPress={() => onRideLine('ALL')}
        />
        <Stat label="ON BOARD" value={formatDuration(total)} caption="weekly class time" />
        <Stat
          label="BUSIEST LINE"
          value={busiest ? busiest.line.short : '—'}
          caption={busiest ? `${busiest.line.name} · ${formatDuration(busiest.minutes)}` : 'no classes yet'}
          color={busiest ? lineTextColor(busiest.line, mode) : undefined}
          onPress={busiest ? () => onRideLine(busiest.line.key) : undefined}
        />
        <Stat
          label="FREE LINES"
          value={String(freeLines.length)}
          caption={freeLines.length ? freeLines.map((d) => d.line.short).join(', ') : 'busy every day'}
          onPress={freeLines.length ? () => onRideLine(freeLines[0].line.key) : undefined}
        />
      </View>

      {/* Hours per line */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Time on each line</Text>
        {perDay.map(({ line, minutes }) => (
          <Pressable
            key={line.key}
            onPress={() => onRideLine(line.key)}
            accessibilityRole="button"
            accessibilityLabel={`${line.day}: ${minutes ? formatDuration(minutes) : 'no classes'}. Open line`}
            style={({ pressed }) => [styles.barRow, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.barLabel, { color: c.sub }]}>{line.short}</Text>
            <View style={[styles.barBg, { backgroundColor: c.surface2 }]}>
              <View style={[styles.barFill, { backgroundColor: line.color, width: `${(minutes / maxDay) * 100}%` }]} />
            </View>
            <Text style={[styles.barValue, { color: c.text }]}>{minutes ? formatDuration(minutes) : '—'}</Text>
          </Pressable>
        ))}
      </View>

      {/* Class mix */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.cardTitle, { color: c.text }]}>Class mix</Text>
        <View style={styles.mixRow}>
          {typeCounts.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => onFilterType?.(t.key)}
              accessibilityRole="button"
              accessibilityLabel={`${t.count} ${t.key} classes. Filter route by ${t.key}`}
              style={({ pressed }) => [styles.mix, { backgroundColor: c.surface2, opacity: pressed ? 0.75 : 1 }]}
            >
              <Text style={[styles.mixValue, { color: c.text }]}>{t.count}</Text>
              <Text style={[styles.mixLabel, { color: c.sub }]}>
                {t.glyph} {t.key}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function Stat({ label, value, caption, color = undefined, onPress = undefined }) {
  const { c } = useTheme();
  const content = (
    <>
      <Text style={[styles.statLabel, { color: c.faint }]}>{label}</Text>
      <Text style={[styles.statValue, { color: color || c.text }]}>{value}</Text>
      <Text style={[styles.statCaption, { color: c.sub }]} numberOfLines={2}>
        {caption}
      </Text>
    </>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}, ${caption}`}
        style={({ pressed }) => [
          styles.stat,
          { backgroundColor: c.surface, borderColor: color || c.border, opacity: pressed ? 0.75 : 1 },
        ]}
      >
        {content}
      </Pressable>
    );
  }
  return <View style={[styles.stat, { backgroundColor: c.surface, borderColor: color || c.border }]}>{content}</View>;
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  mobileControls: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  brand: { fontFamily: MONO, fontWeight: '900', fontSize: 12, letterSpacing: 3, marginTop: 2 },
  title: { fontSize: 34, fontWeight: '900', letterSpacing: -1, marginTop: 10 },
  sub: { fontSize: 13, fontWeight: '600', marginTop: 4, marginBottom: 14 },
  emptyBanner: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '800' },
  emptySub: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  emptyActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  emptyBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  card: { borderRadius: 20, borderWidth: 1, padding: 14, marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '900', marginBottom: 10 },
  axisRow: { flexDirection: 'row', marginBottom: 6 },
  axis: { flex: 1, height: 14, marginRight: 8 },
  tick: { position: 'absolute', fontFamily: MONO, fontSize: 10, transform: [{ translateX: -7 }] },
  mapRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderRadius: 14 },
  track: { flex: 1, height: 26, justifyContent: 'center', marginRight: 8 },
  rail: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2 },
  block: { position: 'absolute', height: 16, borderRadius: 8, borderWidth: 2, minWidth: 10 },
  nowMark: { position: 'absolute', width: 2, height: 26, borderRadius: 1 },
  legend: { fontSize: 11, marginTop: 8, textAlign: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  stat: { flexGrow: 1, flexBasis: '45%', borderRadius: 18, borderWidth: 1.5, padding: 14 },
  statLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  statValue: { fontSize: 26, fontWeight: '900', marginTop: 6, letterSpacing: -0.5 },
  statCaption: { fontSize: 12, marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 5 },
  barLabel: { width: 32, fontSize: 12, fontWeight: '800' },
  barBg: { flex: 1, height: 12, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: 12, borderRadius: 6 },
  barValue: { width: 56, textAlign: 'right', fontFamily: MONO, fontSize: 12 },
  mixRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mix: { flexGrow: 1, flexBasis: '22%', borderRadius: 14, padding: 10, alignItems: 'center' },
  mixValue: { fontSize: 22, fontWeight: '900' },
  mixLabel: { fontSize: 11, fontWeight: '700', marginTop: 2 },
});
