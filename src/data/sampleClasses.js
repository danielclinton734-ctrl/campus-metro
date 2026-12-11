// Synthetic timetable for the fictional "Northbridge Institute of Technology" (B.Tech CSE, Semester 5).
const raw = [
  ['MON', 'CS 301', 'Data Structures', '09:00', '10:30', 'B-204', 'Dr. Anaya Rao', 'Lecture'],
  ['MON', 'CS 305', 'Operating Systems', '10:45', '12:15', 'B-110', 'Prof. Vikram Sen', 'Lecture'],
  ['MON', 'MA 220', 'Discrete Mathematics', '13:30', '14:30', 'A-012', 'Dr. Leela Iyer', 'Tutorial'],
  ['MON', 'CS 391', 'DS Lab', '15:00', '17:00', 'Lab-3', 'Ms. Priya Nair', 'Lab'],
  ['TUE', 'CS 310', 'Mobile App Development', '09:30', '11:00', 'C-301', 'Mr. Arjun Mehta', 'Lecture'],
  ['TUE', 'CS 312', 'Database Systems', '11:15', '12:45', 'B-204', 'Dr. Kavya Menon', 'Lecture'],
  ['TUE', 'HS 201', 'Professional Ethics', '14:00', '15:00', 'A-105', 'Dr. Rohan Das', 'Seminar'],
  ['WED', 'CS 305', 'Operating Systems', '09:00', '10:30', 'B-110', 'Prof. Vikram Sen', 'Lecture'],
  ['WED', 'CS 392', 'Mobile Dev Lab', '11:00', '13:00', 'Lab-1', 'Mr. Arjun Mehta', 'Lab'],
  ['WED', 'MA 220', 'Discrete Mathematics', '14:00', '15:30', 'A-012', 'Dr. Leela Iyer', 'Lecture'],
  ['THU', 'CS 312', 'Database Systems', '09:00', '10:00', 'B-204', 'Dr. Kavya Menon', 'Tutorial'],
  ['THU', 'CS 301', 'Data Structures', '10:15', '11:45', 'B-204', 'Dr. Anaya Rao', 'Lecture'],
  ['THU', 'CS 393', 'DBMS Lab', '13:30', '15:30', 'Lab-2', 'Mr. Sameer Khan', 'Lab'],
  ['FRI', 'CS 310', 'Mobile App Development', '09:30', '11:00', 'C-301', 'Mr. Arjun Mehta', 'Lecture'],
  ['FRI', 'EC 240', 'IoT Fundamentals', '11:30', '13:00', 'D-018', 'Dr. Meera Pillai', 'Lecture'],
  ['FRI', 'CS 399', 'Tech Talk: UX for Mobile', '15:00', '16:00', 'Auditorium', 'Guest Speaker', 'Seminar'],
  ['SAT', 'CS 394', 'Mini Project Studio', '10:00', '12:30', 'Lab-4', 'Project Mentors', 'Lab'],
];

export const INSTITUTION_META = {
  name: 'Northbridge Institute of Technology',
  program: 'B.Tech CSE · Semester 5',
  isSynthetic: true,
};

export function createSampleClasses() {
  return raw.map(([day, code, title, start, end, room, instructor, type], i) => ({
    id: `demo_${i + 1}`,
    day,
    code,
    title,
    start,
    end,
    room,
    instructor,
    type,
    notes: '',
    starred: code === 'CS 310' || code === 'CS 392',
  }));
}

export const SAMPLE_CLASSES = createSampleClasses();
