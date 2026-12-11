import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLOR_LINE_OPTIONS, tint, useTheme } from '../theme';

/**
 * Five selectable color line options: Ruby Line, Saffron Line, Jade Line, Cobalt Line, Violet Line.
 * Renders compact roundels in navigation headers or full labeled chips in Settings.
 */
export default function ColorLineSelector({ value, onChange, compact = false }) {
  const { c, mode } = useTheme();
  const isDark = mode === 'night';

  if (compact) {
    return (
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Color line"
        style={[styles.compactWrap, { backgroundColor: c.surface2, borderColor: c.border }]}
      >
        {COLOR_LINE_OPTIONS.map((opt) => {
          const active = value === opt.key;
          const swatch = isDark ? opt.darkAccent : opt.lightAccent;
          return (
            <Pressable
              key={opt.key}
              onPress={() => onChange(opt.key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              accessibilityLabel={opt.label}
              style={({ pressed }) => [
                styles.dotBtn,
                {
                  backgroundColor: swatch,
                  borderColor: active ? c.text : 'transparent',
                  transform: [{ scale: active ? 1.08 : 1 }],
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              {active && (
                <Text
                  style={[
                    styles.dotCheck,
                    { color: isDark ? opt.onDarkAccent : opt.onLightAccent },
                  ]}
                >
                  ✓
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Color line"
      style={styles.grid}
    >
      {COLOR_LINE_OPTIONS.map((opt) => {
        const active = value === opt.key;
        const fill = isDark ? opt.darkAccent : opt.lightAccent;
        const ink = isDark ? opt.darkInk : opt.lightInk;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={opt.label}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: active ? tint(fill, isDark ? 0.22 : 0.14) : c.surface2,
                borderColor: active ? fill : c.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View style={[styles.swatch, { backgroundColor: fill }]} />
            <Text style={[styles.chipLabel, { color: active ? ink : c.text }]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 4,
    gap: 5,
  },
  dotBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCheck: {
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '800',
  },
});
