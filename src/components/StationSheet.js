import { useEffect } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LINE_BY_KEY, MONO, TYPE_GLYPH, keyForDate, lineTextColor, tint, useTheme } from '../theme';
import { countdownLabel, durationOf, formatDuration, formatTime, minutesOfDay, statusOf, toMinutes } from '../utils/time';
import Roundel from './Roundel';

// Bottom sheet with a class's full "ticket" and actions.
export default function StationSheet({
  cls,
  now,
  activeFilter,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onToggleStar,
  onGoToLine,
}) {
  const { c, use24, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const visible = !!cls;
  const line = cls ? LINE_BY_KEY[cls.day] : null;

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, onClose]);

  let statusBadge = null;
  if (cls && now && line) {
    const todayKey = keyForDate(now);
    const nowMin = minutesOfDay(now);
    const st = statusOf(cls, todayKey, nowMin);
    if (st === 'now') {
      statusBadge = {
        text: `NOW BOARDING · ends in ${countdownLabel(toMinutes(cls.end) - nowMin)}`,
        color: lineTextColor(line, mode),
      };
    } else if (st === 'upcoming') {
      statusBadge = {
        text: `Departs in ${countdownLabel(toMinutes(cls.start) - nowMin)}`,
        color: c.accentInk,
      };
    } else if (st === 'done') {
      statusBadge = { text: 'Departed today', color: c.faint };
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: c.overlay }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close details" />
        {cls && (
          <View
            style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + 16 }]}
            accessibilityViewIsModal
          >
            <View style={[styles.grab, { backgroundColor: c.border }]} />
            <ScrollView>
              <View style={[styles.band, { backgroundColor: line.color }]}>
                <Roundel color="rgba(255,255,255,0.22)" label={line.badge} size={34} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.bandTitle}>{line.name}</Text>
                  <Text style={styles.bandSub}>{line.day}</Text>
                </View>
                <Text style={styles.bandTime}>
                  {formatTime(cls.start, use24)}
                  {'\n'}
                  <Text style={{ opacity: 0.85, fontSize: 13 }}>→ {formatTime(cls.end, use24)}</Text>
                </Text>
              </View>

              <View style={styles.codeRow}>
                <Text style={[styles.code, { color: lineTextColor(line, mode) }]}>{cls.code}</Text>
                {statusBadge && (
                  <View style={[styles.statusPill, { backgroundColor: tint(statusBadge.color, 0.16) }]}>
                    <Text style={[styles.statusText, { color: statusBadge.color }]}>{statusBadge.text}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.title, { color: c.text }]}>{cls.title}</Text>

              <View style={styles.grid}>
                <Info label="ROOM" value={cls.room} />
                <Info label="DURATION" value={formatDuration(durationOf(cls))} />
                <Info label="TYPE" value={`${TYPE_GLYPH[cls.type] || ''} ${cls.type}`} />
                <Info label="INSTRUCTOR" value={cls.instructor || '—'} />
              </View>
              {cls.notes ? (
                <View style={[styles.notes, { backgroundColor: c.surface2 }]}>
                  <Text style={[styles.infoLabel, { color: c.faint }]}>NOTES</Text>
                  <Text style={{ color: c.text, marginTop: 4, lineHeight: 20 }}>{cls.notes}</Text>
                </View>
              ) : null}

              {onGoToLine && activeFilter !== cls.day && (
                <Pressable
                  onPress={() => onGoToLine(cls.day)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.lineJump,
                    { backgroundColor: c.surface2, borderColor: c.border, opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <Text style={{ color: lineTextColor(line, mode), fontWeight: '800', fontSize: 13 }}>
                    Open {line.name} ({line.day}) ›
                  </Text>
                </Pressable>
              )}

              <View style={styles.actions}>
                <Action
                  label={cls.starred ? '★ Saved' : '☆ Save'}
                  onPress={() => onToggleStar(cls.id)}
                  active={cls.starred}
                />
                <Action label="✎ Edit" onPress={() => onEdit(cls)} />
                {onDuplicate && <Action label="⧉ Copy" onPress={() => onDuplicate(cls)} />}
                <Action label="Reset" onPress={() => onDelete(cls)} danger />
              </View>
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
}

function Info({ label, value }) {
  const { c } = useTheme();
  return (
    <View style={[styles.info, { backgroundColor: c.surface2 }]}>
      <Text style={[styles.infoLabel, { color: c.faint }]}>{label}</Text>
      <Text style={[styles.infoValue, { color: c.text }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function Action({ label, onPress, danger = false, active = false }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.action,
        {
          backgroundColor: active ? c.accent : danger ? 'transparent' : c.surface2,
          borderColor: danger ? c.danger : 'transparent',
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={{ fontWeight: '800', fontSize: 13, color: active ? c.onAccent : danger ? c.danger : c.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: {
    width: '100%',
    maxWidth: 680,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '88%',
  },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, marginBottom: 14 },
  band: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 14 },
  bandTitle: { color: '#FFF', fontWeight: '900', fontSize: 16 },
  bandSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 2 },
  bandTime: { color: '#FFF', fontFamily: MONO, fontSize: 18, fontWeight: '800', textAlign: 'right' },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, gap: 8, flexWrap: 'wrap' },
  code: { fontFamily: MONO, fontWeight: '800', fontSize: 13 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 11, fontWeight: '800' },
  title: { fontSize: 24, fontWeight: '900', marginTop: 4, letterSpacing: -0.4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  info: { flexGrow: 1, flexBasis: '45%', borderRadius: 14, padding: 12 },
  infoLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  infoValue: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  notes: { borderRadius: 14, padding: 12, marginTop: 8 },
  lineJump: { marginTop: 12, borderRadius: 12, borderWidth: 1, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 18 },
  action: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center', borderWidth: 1.5 },
});
