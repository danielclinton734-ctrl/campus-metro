import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { CLASS_TYPES, LINES, LINE_BY_KEY, MONO, tint, useTheme } from '../theme';
import { durationOf, formatDuration, normalizeTime, suggestSlot } from '../utils/time';
import { LIMITS, validateClass } from '../utils/validation';
import ConfirmDialog from './ConfirmDialog';
import Roundel from './Roundel';

const FIELDS = ['code', 'title', 'room', 'instructor', 'start', 'end', 'notes'];

export default function ClassFormModal({ form, classes, onCancel, onSave }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(null);
  const [touched, setTouched] = useState(/** @type {Record<string, boolean>} */ ({}));
  const [submitted, setSubmitted] = useState(false);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    if (form) {
      setDraft({ ...form.initial });
      setTouched({});
      setSubmitted(false);
      setConfirm(null);
    }
  }, [form]);

  const errors = useMemo(() => (draft ? validateClass(draft, classes) : {}), [draft, classes]);
  const errorCount = Object.keys(errors).length;
  const dirty = useMemo(
    () => !!draft && !!form && [...FIELDS, 'day', 'type'].some((k) => (draft[k] || '') !== (form.initial[k] || '')),
    [draft, form]
  );

  const isEdit = form?.mode === 'edit';

  const handleCancel = useCallback(() => {
    if (!dirty) return onCancel();
    setConfirm({
      title: 'Discard changes?',
      message: isEdit ? 'Your edits to this station will be lost.' : 'This new station has not been saved yet.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      destructive: true,
      onConfirm: onCancel,
    });
  }, [dirty, isEdit, onCancel]);

  useEffect(() => {
    if (!form || Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (confirm) setConfirm(null);
        else handleCancel();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form, confirm, handleCancel]);

  if (!form || !draft) return null;
  const line = LINE_BY_KEY[draft.day] || LINES[0];

  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const touch = (key) => setTouched((t) => ({ ...t, [key]: true }));
  const shown = (key) => (touched[key] || submitted ? errors[key] : null);

  const handleSuggestSlot = () => {
    const slot = suggestSlot(classes, draft.day, draft.id);
    setDraft((d) => ({ ...d, start: slot.start, end: slot.end }));
    setTouched((t) => ({ ...t, start: true, end: true }));
  };

  const handleSave = () => {
    const normalized = {
      ...draft,
      code: (draft.code || '').trim().toUpperCase().replace(/\s+/g, ' '),
      title: (draft.title || '').trim(),
      room: (draft.room || '').trim(),
      instructor: (draft.instructor || '').trim(),
      notes: (draft.notes || '').trim(),
      start: normalizeTime(draft.start),
      end: normalizeTime(draft.end),
    };
    setDraft(normalized);
    setSubmitted(true);
    const nextErrors = validateClass(normalized, classes);
    if (Object.keys(nextErrors).length > 0) return;
    onSave(normalized);
  };

  const validTimes = !errors.start && !errors.end;

  return (
    <Modal visible animationType="slide" onRequestClose={handleCancel} statusBarTranslucent transparent>
      <View style={[styles.backdrop, { backgroundColor: c.overlay }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.sheet, { backgroundColor: c.bg, paddingTop: Math.max(insets.top, 12) }]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={handleCancel} hitSlop={10} accessibilityRole="button">
              <Text style={[styles.headerBtn, { color: c.sub }]}>Cancel</Text>
            </Pressable>
            <Text style={[styles.headerTitle, { color: c.text }]}>{isEdit ? 'Edit station' : 'New station'}</Text>
            <Pressable onPress={handleSave} hitSlop={10} accessibilityRole="button">
              <Text style={[styles.headerBtn, { color: c.text, fontWeight: '900' }]}>Save</Text>
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            {/* Live ticket preview */}
            <View style={[styles.preview, { backgroundColor: line.color }]}>
              <Roundel color="rgba(255,255,255,0.22)" label={line.badge} size={32} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.previewTitle} numberOfLines={1}>
                  {draft.title.trim() || 'Untitled class'}
                </Text>
                <Text style={styles.previewSub} numberOfLines={1}>
                  {line.name} · {draft.code.trim() || '—'} · {draft.room.trim() || 'room?'}
                </Text>
              </View>
              <Text style={styles.previewTime}>
                {draft.start || '--:--'}
                {'\n'}
                <Text style={{ fontSize: 11, opacity: 0.85 }}>
                  {validTimes ? formatDuration(durationOf(draft)) : 'check time'}
                </Text>
              </Text>
            </View>

            {submitted && errorCount > 0 && (
              <View style={[styles.banner, { backgroundColor: tint(c.danger, 0.14), borderColor: c.danger }]}>
                <Text style={{ color: c.danger, fontWeight: '800' }}>
                  Fix {errorCount} highlighted {errorCount === 1 ? 'item' : 'items'} to save
                </Text>
              </View>
            )}

            <SectionLabel text="LINE (WEEKDAY)" />
            <View style={styles.chips}>
              {LINES.map((l) => {
                const active = draft.day === l.key;
                return (
                  <Pressable
                    key={l.key}
                    onPress={() => set('day', l.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={l.day}
                    style={[
                      styles.dayChip,
                      { borderColor: active ? l.color : c.border, backgroundColor: active ? tint(l.color, 0.18) : c.surface },
                    ]}
                  >
                    <Roundel color={l.color} label={l.badge} size={24} />
                    <Text style={{ color: c.text, fontWeight: '700', fontSize: 12, marginTop: 4 }}>{l.short}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Field
              label="COURSE CODE"
              value={draft.code}
              onChangeText={(t) => set('code', t.toUpperCase())}
              onBlur={() => touch('code')}
              error={shown('code')}
              ok={touched.code && !errors.code}
              placeholder="CS 310"
              maxLength={LIMITS.code}
              autoCapitalize="characters"
              mono
            />
            <Field
              label="CLASS NAME"
              value={draft.title}
              onChangeText={(t) => set('title', t)}
              onBlur={() => touch('title')}
              error={shown('title')}
              ok={touched.title && !errors.title}
              placeholder="Mobile App Development"
              maxLength={LIMITS.title + 5}
              counter={`${draft.title.trim().length}/${LIMITS.title}`}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Field
                  label="STARTS"
                  value={draft.start}
                  onChangeText={(t) => set('start', t)}
                  onBlur={() => {
                    set('start', normalizeTime(draft.start));
                    touch('start');
                  }}
                  error={shown('start')}
                  ok={touched.start && !errors.start}
                  placeholder="09:30"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  mono
                  hint="24h · 930 → 09:30"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="ENDS"
                  value={draft.end}
                  onChangeText={(t) => set('end', t)}
                  onBlur={() => {
                    set('end', normalizeTime(draft.end));
                    touch('end');
                  }}
                  error={shown('end')}
                  ok={touched.end && !errors.end}
                  placeholder="11:00"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  mono
                />
              </View>
            </View>

            {errors.conflict && (touched.start || touched.end || submitted || draft.day !== form.initial.day) && (
              <View style={[styles.banner, { backgroundColor: tint(c.danger, 0.12), borderColor: c.danger }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: c.danger, fontWeight: '800', fontSize: 13 }}>⚠ Track conflict</Text>
                  <Pressable
                    onPress={handleSuggestSlot}
                    accessibilityRole="button"
                    accessibilityLabel="Suggest next free slot"
                    style={({ pressed }) => [
                      styles.slotBtn,
                      { backgroundColor: c.accent, opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <Text style={{ color: c.onAccent, fontSize: 11, fontWeight: '900' }}>Find free slot</Text>
                  </Pressable>
                </View>
                <Text style={{ color: c.text, fontSize: 13, marginTop: 4 }}>{errors.conflict}</Text>
              </View>
            )}

            <View style={styles.twoCol}>
              <View style={{ flex: 1 }}>
                <Field
                  label="ROOM"
                  value={draft.room}
                  onChangeText={(t) => set('room', t)}
                  onBlur={() => touch('room')}
                  error={shown('room')}
                  ok={touched.room && !errors.room}
                  placeholder="B-204"
                  maxLength={LIMITS.room}
                />
              </View>
              <View style={{ flex: 1.4 }}>
                <Field
                  label="INSTRUCTOR (OPTIONAL)"
                  value={draft.instructor}
                  onChangeText={(t) => set('instructor', t)}
                  onBlur={() => touch('instructor')}
                  error={shown('instructor')}
                  placeholder="Dr. A. Rao"
                  maxLength={LIMITS.instructor}
                />
              </View>
            </View>

            <SectionLabel text="CLASS TYPE" />
            <View style={styles.chips}>
              {CLASS_TYPES.map((t) => {
                const active = draft.type === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => set('type', t.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.typeChip,
                      { backgroundColor: active ? c.accent : c.surface, borderColor: active ? c.accent : c.border },
                    ]}
                  >
                    <Text style={{ color: active ? c.onAccent : c.text, fontWeight: '800', fontSize: 13 }}>
                      {t.glyph} {t.key}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Field
              label="NOTES (OPTIONAL)"
              value={draft.notes || ''}
              onChangeText={(t) => set('notes', t)}
              onBlur={() => touch('notes')}
              error={shown('notes')}
              placeholder="Bring lab record, quiz on unit 2…"
              maxLength={LIMITS.notes + 10}
              multiline
              counter={`${(draft.notes || '').trim().length}/${LIMITS.notes}`}
            />

            <Pressable
              onPress={handleSave}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.saveBtn,
                { backgroundColor: errorCount && submitted ? c.surface2 : c.accent, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={{ color: errorCount && submitted ? c.sub : c.onAccent, fontWeight: '900', fontSize: 16 }}>
                {isEdit ? 'Save changes' : `Add to ${line.name}`}
              </Text>
            </Pressable>
          </ScrollView>

          <ConfirmDialog dialog={confirm} onClose={() => setConfirm(null)} />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function SectionLabel({ text }) {
  const { c } = useTheme();
  return <Text style={[styles.label, { color: c.sub, marginTop: 18 }]}>{text}</Text>;
}

function Field({ label, error, ok = false, hint = '', counter = '', mono = false, multiline = false, ...props }) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? c.danger : focused ? c.accentInk : ok ? c.success : c.border;
  return (
    <View style={{ marginTop: 16 }}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: error ? c.danger : c.sub }]}>{label}</Text>
        {counter ? <Text style={[styles.counter, { color: c.faint }]}>{counter}</Text> : null}
      </View>
      <View style={[styles.inputBox, { borderColor, backgroundColor: c.surface }]}>
        <TextInput
          {...props}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            props.onBlur?.();
          }}
          placeholderTextColor={c.faint}
          accessibilityLabel={label}
          style={[
            styles.input,
            Platform.OS === 'web' ? /** @type {any} */ ({ outlineStyle: 'none' }) : null,
            { color: c.text, fontFamily: mono ? MONO : undefined, minHeight: multiline ? 70 : undefined },
          ]}
        />
        {ok && !error ? <Text style={{ color: c.success, fontWeight: '900' }}>✓</Text> : null}
      </View>
      {error ? (
        <Text style={[styles.msg, { color: c.danger }]}>⚠ {error}</Text>
      ) : hint ? (
        <Text style={[styles.msg, { color: c.faint }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center' },
  sheet: { flex: 1, width: '100%', maxWidth: 640 },
  slotBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerBtn: { fontSize: 15, fontWeight: '700' },
  headerTitle: { fontSize: 16, fontWeight: '900' },
  preview: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, padding: 14 },
  previewTitle: { color: '#FFF', fontWeight: '900', fontSize: 16 },
  previewSub: { color: 'rgba(255,255,255,0.88)', fontSize: 12, marginTop: 2, fontWeight: '600' },
  previewTime: { color: '#FFF', fontFamily: MONO, fontWeight: '800', fontSize: 18, textAlign: 'right' },
  banner: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 14 },
  label: { fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counter: { fontSize: 11, fontFamily: MONO },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  dayChip: { width: 52, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, alignItems: 'center' },
  typeChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  twoCol: { flexDirection: 'row', gap: 10 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  input: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 11, textAlignVertical: 'top' },
  msg: { fontSize: 12, marginTop: 5, fontWeight: '600' },
  saveBtn: { marginTop: 24, borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
});
