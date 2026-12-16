import {
  ExamItem,
  FocusApp,
  FocusSettings,
  InstalledStudyApp,
  StickyNote,
  StudyAlarm,
  StudySession,
} from '../types/study';
import { getOffsetDateStr } from './studyCalculations';

export const STORAGE_KEYS = {
  SESSIONS: 'studysprint_sessions_v1',
  GOAL: 'studysprint_weekly_goal_v1',
  EXAMS: 'studysprint_exams_v1',
  ALARMS: 'studysprint_alarms_v1',
  ATMOSPHERE: 'studysprint_atmosphere_v1',
  SNOW: 'studysprint_snow_v1',
  CURSOR_GLOW: 'studysprint_cursor_glow_v1',
  FOCUS_APPS: 'studysprint_focus_apps_v1',
  FOCUS_SETTINGS: 'studysprint_focus_settings_v1',
  NOTES: 'studysprint_notes_v1',
} as const;

const NOTES_KEY = STORAGE_KEYS.NOTES;

const SESSIONS_KEY = STORAGE_KEYS.SESSIONS;
const GOAL_KEY = STORAGE_KEYS.GOAL;
const EXAMS_KEY = STORAGE_KEYS.EXAMS;
const ALARMS_KEY = STORAGE_KEYS.ALARMS;
const ATMOSPHERE_KEY = STORAGE_KEYS.ATMOSPHERE;
const SNOW_KEY = STORAGE_KEYS.SNOW;
const CURSOR_GLOW_KEY = STORAGE_KEYS.CURSOR_GLOW;
const FOCUS_APPS_KEY = STORAGE_KEYS.FOCUS_APPS;
const FOCUS_SETTINGS_KEY = STORAGE_KEYS.FOCUS_SETTINGS;

export const DEFAULT_WEEKLY_GOAL_HOURS = 14;

export const DEFAULT_FOCUS_APPS: FocusApp[] = [
  {
    id: 'default-youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com',
    description: 'Video lectures, tutorials, and subject walkthroughs',
    isDefault: true,
  },
  {
    id: 'default-google',
    name: 'Google',
    url: 'https://www.google.com',
    description: 'Quick research, definitions, and academic sources',
    isDefault: true,
  },
];

export const INSTALLED_STUDY_APPS_CATALOG: InstalledStudyApp[] = [
  {
    id: 'default-youtube',
    name: 'YouTube',
    url: 'https://www.youtube.com',
    category: 'Video Lectures',
    description: 'Video lectures, tutorials, and subject walkthroughs',
  },
  {
    id: 'default-google',
    name: 'Google',
    url: 'https://www.google.com',
    category: 'Research',
    description: 'Quick research, definitions, and academic sources',
  },
  {
    id: 'app-khan-academy',
    name: 'Khan Academy',
    url: 'https://www.khanacademy.org',
    category: 'Practice & Lessons',
    description: 'Interactive math, science, and test prep exercises',
  },
  {
    id: 'app-quizlet',
    name: 'Quizlet',
    url: 'https://quizlet.com',
    category: 'Flashcards',
    description: 'Spaced-repetition flashcards and quick memory drills',
  },
  {
    id: 'app-ankiweb',
    name: 'AnkiWeb',
    url: 'https://ankiweb.net',
    category: 'Flashcards',
    description: 'Active-recall decks synced across study sessions',
  },
  {
    id: 'app-desmos',
    name: 'Desmos',
    url: 'https://www.desmos.com/calculator',
    category: 'Math & STEM',
    description: 'Graphing calculator for calculus, algebra, and functions',
  },
  {
    id: 'app-wolfram',
    name: 'Wolfram Alpha',
    url: 'https://www.wolframalpha.com',
    category: 'Math & STEM',
    description: 'Symbolic equations, integrals, and step-by-step verification',
  },
  {
    id: 'app-wikipedia',
    name: 'Wikipedia',
    url: 'https://en.wikipedia.org',
    category: 'Reference',
    description: 'Encyclopedia articles, historical timelines, and citations',
  },
  {
    id: 'app-google-scholar',
    name: 'Google Scholar',
    url: 'https://scholar.google.com',
    category: 'Research',
    description: 'Peer-reviewed academic papers, journals, and citations',
  },
  {
    id: 'app-google-docs',
    name: 'Google Docs',
    url: 'https://docs.google.com',
    category: 'Writing',
    description: 'Essay drafts, lab reports, and structured outlines',
  },
  {
    id: 'app-notion',
    name: 'Notion',
    url: 'https://www.notion.so',
    category: 'Organization',
    description: 'Course syllabi, reading lists, and knowledge wikis',
  },
  {
    id: 'app-coursera',
    name: 'Coursera',
    url: 'https://www.coursera.org',
    category: 'Courses',
    description: 'University courses, graded quizzes, and lecture notes',
  },
];

