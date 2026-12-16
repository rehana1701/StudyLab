import { useEffect, useMemo, useState } from 'react';
import { Compass, MousePointer, RotateCcw, Snowflake } from 'lucide-react';
import { DashboardOverview } from './components/DashboardOverview';
import { ExamCountdown } from './components/ExamCountdown';
import { FocusModePage } from './components/FocusModePage';
import { FocusTimer } from './components/FocusTimer';
import { Header, NavSection } from './components/Header';
import { SessionFormModal } from './components/SessionFormModal';
import { SessionHistory } from './components/SessionHistory';
import { StickyNotesBoard } from './components/StickyNotesBoard';
import { WinterAtmosphere } from './components/WinterAtmosphere';
import {
  ConfidenceRating,
  ExamItem,
  FilterState,
  FocusApp,
  FocusSettings,
  NoteMode,
  StickyNote,
  StickyNoteColor,
  StudySession,
} from './types/study';
import {
  createSampleExams,
  createSampleSessions,
  DEFAULT_WEEKLY_GOAL_HOURS,
  loadCursorGlowEnabled,
  loadExams,
  loadFocusApps,
  loadFocusSettings,
  loadNotes,
  loadSessions,
  loadSnowEnabled,
  loadWeeklyGoal,
  saveCursorGlowEnabled,
  saveExams,
  saveFocusApps,
  saveFocusSettings,
  saveNotes,
  saveSessions,
  saveSnowEnabled,
  saveWeeklyGoal,
  STORAGE_KEYS,
} from './utils/storage';
import {
  computeDailyActivityLast7Days,
  computeStudyStreak,
  computeSubjectStats,
  generateSmartAlerts,
  isInLast7Days,
} from './utils/studyCalculations';

