import { DAY_KEYS, CLASS_TYPES } from '../theme';
import { TIME_RE, toMinutes } from './time';

export const LIMITS = { code: 10, title: 40, room: 12, instructor: 30, notes: 120 };

/**
 * Returns an object of field -> message. Empty object = valid.
 * @returns {Record<string, string>}
 */
export function validateClass(draft, allClasses) {
  /** @type {Record<string, string>} */
  const errors = {};
  const code = (draft.code || '').trim();
  const title = (draft.title || '').trim();
  const room = (draft.room || '').trim();
  const instructor = (draft.instructor || '').trim();
  const notes = (draft.notes || '').trim();

  if (!code) errors.code = 'Course code is required';
  else if (!/^[A-Z0-9][A-Z0-9 -]{1,9}$/.test(code)) errors.code = '2–10 letters/digits, e.g. CS 301';

  if (!title) errors.title = 'Give this class a name';
  else if (title.length < 3) errors.title = 'Use at least 3 characters';
  else if (title.length > LIMITS.title) errors.title = `Keep it under ${LIMITS.title} characters`;

  if (!room) errors.room = 'Room is required, e.g. B-204';
  else if (room.length > LIMITS.room) errors.room = `Max ${LIMITS.room} characters`;

  if (instructor.length > LIMITS.instructor) errors.instructor = `Max ${LIMITS.instructor} characters`;
  if (notes.length > LIMITS.notes) errors.notes = `Max ${LIMITS.notes} characters`;

  if (!DAY_KEYS.includes(draft.day)) errors.day = 'Pick a line (weekday)';
  if (!CLASS_TYPES.some((t) => t.key === draft.type)) errors.type = 'Pick a class type';

  const startOk = TIME_RE.test(draft.start || '');
  const endOk = TIME_RE.test(draft.end || '');
  if (!startOk) errors.start = 'Use 24-hour HH:MM, e.g. 09:30';
  if (!endOk) errors.end = 'Use 24-hour HH:MM, e.g. 11:00';

  if (startOk && endOk) {
    const s = toMinutes(draft.start);
    const e = toMinutes(draft.end);
    if (s < 6 * 60 || s >= 22 * 60) errors.start = 'Campus runs 06:00 – 22:00';
    else if (e > 22 * 60) errors.end = 'Must finish by 22:00';
    else if (e <= s) errors.end = 'Must end after it starts';
    else if (e - s < 15) errors.end = 'At least 15 minutes long';
    else if (e - s > 240) errors.end = 'Max 4 hours per class';

    if (!errors.start && !errors.end && !errors.day) {
      const clash = allClasses.find(
        (c) => c.id !== draft.id && c.day === draft.day && toMinutes(c.start) < e && s < toMinutes(c.end)
      );
      if (clash) {
        errors.conflict = `Clashes with ${clash.code} · ${clash.title} (${clash.start}–${clash.end}) on this line`;
      }
    }
  }
  return errors;
}

/** Guards data loaded from storage so a corrupted record can never crash the app. */
export function isValidRecord(c) {
  return (
    c &&
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.title === 'string' &&
    typeof c.code === 'string' &&
    DAY_KEYS.includes(c.day) &&
    TIME_RE.test(c.start) &&
    TIME_RE.test(c.end) &&
    toMinutes(c.end) > toMinutes(c.start)
  );
}

/** Normalizes a stored or imported class record with safe defaults. */
export function sanitizeRecord(c) {
  return {
    id: String(c.id),
    day: c.day,
    code: String(c.code).trim().toUpperCase().replace(/\s+/g, ' ').slice(0, LIMITS.code),
    title: String(c.title).trim().slice(0, LIMITS.title),
    start: c.start,
    end: c.end,
    room: typeof c.room === 'string' && c.room.trim() ? c.room.trim().slice(0, LIMITS.room) : 'TBA',
    instructor: typeof c.instructor === 'string' ? c.instructor.trim().slice(0, LIMITS.instructor) : '',
    type: CLASS_TYPES.some((t) => t.key === c.type) ? c.type : 'Lecture',
    notes: typeof c.notes === 'string' ? c.notes.trim().slice(0, LIMITS.notes) : '',
    starred: Boolean(c.starred),
  };
}
