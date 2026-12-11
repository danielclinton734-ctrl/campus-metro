# Campus Metro — Course Schedule App (MOB-017)

A standalone course-schedule prototype built with **React Native + Expo (SDK 58)**.
The whole UI is themed as a **metro network**: every weekday is a coloured *line*,
every class is a *station*, and the class that's about to start is the *next departure*.

> Assignment requirement: **Display classes and filter by weekday** — with simple navigation,
> clear input feedback, synthetic data, persisted state and no unnecessary permissions.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go (Android/iOS), or press "a" for an Android emulator
npx expo start --web  # optional: run in a browser
```

Requirements: Node.js 20+ and the Expo Go app (SDK 58) or an Android emulator.

## Features

| Area | What it does |
|---|---|
| Weekday filter | Line selector chips (All · Mon … Sun) with per-day class counts and a dot on *today* |
| Route view | Classes drawn as stations on a coloured metro line, sorted by start time |
| Live status | *Now boarding* (pulsing node + countdown), *Departs in…*, *Departed* — updates every 30 s |
| Next departure ticket | Ticket-shaped card showing the class in progress or the next one (looks up to a week ahead) |
| Add / edit | Full form with live ticket preview, per-field validation, time auto-format (`930` → `09:30`), clash detection |
| Cancellation | Cancel / Android back on a changed form asks “Discard changes?”; delete asks for confirmation |
| Undo | Removing a class or clearing all shows a snackbar with **UNDO** |
| Search & saved | Search by code, name, room, teacher or type; ★ save classes and filter to saved only |
| Network map | Whole week on one time axis + stats (classes, weekly hours, busiest line, free days, time per line, class mix) |
| Control room | Night/Day service theme, 24-hour/12-hour clock, load demo data, clear all |
| Persistence | Classes, selected weekday and settings saved with AsyncStorage and restored on restart |
| Permissions | **Zero.** `android.permissions: []` plus `blockedPermissions` in `app.json` |

## Project structure

```
App.js                      root: state, persistence, navigation between tabs, modals
src/theme.js                metro lines (weekday colours), Night/Day palettes, ThemeContext
src/storage.js              AsyncStorage load/save with corrupted-data guards
src/data/sampleClasses.js   synthetic timetable (fictional Northbridge Institute of Technology)
src/utils/time.js           time parsing/formatting, sorting, live status, next departure, free-slot suggestion
src/utils/validation.js     form validation rules + stored-record guard
src/utils/useNow.js         live clock hook
src/screens/                RouteScreen (filter by weekday), NetworkScreen (week map), ControlRoomScreen (settings)
src/components/             LineSelector, StationRow, NextDepartureCard, ClassFormModal, StationSheet,
                            ConfirmDialog, Toast, TabBar, SearchBar, EmptyState, Roundel, Pulse
```

## Data model

```js
{
  id: 'c_lz3k1_ab12cd',     // generated
  day: 'MON',               // MON | TUE | WED | THU | FRI | SAT | SUN
  code: 'CS 310',           // 2–10 chars, A–Z 0–9 space -
  title: 'Mobile App Development',
  start: '09:30', end: '11:00',   // 24-hour HH:MM
  room: 'C-301', instructor: 'Mr. Arjun Mehta',
  type: 'Lecture',          // Lecture | Lab | Tutorial | Seminar
  notes: '', starred: true
}
```

See **docs/Implementation-Notes.pdf** for the full write-up (approach, validation rules, test log).
