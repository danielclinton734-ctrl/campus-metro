import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MONO, useTheme } from '../theme';
import ColorLineSelector from './ColorLineSelector';
import ThemeToggle from './ThemeToggle';

const TABS = [
  { key: 'route', label: 'Route', glyph: '◉', hint: 'View daily route and courses' },
  { key: 'network', label: 'Network', glyph: '▦', hint: 'View weekly network map and stats' },
  { key: 'control', label: 'Control', glyph: '≡', hint: 'Manage settings and course data' },
];

export const TAB_BAR_HEIGHT = 64;

export default function TabBar({
  tab,
  onChange,
  bottomInset = 0,
  variant = 'bottom',
  themeMode = 'day',
  colorLine = 'saffron',
  onThemeChange = undefined,
  onColorLineChange = undefined,
}) {
  const { c } = useTheme();

  if (variant === 'top') {
    return (
      <View
        style={[
          styles.topBar,
          { backgroundColor: c.surface, borderBottomColor: c.border },
        ]}
      >
        <Text style={[styles.topBrand, { color: c.accentInk }]}>CAMPUS METRO</Text>
        <View style={styles.topTabs} accessibilityRole="tablist">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => onChange(t.key)}
                style={({ pressed }) => [
                  styles.topItem,
                  {
                    backgroundColor: active ? c.accent : 'transparent',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={t.label}
                accessibilityHint={t.hint}
              >
                <Text style={{ fontSize: 13, color: active ? c.onAccent : c.sub, fontWeight: '800' }}>
                  {t.glyph} {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.topControls}>
          {onColorLineChange && (
            <ColorLineSelector value={colorLine} onChange={onColorLineChange} compact />
          )}
          {onThemeChange && <ThemeToggle value={themeMode} onChange={onThemeChange} compact />}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: Math.max(bottomInset, 8) },
      ]}
      accessibilityRole="tablist"
    >
      {TABS.map((t) => {
        const active = tab === t.key;
        return (
          <Pressable
            key={t.key}
            onPress={() => onChange(t.key)}
            style={({ pressed }) => [styles.item, { opacity: pressed ? 0.75 : 1 }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.label}
            accessibilityHint={t.hint}
          >
            <View style={[styles.pill, { backgroundColor: active ? c.accent : 'transparent' }]}>
              <Text style={{ fontSize: 16, color: active ? c.onAccent : c.faint }}>{t.glyph}</Text>
            </View>
            <Text style={[styles.label, { color: active ? c.text : c.faint }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 3 },
  pill: { width: 52, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, fontWeight: '700' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  topBrand: { fontFamily: MONO, fontWeight: '900', fontSize: 12, letterSpacing: 2 },
  topTabs: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  topItem: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  topControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
