import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { COLOR_LINE_BY_KEY, useTheme } from '../theme';

// Snackbar with optional action (used for "Undo" after deleting or boarding alerts).
export default function Toast({ toast, onHide, bottom }) {
  const { c, mode, colorLine } = useTheme();
  const lineOpt = COLOR_LINE_BY_KEY[colorLine] || COLOR_LINE_BY_KEY.saffron;
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return undefined;
    v.setValue(0);
    Animated.spring(v, { toValue: 1, useNativeDriver: Platform.OS !== 'web' }).start();
    const id = setTimeout(onHide, toast.actionLabel ? 5200 : 2800);
    return () => clearTimeout(id);
  }, [toast, onHide, v]);

  if (!toast) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        {
          bottom,
          backgroundColor: c.text,
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        },
      ]}
    >
      <Text style={[styles.msg, { color: c.bg }]}>{toast.message}</Text>
      {toast.actionLabel && (
        <Pressable
          onPress={() => {
            toast.onAction?.();
            onHide();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={toast.actionLabel}
        >
          <Text style={[styles.action, { color: mode === 'day' ? lineOpt.darkInk : lineOpt.lightInk }]}>{toast.actionLabel}</Text>
        </Pressable>
      )}
      <Pressable onPress={onHide} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss notification">
        <Text style={[styles.close, { color: c.bg }]}>✕</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  msg: { flex: 1, fontSize: 14, fontWeight: '600' },
  action: { fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  close: { fontSize: 13, fontWeight: '800', opacity: 0.7 },
});
