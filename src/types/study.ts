export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD (local calendar date)
  subject: string;
  minutes: number;
  confidence: ConfidenceRating;
  notes?: string;
  createdAt: number;
}

export interface ExamItem {
  id: string;
  subject: string;
  title: string;
  date: string; // YYYY-MM-DD (future or today)
}

export interface StudyAlarm {
  id: string;
  subject: string;
  label?: string;
  date: string; // YYYY-MM-DD (local date)
  time: string; // HH:MM (24h local time)
  enabled: boolean;
  repeatDaily?: boolean;
  lastTriggeredKey?: string;
  createdAt: number;
}

export interface SubjectStat {
  subject: string;
  totalMinutes: number;
  weeklyMinutes: number;
  sessionCount: number;
  avgConfidence: number;
  lowestConfidence: ConfidenceRating;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
}

export interface DailyActivity {
  date: string;
  dayLabel: string;
  minutes: number;
}

export interface SmartAlert {
  id: string;
  severity: 'warning' | 'info' | 'success' | 'danger';
  category: 'inactivity' | 'goal' | 'confidence' | 'streak' | 'exam' | 'alarm';
  message: string;
  detail: string;
}

export interface FilterState {
  searchQuery: string;
  subject: string; // 'ALL' or subject name
  dateFrom: string;
  dateTo: string;
  windowScope: 'all' | 'week';
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    date?: string;
    subject?: string;
    minutes?: string;
    confidence?: string;
  };
}

export interface FocusApp {
  id: string;
  name: string;
  url: string;
  description?: string;
  isDefault?: boolean;
}

export type StickyNoteColor = 'sky' | 'amber' | 'emerald' | 'rose' | 'slate';

export type NoteMode = 'text' | 'draw' | 'both';

export interface NotePoint {
  x: number; // Normalized 0..1
  y: number; // Normalized 0..1
}

export interface NoteStroke {
  color: string;
  width: number;
  tool: 'pen' | 'highlighter' | 'eraser' | 'line';
  points: NotePoint[];
}

export interface StickyNote {
  id: string;
  title: string;
  subject?: string;
  content: string;
  color: StickyNoteColor;
  mode: NoteMode;
  pinned: boolean;
  strokes: NoteStroke[];
  createdAt: number;
  updatedAt: number;
}

export type FocusTimerMode = 'countdown' | 'stopwatch';

export interface FocusSettings {
  autoFullscreen: boolean;
  restrictNotifications: boolean;
  timerMode: FocusTimerMode;
  sprintMinutes: number;
  breakReminderEnabled: boolean;
  breakIntervalMinutes: number;
  breakDurationMinutes: number;
  soundEnabled: boolean;
  browserBreakAlerts: boolean;
}

export interface InstalledStudyApp {
  id: string;
  name: string;
  url: string;
  category: string;
  description: string;
}

