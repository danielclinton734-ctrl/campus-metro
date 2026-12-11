import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LINES, tint, useTheme } from '../theme';
import Roundel from './Roundel';

export default function LineSelector({ value, onChange, counts, todayKey }) {
  const { c } = useTheme();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const items = [{ key: 'ALL', short: 'All', badge: '∗', color: c.accent, name: 'All lines' }, ...LINES];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
    >
      {items.map((l) => {
        const active = value === l.key;
        const isAll = l.key === 'ALL';
        const count = isAll ? total : counts[l.key] || 0;
        return (
          <Pressable
            key={l.key}
            onPress={() => onChange(l.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${isAll ? 'All days' : l.day}, ${count} classes`}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active ? tint(l.color, 0.18) : c.surface,
                borderColor: active ? l.color : c.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Roundel
              color={l.color}
              label={l.badge}
              size={26}
              textColor={isAll ? c.onAccent : '#FFFFFF'}
            />
            <View style={{ marginLeft: 8 }}>
              <Text style={[styles.day, { color: c.text }]}>{l.short}</Text>
              <Text style={[styles.count, { color: count ? c.sub : c.faint }]}>
                {count ? `${count} stop${count > 1 ? 's' : ''}` : 'no service'}
              </Text>
            </View>
            {l.key === todayKey && <View style={[styles.todayDot, { backgroundColor: c.accent, borderColor: c.bg }]} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 14,
    borderRadius: 40,
    borderWidth: 1.5,
  },
  day: { fontSize: 14, fontWeight: '800' },
  count: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  todayDot: { position: 'absolute', top: -2, right: 6, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
});