export const DEFAULT_FOCUS_SETTINGS: FocusSettings = {
  autoFullscreen: true,
  restrictNotifications: true,
  timerMode: 'countdown',
  sprintMinutes: 25,
  breakReminderEnabled: true,
  breakIntervalMinutes: 25,
  breakDurationMinutes: 5,
  soundEnabled: true,
  browserBreakAlerts: false,
};

export function createSampleSessions(): StudySession[] {
  const now = Date.now();
  return [
    {
      id: 'sample-1',
      date: getOffsetDateStr(0),
      subject: 'Computer Science',
      minutes: 120,
      confidence: 5,
      notes: 'Dynamic programming & graph traversal drills',
      createdAt: now - 1000,
    },
    {
      id: 'sample-2',
      date: getOffsetDateStr(-1),
      subject: 'Mathematics',
      minutes: 150,
      confidence: 4,
      notes: 'Integration by parts and differential equations',
      createdAt: now - 2000,
    },
    {
      id: 'sample-3',
      date: getOffsetDateStr(-2),
      subject: 'History',
      minutes: 90,
      confidence: 2,
      notes: 'Industrial Revolution primary source timelines',
      createdAt: now - 3000,
    },
    {
      id: 'sample-4',
      date: getOffsetDateStr(-3),
      subject: 'Science',
      minutes: 60,
      confidence: 3,
      notes: 'Cellular respiration & enzyme kinetics review',
      createdAt: now - 4000,
    },
    {
      id: 'sample-5',
      date: getOffsetDateStr(-8),
      subject: 'Mathematics',
      minutes: 90,
      confidence: 4,
      notes: 'Linear algebra eigenvalues problem set',
      createdAt: now - 5000,
    },
  ];
}

function isValidSession(item: unknown): item is StudySession {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const confidence = Number(candidate.confidence);
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    typeof candidate.subject === 'string' &&
    candidate.subject.trim().length > 0 &&
    typeof candidate.minutes === 'number' &&
    Number.isFinite(candidate.minutes) &&
    candidate.minutes > 0 &&
    Number.isInteger(confidence) &&
    confidence >= 1 &&
    confidence <= 5
  );
}

export function createSampleExams(): ExamItem[] {
  return [
    {
      id: 'exam-sample-1',
      subject: 'History',
      title: 'Modern World Midterm',
      date: getOffsetDateStr(5),
    },
    {
      id: 'exam-sample-2',
      subject: 'Mathematics',
      title: 'Calculus II Quiz',
      date: getOffsetDateStr(11),
    },
  ];
}

function isValidExam(item: unknown): item is ExamItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.subject === 'string' &&
    candidate.subject.trim().length > 0 &&
    typeof candidate.title === 'string' &&
    candidate.title.trim().length > 0 &&
    typeof candidate.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date)
  );
}

function isValidAlarm(item: unknown): item is StudyAlarm {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.subject === 'string' &&
    candidate.subject.trim().length > 0 &&
    typeof candidate.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
    typeof candidate.time === 'string' &&
    /^\d{2}:\d{2}$/.test(candidate.time) &&
    typeof candidate.enabled === 'boolean'
  );
}

function isValidFocusApp(item: unknown): item is FocusApp {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.url === 'string' &&
    candidate.url.trim().length > 0
  );
}

