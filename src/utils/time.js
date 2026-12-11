import { DAY_KEYS } from '../theme';

export const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const pad = (n) => String(n).padStart(2, '0');

export function toMinutes(t) {
  const m = TIME_RE.exec(t || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function fromMinutes(mins) {
  const m = Math.max(0, Math.min(23 * 60 + 59, mins));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

// Friendly input: "930", "0930", "9", "9.30", "9 30" -> "09:30". Leaves garbage untouched so validation can flag it.
export function normalizeTime(input) {
  const raw = (input || '').trim();
  const s = raw.replace(/[.\s]/g, ':');
  let h;
  let m;
  if (/^\d{1,2}$/.test(s)) {
    h = Number(s);
    m = 0;
  } else if (/^\d{3,4}$/.test(s)) {
    h = Number(s.slice(0, -2));
    m = Number(s.slice(-2));
  } else {
    const mm = /^(\d{1,2}):(\d{2})$/.exec(s);
    if (!mm) return raw;
    h = Number(mm[1]);
    m = Number(mm[2]);
  }
  if (h > 23 || m > 59) return raw;
  return `${pad(h)}:${pad(m)}`;
}

export function formatTime(t, use24) {
  const mins = toMinutes(t);
  if (mins == null) return t;
  if (use24) return t;
  const h = Math.floor(mins / 60);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${pad(mins % 60)} ${ap}`;
}

export function formatDuration(mins) {
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const durationOf = (cls) => toMinutes(cls.end) - toMinutes(cls.start);

export function sortClasses(list, sortBy = 'time') {
  return [...list].sort((a, b) => {
    const dayDiff = DAY_KEYS.indexOf(a.day) - DAY_KEYS.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    if (sortBy === 'code') {
      return a.code.localeCompare(b.code) || toMinutes(a.start) - toMinutes(b.start);
    }
    if (sortBy === 'duration') {
      return durationOf(b) - durationOf(a) || toMinutes(a.start) - toMinutes(b.start);
    }
    return toMinutes(a.start) - toMinutes(b.start);
  });
}

export const minutesOfDay = (date) => date.getHours() * 60 + date.getMinutes();

// Status of a class relative to "now" (only meaningful when the class is on today's line).
export function statusOf(cls, todayKey, nowMin) {
  if (cls.day !== todayKey) return 'scheduled';
  const s = toMinutes(cls.start);
  const e = toMinutes(cls.end);
  if (nowMin >= e) return 'done';
  if (nowMin >= s) return 'now';
  return 'upcoming';
}

// Finds the class in progress and the next departure (looking up to a week ahead).
export function findDepartures(classes, todayKey, nowMin) {
  const todayIdx = DAY_KEYS.indexOf(todayKey);
  const today = sortClasses(classes.filter((c) => c.day === todayKey));
  const current = today.find((c) => toMinutes(c.start) <= nowMin && nowMin < toMinutes(c.end)) || null;
  let next = today.find((c) => toMinutes(c.start) > nowMin) || null;
  let dayOffset = 0;
  let minutesAway = next ? toMinutes(next.start) - nowMin : null;
  if (!next) {
    for (let off = 1; off <= 7; off += 1) {
      const key = DAY_KEYS[(todayIdx + off) % 7];
      const first = sortClasses(classes.filter((c) => c.day === key))[0];
      if (first) {
        next = first;
        dayOffset = off;
        minutesAway = off * 1440 - nowMin + toMinutes(first.start);
        break;
      }
    }
  }
  return { current, next, dayOffset, minutesAway };
}

export function countdownLabel(mins) {
  if (mins == null) return '';
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins} min`;
  const d = Math.floor(mins / 1440);
  if (d >= 1) return `${d}d ${Math.floor((mins % 1440) / 60)}h`;
  return formatDuration(mins);
}

// Suggests the next conflict-free 60-min slot on a line: right after the last class, else first open gap from 08:00.
export function suggestSlot(classes, day, excludeId = null) {
  const dayClasses = classes.filter((c) => c.day === day && c.id !== excludeId);
  const overlaps = (s, e) => dayClasses.some((c) => toMinutes(c.start) < e && s < toMinutes(c.end));
  const ends = dayClasses.map((c) => toMinutes(c.end));
  let start = ends.length ? Math.ceil(Math.max(...ends) / 15) * 15 : 9 * 60;
  if (start + 60 <= 22 * 60 && !overlaps(start, start + 60)) {
    return { start: fromMinutes(start), end: fromMinutes(start + 60) };
  }
  for (let cand = 8 * 60; cand + 60 <= 22 * 60; cand += 15) {
    if (!overlaps(cand, cand + 60)) {
      return { start: fromMinutes(cand), end: fromMinutes(cand + 60) };
    }
  }
  return { start: '09:00', end: '10:00' };
}