export default function App() {
  const [sessions, setSessions] = useState<StudySession[]>(() => loadSessions());
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(() => loadWeeklyGoal());
  const [exams, setExams] = useState<ExamItem[]>(() => loadExams());
  const [notes, setNotes] = useState<StickyNote[]>(() => loadNotes());
  const [snowEnabled, setSnowEnabled] = useState<boolean>(() => loadSnowEnabled());
  const [cursorGlowEnabled, setCursorGlowEnabled] = useState<boolean>(() =>
    loadCursorGlowEnabled()
  );
  const [focusApps, setFocusApps] = useState<FocusApp[]>(() => loadFocusApps());
  const [focusSettings, setFocusSettings] = useState<FocusSettings>(() =>
    loadFocusSettings()
  );
  const [isFocusMode, setIsFocusMode] = useState(false);

  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    subject: 'ALL',
    dateFrom: '',
    dateTo: '',
    windowScope: 'all',
  });

  // Modal state for Add / Edit session
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [prefillSubject, setPrefillSubject] = useState<string | undefined>(undefined);
  const [prefillMinutes, setPrefillMinutes] = useState<number | undefined>(undefined);

  // Undo delete toast
  const [deletedBackup, setDeletedBackup] = useState<StudySession | null>(null);

  // Persist state reliably to browser localStorage
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveWeeklyGoal(weeklyGoalHours);
  }, [weeklyGoalHours]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveFocusApps(focusApps);
  }, [focusApps]);

  useEffect(() => {
    saveFocusSettings(focusSettings);
  }, [focusSettings]);

  useEffect(() => {
    saveSnowEnabled(snowEnabled);
  }, [snowEnabled]);

  useEffect(() => {
    saveCursorGlowEnabled(cursorGlowEnabled);
  }, [cursorGlowEnabled]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  // Keep progress synced across open browser tabs
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.SESSIONS) {
        setSessions(loadSessions());
      } else if (event.key === STORAGE_KEYS.GOAL) {
        setWeeklyGoalHours(loadWeeklyGoal());
      } else if (event.key === STORAGE_KEYS.EXAMS) {
        setExams(loadExams());
      } else if (event.key === STORAGE_KEYS.FOCUS_APPS) {
        setFocusApps(loadFocusApps());
      } else if (event.key === STORAGE_KEYS.FOCUS_SETTINGS) {
        setFocusSettings(loadFocusSettings());
      } else if (event.key === STORAGE_KEYS.SNOW) {
        setSnowEnabled(loadSnowEnabled());
      } else if (event.key === STORAGE_KEYS.CURSOR_GLOW) {
        setCursorGlowEnabled(loadCursorGlowEnabled());
      } else if (event.key === STORAGE_KEYS.NOTES) {
        setNotes(loadNotes());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (!deletedBackup) return;
    const timer = window.setTimeout(() => setDeletedBackup(null), 6000);
    return () => window.clearTimeout(timer);
  }, [deletedBackup]);

  // Derived analytics (recalculated immediately on any add/edit/delete/goal change)
  const subjectStats = useMemo(() => computeSubjectStats(sessions), [sessions]);
  const dailyActivity = useMemo(
    () => computeDailyActivityLast7Days(sessions),
    [sessions]
  );
  const streak = useMemo(() => computeStudyStreak(sessions), [sessions]);
  const weeklyMinutes = useMemo(
    () =>
      sessions
        .filter((s) => isInLast7Days(s.date))
        .reduce((acc, s) => acc + s.minutes, 0),
    [sessions]
  );
  const alerts = useMemo(
    () =>
      generateSmartAlerts({
        sessions,
        subjectStats,
        weeklyMinutes,
        weeklyGoalHours,
        streak,
        exams,
      }),
    [sessions, subjectStats, weeklyMinutes, weeklyGoalHours, streak, exams]
  );

  const existingSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      const key = s.subject.trim().toLowerCase();
      if (!map.has(key)) map.set(key, s.subject.trim());
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [sessions]);


  const handleNavigate = (section: NavSection) => {
    const wasNotes = activeSection === 'notes';
    setActiveSection(section);

    if (section === 'notes') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const scrollToTarget = () => {
      const el = document.getElementById(section);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    if (wasNotes) {
      window.setTimeout(scrollToTarget, 40);
    } else {
      scrollToTarget();
    }
  };

  const handleOpenNewSession = (subject?: string, minutes?: number) => {
    setEditingSession(null);
    setPrefillSubject(subject);
    setPrefillMinutes(minutes);
    setModalOpen(true);
  };

  const handleEditSession = (session: StudySession) => {
    setEditingSession(session);
    setPrefillSubject(undefined);
    setPrefillMinutes(undefined);
    setModalOpen(true);
  };

  const handleSaveSession = (data: {
    id?: string;
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceRating;
    notes?: string;
  }) => {
    if (data.id) {
      setSessions((prev) => {
        const updatedSession: StudySession = {
          id: data.id!,
          date: data.date,
          subject: data.subject,
          minutes: data.minutes,
          confidence: data.confidence,
          notes: data.notes,
          createdAt: prev.find((s) => s.id === data.id)?.createdAt ?? Date.now(),
        };
        const next = prev.map((item) => (item.id === data.id ? updatedSession : item));
        saveSessions(next);
        return next;
      });
    } else {
      const newEntry: StudySession = {
        id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: data.date,
        subject: data.subject,
        minutes: data.minutes,
        confidence: data.confidence,
        notes: data.notes,
        createdAt: Date.now(),
      };
      setSessions((prev) => {
        const next = [newEntry, ...prev];
        saveSessions(next);
        return next;
      });
    }
  };

  const handleDeleteSession = (id: string) => {
    const target = sessions.find((s) => s.id === id);
    if (target) {
      setDeletedBackup(target);
    }
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveSessions(next);
      return next;
    });
  };

  const handleUndoDelete = () => {
    if (!deletedBackup) return;
    const restored = deletedBackup;
    setSessions((prev) => {
      const next = [restored, ...prev];
      saveSessions(next);
      return next;
    });
    setDeletedBackup(null);
  };

  const handleUpdateWeeklyGoal = (hours: number) => {
    setWeeklyGoalHours(hours);
    saveWeeklyGoal(hours);
  };

  const handleSelectSubjectFilter = (subject: string) => {
    setFilters((prev) => ({
      ...prev,
      subject: prev.subject.toLowerCase() === subject.toLowerCase() ? 'ALL' : subject,
    }));
    handleNavigate('history');
  };

  const handleAddExam = (exam: Omit<ExamItem, 'id'>) => {
    const newExam: ExamItem = {
      ...exam,
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setExams((prev) => {
      const next = [...prev, newExam];
      saveExams(next);
      return next;
    });
  };

  const handleDeleteExam = (id: string) => {
    setExams((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveExams(next);
      return next;
    });
  };

  const handleAddFocusApp = (app: Omit<FocusApp, 'id'> & { id?: string }) => {
    const newId =
      app.id ?? `focus-app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newApp: FocusApp = {
      name: app.name,
      url: app.url,
      description: app.description,
      isDefault: app.isDefault,
      id: newId,
    };
    setFocusApps((prev) => {
      if (prev.some((existing) => existing.id === newId || existing.url === app.url)) {
        return prev;
      }
      const next = [...prev, newApp];
      saveFocusApps(next);
      return next;
    });
  };

  const handleDeleteFocusApp = (id: string) => {
    setFocusApps((prev) => {
      const next = prev.filter((app) => app.id !== id);
      saveFocusApps(next);
      return next;
    });
  };

  const handleUpdateFocusSettings = (patch: Partial<FocusSettings>) => {
    setFocusSettings((prev) => {
      const next = { ...prev, ...patch };
      saveFocusSettings(next);
      return next;
    });
  };

  const handleCreateNote = (
    color: StickyNoteColor = 'amber',
    mode: NoteMode = 'both'
  ): StickyNote => {
    const now = Date.now();
    const newNote: StickyNote = {
      id: `note-${now}-${Math.random().toString(36).slice(2, 6)}`,
      title: 'Quick Study Note',
      content: '',
      color,
      mode,
      pinned: false,
      strokes: [],
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => {
      const next = [newNote, ...prev];
      saveNotes(next);
      return next;
    });
    return newNote;
  };

  const handleUpdateNote = (
    id: string,
    patch: Partial<Omit<StickyNote, 'id' | 'createdAt'>>
  ) => {
    setNotes((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: Date.now() } : item
      );
      saveNotes(next);
      return next;
    });
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveNotes(next);
      return next;
    });
  };

  const handleEnterFocusMode = () => {
    setIsFocusMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (
      focusSettings.autoFullscreen &&
      typeof document !== 'undefined' &&
      !document.fullscreenElement &&
      document.documentElement.requestFullscreen
    ) {
      try {
        void document.documentElement.requestFullscreen().catch(() => {});
      } catch {
        // Fallback gracefully to full-viewport Focus Mode layout
      }
    }
  };

  const handleExitFocusMode = () => {
    setIsFocusMode(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        void document.exitFullscreen().catch(() => {});
      } catch {
        // Ignore
      }
    }
  };

  const handleResetSampleData = () => {
    const sampleSessions = createSampleSessions();
    const sampleExams = createSampleExams();

    saveSessions(sampleSessions);
    saveExams(sampleExams);
    saveWeeklyGoal(DEFAULT_WEEKLY_GOAL_HOURS);

    setSessions(sampleSessions);
    setExams(sampleExams);
    setWeeklyGoalHours(DEFAULT_WEEKLY_GOAL_HOURS);
    setFilters({
      searchQuery: '',
      subject: 'ALL',
      dateFrom: '',
      dateTo: '',
      windowScope: 'all',
    });
    setDeletedBackup(null);
  };

  return (
    <div className="relative min-h-screen bg-[#090E1A] text-slate-100">
      {/* Subtle deep atmospheric backdrop gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(56, 189, 248, 0.10), transparent 65%), radial-gradient(ellipse 60% 45% at 85% 90%, rgba(99, 102, 241, 0.07), transparent 60%)',
        }}
      />

      {/* Glowing cursor & falling light snowflakes */}
      <WinterAtmosphere
        snowEnabled={snowEnabled}
        cursorGlowEnabled={cursorGlowEnabled}
      />

      <div className="relative z-20 flex min-h-screen flex-col">
        {isFocusMode ? (
          <FocusModePage
            apps={focusApps}
            settings={focusSettings}
            notes={notes}
            existingSubjects={existingSubjects}
            onAddApp={handleAddFocusApp}
            onDeleteApp={handleDeleteFocusApp}
            onUpdateSettings={handleUpdateFocusSettings}
            onCreateNote={handleCreateNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            onExitFocusMode={handleExitFocusMode}
            onLogFocusSession={(subj, mins) => handleOpenNewSession(subj, mins)}
          />
        ) : (
          <>
            <Header
              activeSection={activeSection}
              onNavigate={handleNavigate}
              onOpenNewSession={() => handleOpenNewSession()}
            />

            {/* Mobile quick navigation strip (non-sticky so viewport stays clean on phones) */}
            <nav
              aria-label="Mobile sections"
              className="flex items-center gap-2 overflow-x-auto border-b border-slate-800/70 bg-slate-950/50 px-4 py-2.5 md:hidden"
            >
              {(
                [
                  ['overview', 'Overview'],
                  ['history', 'Session Log'],
                  ['timer', 'Focus Timer'],
                  ['exams', 'Exams'],
                  ['notes', 'Notes'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSection === id
                      ? 'bg-sky-400/15 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8">
              {activeSection === 'notes' ? (
                <StickyNotesBoard
                  notes={notes}
                  existingSubjects={existingSubjects}
                  onCreateNote={handleCreateNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              ) : (
                <>
                  <DashboardOverview
                    sessions={sessions}
                    subjectStats={subjectStats}
                    dailyActivity={dailyActivity}
                    weeklyGoalHours={weeklyGoalHours}
                    streak={streak}
                    alerts={alerts}
                    onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
                    onQuickLogSubject={(subj) => handleOpenNewSession(subj)}
                    onSelectSubjectFilter={handleSelectSubjectFilter}
                  />

                  <SessionHistory
                    sessions={sessions}
                    subjects={existingSubjects}
                    filters={filters}
                    onChangeFilters={setFilters}
                    onEditSession={handleEditSession}
                    onDeleteSession={handleDeleteSession}
                    onOpenNewSession={() => handleOpenNewSession()}
                    onResetSampleData={handleResetSampleData}
                  />

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-stretch">
                    <FocusTimer
                      existingSubjects={existingSubjects}
                      onLogCompletedTimer={(subj, mins) => handleOpenNewSession(subj, mins)}
                    />
                    <ExamCountdown
                      exams={exams}
                      existingSubjects={existingSubjects}
                      onAddExam={handleAddExam}
                      onDeleteExam={handleDeleteExam}
                      onQuickLogSubject={(subj) => handleOpenNewSession(subj)}
                    />
                  </div>

                  {/* Focus Mode Launcher at the end of the page */}
                  <section
                    aria-labelledby="focus-mode-cta-heading"
                    className="flex flex-col gap-4 rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 backdrop-blur-sm"
                  >
                    <div>
                      <h2
                        id="focus-mode-cta-heading"
                        className="font-display text-lg font-semibold text-slate-100"
                      >
                        Need a distraction-free environment?
                      </h2>
                      <p className="mt-1 text-xs sm:text-sm text-slate-400">
                        Enter fullscreen Focus Mode with notification restrictions, sprint & break reminders, your approved study apps, and quick notes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleEnterFocusMode}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-300 active:bg-sky-500 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                    >
                      <Compass className="h-4 w-4" aria-hidden="true" />
                      <span>Focus Mode</span>
                    </button>
                  </section>
                </>
              )}
            </main>

            <footer className="border-t border-slate-800/80 bg-[#090E1A]/80">
              <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p>
                  StudyLab · All study logs, targets, exam dates, and sticky notes are saved locally in your browser.
                </p>
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSnowEnabled((prev) => {
                        const next = !prev;
                        saveSnowEnabled(next);
                        return next;
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <Snowflake className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Snow: {snowEnabled ? 'On' : 'Off'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCursorGlowEnabled((prev) => {
                        const next = !prev;
                        saveCursorGlowEnabled(next);
                        return next;
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-slate-700 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <MousePointer className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Cursor Glow: {cursorGlowEnabled ? 'On' : 'Off'}</span>
                  </button>
                </div>
              </div>
            </footer>
          </>
        )}
      </div>

      {/* Add / Edit Study Session Modal */}
      <SessionFormModal
        isOpen={modalOpen}
        editingSession={editingSession}
        prefillSubject={prefillSubject}
        prefillMinutes={prefillMinutes}
        existingSubjects={existingSubjects}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveSession}
      />

      {/* Undo Delete Toast (suppressed in Focus Mode when notification restrictions are enabled) */}
      {deletedBackup && !(isFocusMode && focusSettings.restrictNotifications) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-xs text-slate-200 shadow-xl"
        >
          <span>
            Removed {deletedBackup.subject} ({deletedBackup.minutes}m)
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}
