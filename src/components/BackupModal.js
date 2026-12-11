import { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MONO, tint, useTheme } from '../theme';
import { parseImportedTimetable } from '../services/timetableService';

/**
 * Export / Import JSON modal for offline timetable backups.
 * Works on Web (file download / clipboard + paste) and Native (select/copy + paste) with zero permissions.
 */
export default function BackupModal({ mode, exportJson, onClose, onImport }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setInput('');
    setError(null);
    setCopied(false);
  }, [mode]);

  useEffect(() => {
    if (!mode || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, onClose]);

  if (!mode) return null;
  const isExport = mode === 'export';

  const handleCopy = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(exportJson);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (e) {
      setError('Clipboard unavailable. Select and copy the JSON text below manually.');
    }
  };

  const handleDownload = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    try {
      const blob = new Blob([exportJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campus-metro-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError('Could not trigger file download. Use Copy JSON instead.');
    }
  };

  const handlePickFile = (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result);
        setError(null);
      }
    };
    reader.onerror = () => setError('Could not read the selected file.');
    reader.readAsText(file);
  };

  const handleImportSubmit = () => {
    if (!input.trim()) {
      setError('Paste exported JSON or choose a backup file first.');
      return;
    }
    const res = parseImportedTimetable(input);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onImport(res);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent transparent>
      <View style={[styles.backdrop, { backgroundColor: c.overlay }]}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: c.bg, borderColor: c.border, paddingTop: Math.max(insets.top, 16) },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close backup dialog">
              <Text style={[styles.headerBtn, { color: c.sub }]}>Close</Text>
            </Pressable>
            <Text style={[styles.headerTitle, { color: c.text }]}>
              {isExport ? 'Export timetable' : 'Import timetable'}
            </Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom, 24) }}>
            <Text style={[styles.desc, { color: c.sub }]}>
              {isExport
                ? 'Back up your stations and display preferences as portable JSON. Everything stays local.'
                : 'Paste a Campus Metro JSON backup (or pick a .json file on web) to restore your timetable.'}
            </Text>

            {error && (
              <View style={[styles.banner, { backgroundColor: tint(c.danger, 0.14), borderColor: c.danger }]}>
                <Text style={{ color: c.danger, fontWeight: '700', fontSize: 13 }}>⚠ {error}</Text>
              </View>
            )}

            {isExport ? (
              <>
                <View style={styles.btnRow}>
                  {Platform.OS === 'web' && (
                    <>
                      <Pressable
                        onPress={handleCopy}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.primaryBtn,
                          { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
                        ]}
                      >
                        <Text style={{ color: c.onAccent, fontWeight: '900', fontSize: 14 }}>
                          {copied ? '✓ Copied JSON' : 'Copy JSON'}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={handleDownload}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.secondaryBtn,
                          { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.75 : 1 },
                        ]}
                      >
                        <Text style={{ color: c.text, fontWeight: '800', fontSize: 14 }}>Download .json</Text>
                      </Pressable>
                    </>
                  )}
                </View>
                <TextInput
                  value={exportJson}
                  editable={false}
                  multiline
                  selectTextOnFocus
                  accessibilityLabel="Exported timetable JSON"
                  style={[
                    styles.codeBox,
                    { backgroundColor: c.surface, borderColor: c.border, color: c.text },
                  ]}
                />
              </>
            ) : (
              <>
                {Platform.OS === 'web' && (
                  <View style={{ marginBottom: 12 }}>
                    <input
                      type="file"
                      accept=".json,application/json"
                      aria-label="Choose JSON backup file"
                      onChange={handlePickFile}
                      style={{ color: c.sub, fontSize: 13 }}
                    />
                  </View>
                )}
                <TextInput
                  value={input}
                  onChangeText={(t) => {
                    setInput(t);
                    if (error) setError(null);
                  }}
                  multiline
                  placeholder='{"app": "campus-metro", "classes": [...]}'
                  placeholderTextColor={c.faint}
                  accessibilityLabel="Paste timetable JSON"
                  style={[
                    styles.codeBox,
                    { backgroundColor: c.surface, borderColor: error ? c.danger : c.border, color: c.text },
                  ]}
                />
                <Pressable
                  onPress={handleImportSubmit}
                  accessibilityRole="button"
                  accessibilityLabel="Import timetable from JSON"
                  style={({ pressed }) => [
                    styles.importBtn,
                    { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Text style={{ color: c.onAccent, fontWeight: '900', fontSize: 15 }}>Restore timetable</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: { flex: 1, width: '100%', maxWidth: 580, borderWidth: Platform.OS === 'web' ? 1 : 0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerBtn: { fontSize: 15, fontWeight: '700' },
  headerTitle: { fontSize: 16, fontWeight: '900' },
  desc: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 12 },
  btnRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  primaryBtn: { flex: 1, borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  secondaryBtn: { flex: 1, borderRadius: 14, paddingVertical: 13, alignItems: 'center', borderWidth: 1.5 },
  codeBox: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    minHeight: 240,
    maxHeight: 360,
    fontFamily: MONO,
    fontSize: 12,
    textAlignVertical: 'top',
  },
  importBtn: { marginTop: 14, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
});
