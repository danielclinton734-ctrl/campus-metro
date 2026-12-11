import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

// Rendered as an absolute overlay (not a Modal) so it can also sit inside other modals.
export default function ConfirmDialog({ dialog, onClose }) {
  const { c } = useTheme();
  const busy = Boolean(dialog?.busy);

  useEffect(() => {
    if (!dialog || busy || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, busy, onClose]);

  if (!dialog) return null;
  const { title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', destructive, onConfirm } = dialog;
  return (
    <View style={[StyleSheet.absoluteFill, styles.backdrop, { backgroundColor: c.overlay }]} accessibilityViewIsModal>
      <Pressable
        style={StyleSheet.absoluteFill}
        disabled={busy}
        onPress={onClose}
        accessibilityLabel="Dismiss dialog"
      />
      <View style={[styles.box, { backgroundColor: c.surface, borderColor: c.border }]} accessibilityRole="alert">
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        {message ? <Text style={[styles.msg, { color: c.sub }]}>{message}</Text> : null}
        <View style={styles.actions}>
          <Pressable
            disabled={busy}
            onPress={onClose}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: c.surface2, opacity: busy ? 0.45 : pressed ? 0.7 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            accessibilityLabel={cancelLabel}
          >
            <Text style={[styles.btnText, { color: c.text }]}>{cancelLabel}</Text>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => {
              if (busy) return;
              onClose();
              onConfirm?.();
            }}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: destructive ? c.danger : c.accent, opacity: busy ? 0.55 : pressed ? 0.8 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityState={{ disabled: busy }}
            accessibilityLabel={confirmLabel}
          >
            <Text style={[styles.btnText, { color: destructive ? '#FFFFFF' : c.onAccent }]}>{confirmLabel}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { alignItems: 'center', justifyContent: 'center', padding: 24, zIndex: 50, elevation: 50 },
  box: { width: '100%', maxWidth: 380, borderRadius: 20, borderWidth: 1, padding: 20 },
  title: { fontSize: 18, fontWeight: '800' },
  msg: { fontSize: 14, marginTop: 8, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  btn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  btnText: { fontWeight: '800', fontSize: 14 },
});
