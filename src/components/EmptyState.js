import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tint, useTheme } from '../theme';

export default function EmptyState({
  color,
  title,
  message,
  actionLabel = '',
  onAction = undefined,
  secondaryLabel = '',
  onSecondaryAction = undefined,
}) {
  const { c } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.art}>
        <View style={[styles.rail, { backgroundColor: tint(color, 0.35) }]} />
        <View style={[styles.stop, { borderColor: color, backgroundColor: c.bg }]} />
        <View style={styles.dashes}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.dash, { backgroundColor: tint(color, 0.35) }]} />
          ))}
        </View>
      </View>
      <Text style={[styles.title, { color: c.text }]}>{title}</Text>
      <Text style={[styles.msg, { color: c.sub }]}>{message}</Text>
      {(actionLabel || secondaryLabel) && (
        <View style={styles.actions}>
          {actionLabel && onAction && (
            <Pressable
              onPress={onAction}
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              style={({ pressed }) => [styles.btn, { backgroundColor: c.accent, opacity: pressed ? 0.8 : 1 }]}
            >
              <Text style={{ color: c.onAccent, fontWeight: '800' }}>{actionLabel}</Text>
            </Pressable>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Pressable
              onPress={onSecondaryAction}
              accessibilityRole="button"
              accessibilityLabel={secondaryLabel}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.75 : 1 },
              ]}
            >
              <Text style={{ color: c.text, fontWeight: '700' }}>{secondaryLabel}</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingHorizontal: 32, paddingVertical: 28 },
  art: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  rail: { width: 70, height: 6, borderRadius: 3 },
  stop: { width: 28, height: 28, borderRadius: 14, borderWidth: 6, marginHorizontal: -2 },
  dashes: { flexDirection: 'row', gap: 6, marginLeft: 6 },
  dash: { width: 10, height: 6, borderRadius: 3 },
  title: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  msg: { fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 16 },
  btn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
  secondaryBtn: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1 },
});
