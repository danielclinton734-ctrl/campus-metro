import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import ColorLineSelector from '../components/ColorLineSelector';
import ThemeToggle from '../components/ThemeToggle';
import { COLOR_LINE_BY_KEY, LINES, MONO, STARTUP_MODES, useTheme } from '../theme';

// Settings ("Control room"): Light/Dark theme, clock format, startup line, data management, privacy statement.
export default function ControlRoomScreen({
  settings,
  onSettings,
  classCount,
  isSaving = false,
  isResetting = false,
  onResetDemo,
  onResetAll,
  onResetPreferences,
  onOpenExport,
  onOpenImport,
  onRideLine,
}) {
  const { c, mode, colorLine } = useTheme();
  const resetDisabled = classCount === 0 || isResetting;
  const activeColorLine = COLOR_LINE_BY_KEY[colorLine] || COLOR_LINE_BY_KEY.saffron;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
      <Text style={[styles.brand, { color: c.accentInk }]}>CONTROL ROOM</Text>
      <Text style={[styles.title, { color: c.text }]}>Settings</Text>

      <Group title="Display">
        <Row
          label="Appearance"
          caption={mode === 'day' ? 'Light appearance active' : 'Dark appearance active'}
          right={<ThemeToggle value={mode} onChange={(nextMode) => onSettings({ mode: nextMode })} />}
        />
        <View style={[styles.segmentBlock, { borderBottomColor: c.border }]}>
          <Text style={[styles.rowLabel, { color: c.text }]}>Color line</Text>
          <Text style={[styles.rowCaption, { color: c.sub }]}>
            Active accent: {activeColorLine.label} (saved independently of Light/Dark)
          </Text>
          <ColorLineSelector
            value={colorLine}
            onChange={(nextLine) => onSettings({ colorLine: nextLine })}
          />
        </View>
        <Row
          label="24-hour clock"
          caption={settings.use24 ? 'Showing 14:30' : 'Showing 2:30 PM'}
          right={
            <Switch
              value={settings.use24}
              onValueChange={(v) => onSettings({ use24: v })}
              trackColor={{ true: c.accent, false: c.border }}
              thumbColor={c.surface}
              accessibilityLabel="24-hour clock"
            />
          }
        />
        <Row
          label="In-app boarding alerts"
          caption="Toast reminder when a course starts within 5 min"
          right={
            <Switch
              value={Boolean(settings.boardingAlerts)}
              onValueChange={(v) => onSettings({ boardingAlerts: v })}
              trackColor={{ true: c.accent, false: c.border }}
              thumbColor={c.surface}
              accessibilityLabel="In-app boarding alerts"
            />
          }
        />
        <View style={[styles.segmentBlock, { borderBottomColor: c.border }]}>
          <Text style={[styles.rowLabel, { color: c.text }]}>Startup line</Text>
          <Text style={[styles.rowCaption, { color: c.sub }]}>Which weekday opens when launching Campus Metro</Text>
          <View style={styles.segmentRow} accessibilityRole="radiogroup" accessibilityLabel="Startup line">
            {STARTUP_MODES.map((opt) => {
              const active = (settings.startupView || 'today') === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => onSettings({ startupView: opt.key })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`Startup line: ${opt.label}`}
                  style={({ pressed }) => [
                    styles.segmentBtn,
                    {
                      backgroundColor: active ? c.accent : c.surface2,
                      borderColor: active ? c.accent : c.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={{ color: active ? c.onAccent : c.text, fontSize: 12, fontWeight: '800' }}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Group>

      <Group title="Timetable data">
        <Row
          label="Stored on this device"
          caption={
            isResetting
              ? 'Resetting all courses…'
              : isSaving
                ? 'Saving changes…'
                : `${classCount} course${classCount === 1 ? '' : 's'} saved automatically`
          }
        />
        {onOpenExport && (
          <ActionRow label="Export timetable (JSON)" caption="Copy or download a local backup" onPress={onOpenExport} />
        )}
        {onOpenImport && (
          <ActionRow label="Import timetable (JSON)" caption="Restore courses from a JSON backup" onPress={onOpenImport} />
        )}
        <ActionRow label="Load demo courses" caption="Restore original sample courses and weekday assignments" onPress={onResetDemo} />
        {onResetPreferences && (
          <ActionRow
            label="Reset display preferences"
            caption="Restore Light theme, 24-hour clock, and route filters"
            onPress={onResetPreferences}
          />
        )}
        <ActionRow
          label={isResetting ? 'Resetting all courses…' : 'Reset all courses'}
          caption="Clear all courses and saved progress"
          onPress={onResetAll}
          disabled={resetDisabled}
          danger
        />
      </Group>

      <Group title="Privacy & permissions">
        <View style={[styles.permBox, { backgroundColor: c.surface2 }]}>
          <Text style={[styles.permBig, { color: c.success }]}>0 permissions</Text>
          <Text style={[styles.permText, { color: c.sub }]}>
            Campus Metro needs no camera, location, contacts, notifications or internet. Every course lives only in
            this device's local app storage.
          </Text>
        </View>
      </Group>

      <Group title="Line legend">
        <View style={styles.legend}>
          {LINES.map((l) => (
            <Pressable
              key={l.key}
              onPress={() => onRideLine?.(l.key)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${l.day}, ${l.name}`}
              style={({ pressed }) => [styles.legendItem, { opacity: pressed ? 0.65 : 1 }]}
            >
              <View style={[styles.swatch, { backgroundColor: l.color }]} />
              <Text style={{ color: c.text, fontWeight: '700', fontSize: 13 }}>{l.short}</Text>
              <Text style={{ color: c.faint, fontSize: 12, flex: 1 }}> {l.name}</Text>
              <Text style={{ color: c.faint, fontSize: 15 }}>›</Text>
            </Pressable>
          ))}
        </View>
      </Group>

      <Text style={[styles.footer, { color: c.faint }]}>
        Campus Metro v1.0 · Course schedule prototype{'\n'}Synthetic data · Northbridge Institute of Technology (fictional)
      </Text>
    </ScrollView>
  );
}

function Group({ title, children }) {
  const { c } = useTheme();
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={[styles.groupTitle, { color: c.sub }]}>{title.toUpperCase()}</Text>
      <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>{children}</View>
    </View>
  );
}

function Row({ label, caption = '', right = null }) {
  const { c } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { color: c.text }]}>{label}</Text>
        {caption ? <Text style={[styles.rowCaption, { color: c.sub }]}>{caption}</Text> : null}
      </View>
      {right}
    </View>
  );
}

function ActionRow({ label, caption, onPress, danger = false, disabled = false }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: c.border, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { color: danger ? c.danger : c.text }]}>{label}</Text>
        <Text style={[styles.rowCaption, { color: c.sub }]}>{caption}</Text>
      </View>
      <Text style={{ color: c.faint, fontSize: 18 }}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  brand: { fontFamily: MONO, fontWeight: '900', fontSize: 12, letterSpacing: 3, marginTop: 2 },
  title: { fontSize: 34, fontWeight: '900', letterSpacing: -1, marginTop: 10 },
  groupTitle: { fontSize: 11, fontWeight: '900', letterSpacing: 1.4, marginBottom: 8, marginLeft: 4 },
  group: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowLabel: { fontSize: 15, fontWeight: '800' },
  rowCaption: { fontSize: 12, marginTop: 2 },
  segmentBlock: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segmentRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  segmentBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  permBox: { margin: 12, borderRadius: 14, padding: 14 },
  permBig: { fontSize: 22, fontWeight: '900' },
  permText: { fontSize: 13, marginTop: 6, lineHeight: 19 },
  legend: { padding: 14, gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  swatch: { width: 26, height: 6, borderRadius: 3, marginRight: 10 },
  footer: { textAlign: 'center', fontSize: 11, marginTop: 24, lineHeight: 17 },
});
