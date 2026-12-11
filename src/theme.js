import { createContext, useContext } from 'react';
import { Platform } from 'react-native';

// Every weekday is a metro "line" with its own cohesive signal colour.
export const LINES = [
  { key: 'MON', day: 'Monday', short: 'Mon', badge: 'Mo', name: 'Ruby Line', color: '#D94E52', js: 1 },
  { key: 'TUE', day: 'Tuesday', short: 'Tue', badge: 'Tu', name: 'Saffron Line', color: '#DF9422', js: 2 },
  { key: 'WED', day: 'Wednesday', short: 'Wed', badge: 'We', name: 'Jade Line', color: '#189888', js: 3 },
  { key: 'THU', day: 'Thursday', short: 'Thu', badge: 'Th', name: 'Cobalt Line', color: '#4668C9', js: 4 },
  { key: 'FRI', day: 'Friday', short: 'Fri', badge: 'Fr', name: 'Violet Line', color: '#7F52B8', js: 5 },
  { key: 'SAT', day: 'Saturday', short: 'Sat', badge: 'Sa', name: 'Coral Line', color: '#DE6B28', js: 6 },
  { key: 'SUN', day: 'Sunday', short: 'Sun', badge: 'Su', name: 'Slate Line', color: '#767885', js: 0 },
];

export const LINE_BY_KEY = Object.fromEntries(LINES.map((l) => [l.key, l]));
export const DAY_KEYS = LINES.map((l) => l.key);
export const WEEKDAY_KEYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
export const keyForDate = (date) => LINES.find((l) => l.js === date.getDay()).key;

export const CLASS_TYPES = [
  { key: 'Lecture', glyph: '◆' },
  { key: 'Lab', glyph: '■' },
  { key: 'Tutorial', glyph: '●' },
  { key: 'Seminar', glyph: '▲' },
];
export const TYPE_GLYPH = Object.fromEntries(CLASS_TYPES.map((t) => [t.key, t.glyph]));

export const SORT_OPTIONS = [
  { key: 'time', label: 'Time' },
  { key: 'code', label: 'Code' },
  { key: 'duration', label: 'Duration' },
];

export const STARTUP_MODES = [
  { key: 'today', label: "Today's line" },
  { key: 'last', label: 'Last viewed' },
  { key: 'all', label: 'All lines' },
];

export const THEME_OPTIONS = [
  { key: 'day', label: 'Light', glyph: '☀' },
  { key: 'night', label: 'Dark', glyph: '☾' },
];

// Five selectable color lines with verified accessible foregrounds in both Light and Dark appearances.
export const COLOR_LINE_OPTIONS = [
  {
    key: 'ruby',
    label: 'Ruby Line',
    short: 'Ruby',
    badge: 'Ru',
    swatch: '#D94E52',
    lightAccent: '#B83338',
    onLightAccent: '#FFFFFF',
    lightInk: '#B02D32',
    darkAccent: '#E86166',
    onDarkAccent: '#181113',
    darkInk: '#F07579',
  },
  {
    key: 'saffron',
    label: 'Saffron Line',
    short: 'Saffron',
    badge: 'Sa',
    swatch: '#DF9422',
    lightAccent: '#D9901A',
    onLightAccent: '#1C1917',
    lightInk: '#945804',
    darkAccent: '#E8A838',
    onDarkAccent: '#171411',
    darkInk: '#E8A838',
  },
  {
    key: 'jade',
    label: 'Jade Line',
    short: 'Jade',
    badge: 'Ja',
    swatch: '#189888',
    lightAccent: '#0F7668',
    onLightAccent: '#FFFFFF',
    lightInk: '#0D6B5E',
    darkAccent: '#2CB5A3',
    onDarkAccent: '#0B1715',
    darkInk: '#3AC2B0',
  },
  {
    key: 'cobalt',
    label: 'Cobalt Line',
    short: 'Cobalt',
    badge: 'Co',
    swatch: '#4668C9',
    lightAccent: '#3150A8',
    onLightAccent: '#FFFFFF',
    lightInk: '#2E4BA0',
    darkAccent: '#6B8BF0',
    onDarkAccent: '#101420',
    darkInk: '#809DF5',
  },
  {
    key: 'violet',
    label: 'Violet Line',
    short: 'Violet',
    badge: 'Vi',
    swatch: '#7F52B8',
    lightAccent: '#6D48A3',
    onLightAccent: '#FFFFFF',
    lightInk: '#623D99',
    darkAccent: '#A583E0',
    onDarkAccent: '#15111D',
    darkInk: '#B294E8',
  },
];

export const COLOR_LINE_BY_KEY = Object.fromEntries(COLOR_LINE_OPTIONS.map((o) => [o.key, o]));

// Base neutral surfaces for Light ('day') and Dark ('night') appearances.
export const palettes = {
  night: {
    bg: '#121116',
    surface: '#1B1A21',
    surface2: '#25232D',
    border: '#353240',
    text: '#F5F3EE',
    sub: '#B5B0BE',
    faint: '#8E8899',
    accent: '#E8A838',
    onAccent: '#171411',
    accentInk: '#E8A838',
    secondaryAccent: '#A583E0',
    danger: '#F07171',
    success: '#4CC38A',
    overlay: 'rgba(10,9,14,0.68)',
  },
  day: {
    bg: '#FAF7F2',
    surface: '#FFFFFF',
    surface2: '#F1ECE3',
    border: '#DFD7CA',
    text: '#1C1917',
    sub: '#57534E',
    faint: '#706B64',
    accent: '#D9901A',
    onAccent: '#1C1917',
    accentInk: '#945804',
    secondaryAccent: '#6D48A3',
    danger: '#C93B3B',
    success: '#1B7A4E',
    overlay: 'rgba(28,25,23,0.45)',
  },
};

export function buildThemePalette(mode, colorLineKey = 'saffron') {
  const isDark = mode === 'night';
  const base = isDark ? palettes.night : palettes.day;
  const lineOpt = COLOR_LINE_BY_KEY[colorLineKey] || COLOR_LINE_BY_KEY.saffron;
  const secondaryOpt = lineOpt.key === 'violet' ? COLOR_LINE_BY_KEY.saffron : COLOR_LINE_BY_KEY.violet;
  return {
    ...base,
    accent: isDark ? lineOpt.darkAccent : lineOpt.lightAccent,
    onAccent: isDark ? lineOpt.onDarkAccent : lineOpt.onLightAccent,
    accentInk: isDark ? lineOpt.darkInk : lineOpt.lightInk,
    secondaryAccent: isDark ? secondaryOpt.darkInk : secondaryOpt.lightInk,
  };
}

export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const ThemeContext = createContext({
  c: buildThemePalette('day', 'saffron'),
  mode: 'day',
  colorLine: 'saffron',
  use24: true,
});
export const useTheme = () => useContext(ThemeContext);

// High-contrast readable text colour for a metro line when rendered on light/dark card surfaces.
const LIGHT_LINE_TEXT = {
  MON: '#B52F34',
  TUE: '#965A04',
  WED: '#0F7366',
  THU: '#2F4FA6',
  FRI: '#623899',
  SAT: '#AE470C',
  SUN: '#525460',
};

export function lineTextColor(line, mode) {
  if (!line) return palettes.day.text;
  return mode === 'day' ? LIGHT_LINE_TEXT[line.key] || line.color : line.color;
}

// Adds alpha to a #RRGGBB colour, e.g. tint('#D94E52', 0.2)
export function tint(hex, alpha) {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}
