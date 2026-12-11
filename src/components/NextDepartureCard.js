import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LINE_BY_KEY, MONO, lineTextColor, useTheme } from '../theme';
import { countdownLabel, formatTime, toMinutes } from '../utils/time';
import Roundel from './Roundel';

// Ticket-shaped "departure board" showing the class in progress or the next one.
export default function NextDepartureCard({ departures, nowMin, onOpen }) {
  const { c, use24, mode } = useTheme();
  const { current, next, dayOffset, minutesAway } = departures;
  const cls = current || next;
  if (!cls) return null;
  const line = LINE_BY_KEY[cls.day];

  const label = current ? 'NOW BOARDING' : 'NEXT DEPARTURE';
  const when = current
    ? `ends in ${countdownLabel(toMinutes(current.end) - nowMin)}`
    : dayOffset === 0
      ? `in ${countdownLabel(minutesAway)}`
      : dayOffset === 1
        ? 'tomorrow'
        : `${line.day}`;

  return (
    <Pressable
      onPress={() => onOpen(cls.id)}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${cls.title}, ${when}`}
      style={({ pressed }) => [styles.ticket, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={[styles.stub, { backgroundColor: line.color }]}>
        <Roundel color="rgba(255,255,255,0.22)" label={line.badge} size={30} />
        <Text style={styles.stubTime}>{formatTime(cls.start, use24)}</Text>
        <Text style={styles.stubLine}>{line.name.toUpperCase()}</Text>
      </View>
      <View style={styles.perfCol}>
        <View style={[styles.notch, { top: -9, backgroundColor: c.bg }]} />
        {Array.from({ length: 7 }).map((_, i) => (
          <View key={i} style={[styles.perf, { backgroundColor: c.border }]} />
        ))}
        <View style={[styles.notch, { bottom: -9, backgroundColor: c.bg }]} />
      </View>
      <View style={[styles.body, { backgroundColor: c.surface2 }]}>
        <Text
          style={[
            styles.label,
            { color: current ? lineTextColor(line, mode) : c.accentInk },
          ]}
        >
          {current ? '● ' : ''}
          {label}
        </Text>
        <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
          {cls.title}
        </Text>
        <Text style={[styles.meta, { color: c.sub }]} numberOfLines={1}>
          {cls.code} · {cls.room}
        </Text>
        <Text style={[styles.when, { color: c.text }]}>{when}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ticket: { flexDirection: 'row', marginHorizontal: 16, marginTop: 6, marginBottom: 14, minHeight: 118 },
  stub: {
    width: 104,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
    padding: 12,
    justifyContent: 'space-between',
  },
  stubTime: { color: '#FFFFFF', fontFamily: MONO, fontSize: 20, fontWeight: '800', marginTop: 8 },
  stubLine: { color: 'rgba(255,255,255,0.85)', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  perfCol: { width: 0, alignItems: 'center', justifyContent: 'space-evenly', zIndex: 2 },
  notch: { position: 'absolute', width: 18, height: 18, borderRadius: 9 },
  perf: { width: 2, height: 6, borderRadius: 1 },
  body: { flex: 1, borderTopRightRadius: 18, borderBottomRightRadius: 18, padding: 14, paddingLeft: 18 },
  label: { fontSize: 11, fontWeight: '900', letterSpacing: 1.4 },
  title: { fontSize: 18, fontWeight: '800', marginTop: 6, letterSpacing: -0.3 },
  meta: { fontSize: 13, marginTop: 2 },
  when: { fontFamily: MONO, fontSize: 15, fontWeight: '800', marginTop: 10 },
});
