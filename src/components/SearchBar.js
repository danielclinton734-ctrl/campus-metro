import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme';

export default function SearchBar({ value, onChange, starredOnly, onToggleStarred }) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.box,
          { backgroundColor: c.surface, borderColor: focused ? c.accentInk : c.border },
        ]}
      >
        <Text style={{ color: c.faint, fontSize: 16 }}>⌕</Text>
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.slice(0, 40))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Search code, class, room, teacher"
          placeholderTextColor={c.faint}
          style={[
            styles.input,
            Platform.OS === 'web' ? /** @type {any} */ ({ outlineStyle: 'none' }) : null,
            { color: c.text },
          ]}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search classes"
        />
        {value.length > 0 && (
          <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <Text style={{ color: c.sub, fontSize: 15, fontWeight: '700' }}>✕</Text>
          </Pressable>
        )}
      </View>
      <Pressable
        onPress={onToggleStarred}
        accessibilityRole="button"
        accessibilityState={{ selected: starredOnly }}
        accessibilityLabel="Show saved classes only"
        style={[
          styles.star,
          { backgroundColor: starredOnly ? c.accent : c.surface, borderColor: starredOnly ? c.accent : c.border },
        ]}
      >
        <Text style={{ color: starredOnly ? c.onAccent : c.sub, fontWeight: '800', fontSize: 13 }}>★ Saved</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 14 },
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 12,
    gap: 8,
    minHeight: 46,
  },
  input: { flex: 1, minWidth: 0, fontSize: 14, paddingVertical: 10 },
  star: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, justifyContent: 'center' },
});
