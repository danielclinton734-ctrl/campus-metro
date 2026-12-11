import { Pressable, StyleSheet, Text, View } from 'react-native';
import { THEME_OPTIONS, useTheme } from '../theme';

/**
 * Reusable Light / Dark theme selector with exactly two choices.
 */
export default function ThemeToggle({ value, onChange, compact = false }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Theme"
      style={[
        styles.wrap,
        compact && styles.wrapCompact,
        { backgroundColor: c.surface2, borderColor: c.border },
      ]}
    >
      {THEME_OPTIONS.map((opt) => {
        const active = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${opt.label} theme`}
            style={({ pressed }) => [
              styles.option,
              compact && styles.optionCompact,
              {
                backgroundColor: active ? c.accent : 'transparent',
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                { color: active ? c.onAccent : c.sub },
              ]}
            >
              {opt.glyph} {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  wrapCompact: {
    borderRadius: 10,
    padding: 2,
  },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCompact: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
  },
  labelCompact: {
    fontSize: 11,
  },
});
