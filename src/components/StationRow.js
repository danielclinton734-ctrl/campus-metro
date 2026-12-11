import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MONO, TYPE_GLYPH, lineTextColor, tint, useTheme } from '../theme';
import { countdownLabel, durationOf, formatDuration, formatTime, toMinutes } from '../utils/time';
import Pulse from './Pulse';

const NODE_TOP = 18;

export default function StationRow({
  cls,
  line,
  status,
  isFirst,
  isLast,
  nowMin,
  isResetting = false,
  onPress,
  onToggleStar,
  onReset = undefined,
}) {
  const { c, use24, mode } = useTheme();
  const done = status === 'done';
  const now = status === 'now';
  const lineInk = lineTextColor(line, mode);

  let statusText = null;
  let statusColor = c.sub;
  if (now) {
    statusText = `NOW BOARDING · ends in ${countdownLabel(toMinutes(cls.end) - nowMin)}`;
    statusColor = lineInk;
  } else if (status === 'upcoming') {
    statusText = `Departs in ${countdownLabel(toMinutes(cls.start) - nowMin)}`;
  } else if (done) {
    statusText = 'Departed';
    statusColor = c.faint;
  }

  return (
    <View style={styles.row}>
      <View style={styles.timeCol}>
        <Text style={[styles.time, { color: done ? c.faint : c.text }]}>{formatTime(cls.start, use24)}</Text>
        <Text style={[styles.timeEnd, { color: c.faint }]}>{formatTime(cls.end, use24)}</Text>
      </View>

      <View style={styles.trackCol}>
        {!(isFirst && isLast) && (
          <View
            style={[
              styles.track,
              {
                backgroundColor: line.color,
                top: isFirst ? NODE_TOP + 10 : 0,
                bottom: isLast ? undefined : 0,
                height: isLast ? NODE_TOP + 10 : undefined,
                opacity: done ? 0.35 : 1,
              },
            ]}
          />
        )}
        <View style={[styles.nodeWrap, { top: NODE_TOP }]}>
          {now && <Pulse color={line.color} size={22} />}
          <View
            style={[
              styles.node,
              {
                borderColor: done ? tint(line.color, 0.5) : line.color,
                backgroundColor: now ? line.color : c.bg,
                width: isFirst || isLast ? 24 : 20,
                height: isFirst || isLast ? 24 : 20,
                borderRadius: 12,
                borderWidth: isFirst || isLast ? 6 : 5,
              },
            ]}
          />
        </View>
      </View>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${cls.code} ${cls.title}, ${cls.start} to ${cls.end}, room ${cls.room}`}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: c.surface,
            borderColor: now ? line.color : c.border,
            opacity: done ? 0.72 : pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={[styles.codePill, { backgroundColor: tint(line.color, 0.14) }]}>
            <Text style={[styles.code, { color: lineInk }]}>{cls.code}</Text>
          </View>
          <Text style={[styles.type, { color: c.sub }]} numberOfLines={1}>
            {TYPE_GLYPH[cls.type] || '◆'} {cls.type}
          </Text>
          <View style={{ flex: 1 }} />
          {onReset && (
            <Pressable
              disabled={isResetting}
              onPress={(e) => {
                e?.stopPropagation?.();
                onReset();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ disabled: isResetting }}
              accessibilityLabel={`Reset ${cls.code} ${cls.title}`}
              style={({ pressed }) => [
                styles.resetPill,
                {
                  borderColor: c.border,
                  backgroundColor: c.surface2,
                  opacity: isResetting ? 0.45 : pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.resetText, { color: c.danger }]}>Reset</Text>
            </Pressable>
          )}
          <Pressable
            onPress={(e) => {
              e?.stopPropagation?.();
              onToggleStar();
            }}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityState={{ selected: cls.starred }}
            accessibilityLabel={cls.starred ? `Remove ${cls.code} from saved` : `Save ${cls.code}`}
          >
            <Text style={{ fontSize: 20, color: cls.starred ? c.accentInk : c.faint }}>{cls.starred ? '★' : '☆'}</Text>
          </Pressable>
        </View>
        <Text style={[styles.title, { color: c.text }]} numberOfLines={2}>
          {cls.title}
        </Text>
        <Text style={[styles.meta, { color: c.sub }]} numberOfLines={1}>
          ⌂ {cls.room}
          {cls.instructor ? `   ·   ${cls.instructor}` : ''}
        </Text>
        <View style={[styles.footer, { borderTopColor: c.border }]}>
          <Text style={[styles.duration, { color: c.faint }]}>{formatDuration(durationOf(cls))}</Text>
          {statusText && <Text style={[styles.status, { color: statusColor }]}>{statusText}</Text>}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingRight: 16 },
  timeCol: { width: 62, alignItems: 'flex-end', paddingTop: 16, paddingRight: 6 },
  time: { fontFamily: MONO, fontSize: 13, fontWeight: '700' },
  timeEnd: { fontFamily: MONO, fontSize: 11, marginTop: 2 },
  trackCol: { width: 32, alignItems: 'center' },
  track: { position: 'absolute', width: 6, borderRadius: 3 },
  nodeWrap: { position: 'absolute', width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  node: {},
  card: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 12, marginLeft: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  codePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  code: { fontFamily: MONO, fontSize: 12, fontWeight: '800' },
  type: { fontSize: 12, fontWeight: '600', flexShrink: 1 },
  resetPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  resetText: { fontSize: 11, fontWeight: '800' },
  title: { fontSize: 17, fontWeight: '800', marginTop: 8, letterSpacing: -0.2 },
  meta: { fontSize: 13, marginTop: 4 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  duration: { fontFamily: MONO, fontSize: 12 },
  status: { fontSize: 12, fontWeight: '800', flexShrink: 1, textAlign: 'right' },
});