export function loadSessions(): StudySession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (raw === null) {
      const seeded = createSampleSessions();
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSession).map((item) => ({
      ...item,
      createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
    }));
  } catch {
    return createSampleSessions();
  }
}

export function saveSessions(sessions: StudySession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadWeeklyGoal(): number {
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (raw === null) {
      localStorage.setItem(GOAL_KEY, String(DEFAULT_WEEKLY_GOAL_HOURS));
      return DEFAULT_WEEKLY_GOAL_HOURS;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 168) {
      return DEFAULT_WEEKLY_GOAL_HOURS;
    }
    return parsed;
  } catch {
    return DEFAULT_WEEKLY_GOAL_HOURS;
  }
}

export function saveWeeklyGoal(hours: number): void {
  try {
    localStorage.setItem(GOAL_KEY, String(hours));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadExams(): ExamItem[] {
  try {
    const raw = localStorage.getItem(EXAMS_KEY);
    if (raw === null) {
      const seeded = createSampleExams();
      localStorage.setItem(EXAMS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidExam);
  } catch {
    return createSampleExams();
  }
}

export function saveExams(exams: ExamItem[]): void {
  try {
    localStorage.setItem(EXAMS_KEY, JSON.stringify(exams));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadAlarms(): StudyAlarm[] {
  try {
    const raw = localStorage.getItem(ALARMS_KEY);
    if (raw === null) {
      localStorage.setItem(ALARMS_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidAlarm).map((alarm) => ({
      ...alarm,
      createdAt: typeof alarm.createdAt === 'number' ? alarm.createdAt : Date.now(),
    }));
  } catch {
    return [];
  }
}

export function saveAlarms(alarms: StudyAlarm[]): void {
  try {
    localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSnowEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SNOW_KEY);
    if (raw !== null) return raw === 'true';
    const legacy = localStorage.getItem(ATMOSPHERE_KEY);
    if (legacy !== null) return legacy === 'true';
    return true;
  } catch {
    return true;
  }
}

export function saveSnowEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SNOW_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadCursorGlowEnabled(): boolean {
  try {
    const raw = localStorage.getItem(CURSOR_GLOW_KEY);
    if (raw !== null) return raw === 'true';
    const legacy = localStorage.getItem(ATMOSPHERE_KEY);
    if (legacy !== null) return legacy === 'true';
    return true;
  } catch {
    return true;
  }
}

export function saveCursorGlowEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(CURSOR_GLOW_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadFocusApps(): FocusApp[] {
  try {
    const raw = localStorage.getItem(FOCUS_APPS_KEY);
    if (raw === null) {
      localStorage.setItem(FOCUS_APPS_KEY, JSON.stringify(DEFAULT_FOCUS_APPS));
      return DEFAULT_FOCUS_APPS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_FOCUS_APPS;
    return parsed.filter(isValidFocusApp);
  } catch {
    return DEFAULT_FOCUS_APPS;
  }
}

export function saveFocusApps(apps: FocusApp[]): void {
  try {
    localStorage.setItem(FOCUS_APPS_KEY, JSON.stringify(apps));
  } catch {
    // Ignore
  }
}

function clampMinutes(value: unknown, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function loadFocusSettings(): FocusSettings {
  try {
    const raw = localStorage.getItem(FOCUS_SETTINGS_KEY);
    if (raw === null) {
      localStorage.setItem(FOCUS_SETTINGS_KEY, JSON.stringify(DEFAULT_FOCUS_SETTINGS));
      return DEFAULT_FOCUS_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<FocusSettings>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_FOCUS_SETTINGS;
    return {
      autoFullscreen:
        typeof parsed.autoFullscreen === 'boolean'
          ? parsed.autoFullscreen
          : DEFAULT_FOCUS_SETTINGS.autoFullscreen,
      restrictNotifications:
        typeof parsed.restrictNotifications === 'boolean'
          ? parsed.restrictNotifications
          : DEFAULT_FOCUS_SETTINGS.restrictNotifications,
      timerMode:
        parsed.timerMode === 'countdown' || parsed.timerMode === 'stopwatch'
          ? parsed.timerMode
          : DEFAULT_FOCUS_SETTINGS.timerMode,
      sprintMinutes: clampMinutes(
        parsed.sprintMinutes,
        DEFAULT_FOCUS_SETTINGS.sprintMinutes,
        5,
        180
      ),
      breakReminderEnabled:
        typeof parsed.breakReminderEnabled === 'boolean'
          ? parsed.breakReminderEnabled
          : DEFAULT_FOCUS_SETTINGS.breakReminderEnabled,
      breakIntervalMinutes: clampMinutes(
        parsed.breakIntervalMinutes,
        DEFAULT_FOCUS_SETTINGS.breakIntervalMinutes,
        5,
        120
      ),
      breakDurationMinutes: clampMinutes(
        parsed.breakDurationMinutes,
        DEFAULT_FOCUS_SETTINGS.breakDurationMinutes,
        1,
        30
      ),
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_FOCUS_SETTINGS.soundEnabled,
      browserBreakAlerts:
        typeof parsed.browserBreakAlerts === 'boolean'
          ? parsed.browserBreakAlerts
          : DEFAULT_FOCUS_SETTINGS.browserBreakAlerts,
    };
  } catch {
    return DEFAULT_FOCUS_SETTINGS;
  }
}

export function saveFocusSettings(settings: FocusSettings): void {
  try {
    localStorage.setItem(FOCUS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function createSampleNotes(): StickyNote[] {
  const now = Date.now();
  return [
    {
      id: 'note-sample-1',
      title: 'Calculus Key Formulas',
      subject: 'Mathematics',
      content:
        'Integration by parts: ∫ u dv = uv − ∫ v du\nRemember to check boundary limits after substitution.',
      color: 'amber',
      mode: 'both',
      pinned: true,
      strokes: [
        {
          color: '#7DD3FC',
          width: 3,
          tool: 'pen',
          points: [
            { x: 0.14, y: 0.72 },
            { x: 0.25, y: 0.68 },
            { x: 0.38, y: 0.52 },
            { x: 0.52, y: 0.34 },
            { x: 0.66, y: 0.24 },
            { x: 0.82, y: 0.2 },
          ],
        },
        {
          color: '#FBBF24',
          width: 2.5,
          tool: 'pen',
          points: [
            { x: 0.12, y: 0.78 },
            { x: 0.88, y: 0.78 },
          ],
        },
      ],
      createdAt: now - 2000,
      updatedAt: now - 2000,
    },
    {
      id: 'note-sample-2',
      title: 'Biochemistry Midterm Reminders',
      subject: 'Science',
      content:
        '• Review enzyme kinetics (Km vs Vmax)\n• Sketch ATP yield steps for glycolysis & Krebs cycle\n• Redo practice quiz #3 before Friday',
      color: 'sky',
      mode: 'text',
      pinned: false,
      strokes: [],
      createdAt: now - 4000,
      updatedAt: now - 4000,
    },
  ];
}

function isValidNote(item: unknown): item is StickyNote {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const validColors = ['sky', 'amber', 'emerald', 'rose', 'slate'];
  const validModes = ['text', 'draw', 'both'];
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.title === 'string' &&
    typeof candidate.content === 'string' &&
    typeof candidate.color === 'string' &&
    validColors.includes(candidate.color) &&
    typeof candidate.mode === 'string' &&
    validModes.includes(candidate.mode) &&
    typeof candidate.pinned === 'boolean' &&
    Array.isArray(candidate.strokes)
  );
}

export function loadNotes(): StickyNote[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (raw === null) {
      const seeded = createSampleNotes();
      localStorage.setItem(NOTES_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidNote).map((note) => ({
      ...note,
      createdAt: typeof note.createdAt === 'number' ? note.createdAt : Date.now(),
      updatedAt: typeof note.updatedAt === 'number' ? note.updatedAt : Date.now(),
    }));
  } catch {
    return createSampleNotes();
  }
}

export function saveNotes(notes: StickyNote[]): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
