import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Clock,
  Coffee,
  ExternalLink,
  Globe,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pause,
  Pencil,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import {
  FocusApp,
  FocusSettings,
  InstalledStudyApp,
  NoteMode,
  NoteStroke,
  StickyNote,
  StickyNoteColor,
} from '../types/study';
import { INSTALLED_STUDY_APPS_CATALOG } from '../utils/storage';
import { PRESET_SUBJECTS } from '../utils/studyCalculations';
import { StickyNoteCanvas } from './StickyNoteCanvas';

interface FocusModePageProps {
  apps: FocusApp[];
  settings: FocusSettings;
  notes: StickyNote[];
  existingSubjects: string[];
  onAddApp: (app: Omit<FocusApp, 'id'> & { id?: string }) => void;
  onDeleteApp: (id: string) => void;
  onUpdateSettings: (patch: Partial<FocusSettings>) => void;
  onCreateNote: (color?: StickyNoteColor, mode?: NoteMode) => StickyNote;
  onUpdateNote: (
    id: string,
    patch: Partial<Omit<StickyNote, 'id' | 'createdAt'>>
  ) => void;
  onDeleteNote: (id: string) => void;
  onExitFocusMode: () => void;
  onLogFocusSession: (subject: string, minutes: number) => void;
}

type SettingsTab = 'apps' | 'timer' | 'breaks';
type BreakPhase = 'focus' | 'prompt' | 'on_break' | 'refocus';

const NOTE_COLORS: {
  id: StickyNoteColor;
  label: string;
  dot: string;
  surface: string;
}[] = [
  {
    id: 'amber',
    label: 'Warm Amber',
    dot: 'bg-amber-400',
    surface: 'border-amber-400/25 bg-slate-900/85',
  },
  {
    id: 'sky',
    label: 'Winter Sky',
    dot: 'bg-sky-400',
    surface: 'border-sky-400/25 bg-slate-900/85',
  },
  {
    id: 'emerald',
    label: 'Mint',
    dot: 'bg-emerald-400',
    surface: 'border-emerald-400/25 bg-slate-900/85',
  },
  {
    id: 'rose',
    label: 'Coral',
    dot: 'bg-rose-400',
    surface: 'border-rose-400/25 bg-slate-900/85',
  },
  {
    id: 'slate',
    label: 'Slate',
    dot: 'bg-slate-400',
    surface: 'border-slate-700 bg-slate-900/85',
  },
];

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeAndValidateUrl(
  rawUrl: string
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Enter a website URL.' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalized: '',
        error: 'URL must start with https:// or http://.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalized: '',
        error: 'Enter a valid domain (e.g. khanacademy.org).',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, normalized: '', error: 'Enter a valid website URL.' };
  }
}

function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const embedMatch = url.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) return embedMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function playGentleChime(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25]; // C5 -> E5 soft chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.6);
    });
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

function sendBreakNotification(title: string, body: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore notification errors in restricted contexts
    }
  }
}

export function FocusModePage({
  apps,
  settings,
  notes,
  existingSubjects,
  onAddApp,
  onDeleteApp,
  onUpdateSettings,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  onExitFocusMode,
  onLogFocusSession,
}: FocusModePageProps) {
  const subjectOptions = useMemo(
    () => Array.from(new Set([...existingSubjects, ...PRESET_SUBJECTS])),
    [existingSubjects]
  );
  const [activeSubject, setActiveSubject] = useState(subjectOptions[0] || 'Science');

  // Timer & Break state
  const [totalFocusedSeconds, setTotalFocusedSeconds] = useState(0);
  const [countdownRemaining, setCountdownRemaining] = useState(
    () => settings.sprintMinutes * 60
  );
  const [timerRunning, setTimerRunning] = useState(true);
  const [sprintCompleted, setSprintCompleted] = useState(false);

  const [focusedSinceBreak, setFocusedSinceBreak] = useState(0);
  const [breakPhase, setBreakPhase] = useState<BreakPhase>('focus');
  const [breakRemaining, setBreakRemaining] = useState(
    () => settings.breakDurationMinutes * 60
  );

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [fullscreenNote, setFullscreenNote] = useState<string | null>(null);

  // Settings modal state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('apps');
  const [catalogSearch, setCatalogSearch] = useState('');

  // Custom app form state (used on page or inside settings)
  const [showAddForm, setShowAddForm] = useState(false);
  const [appName, setAppName] = useState('');
  const [appUrl, setAppUrl] = useState('');
  const [appDescription, setAppDescription] = useState('');
  const [formErrors, setFormErrors] = useState<{ name?: string; url?: string }>({});

  // Quick study launch tools inside Focus Mode
  const [googleQuery, setGoogleQuery] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [embeddedVideoId, setEmbeddedVideoId] = useState<string | null>(null);

  // Focus Notes state
  const sortedNotes = useMemo(
    () =>
      [...notes].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }),
    [notes]
  );
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    () => sortedNotes[0]?.id ?? null
  );
  const [noteSurfaceMode, setNoteSurfaceMode] = useState<'write' | 'sketch'>('write');
  const [sketchColor, setSketchColor] = useState('#7DD3FC');
  const [sketchTool, setSketchTool] = useState<'pen' | 'highlighter' | 'eraser' | 'line'>(
    'pen'
  );

  const activeNote = useMemo(
    () => sortedNotes.find((n) => n.id === selectedNoteId) ?? sortedNotes[0] ?? null,
    [sortedNotes, selectedNoteId]
  );

  useEffect(() => {
    if (!selectedNoteId && sortedNotes[0]) {
      setSelectedNoteId(sortedNotes[0].id);
    } else if (selectedNoteId && !notes.some((n) => n.id === selectedNoteId)) {
      setSelectedNoteId(sortedNotes[0]?.id ?? null);
    }
  }, [notes, selectedNoteId, sortedNotes]);

  // Sync fullscreenchange events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) setFullscreenNote(null);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Close settings modal on Escape
  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen]);

  // Keep countdown target synced if user updates sprintMinutes while sprint hasn't started or finished
  const prevSprintMinutesRef = useRef(settings.sprintMinutes);
  useEffect(() => {
    if (prevSprintMinutesRef.current !== settings.sprintMinutes) {
      prevSprintMinutesRef.current = settings.sprintMinutes;
      setCountdownRemaining(settings.sprintMinutes * 60);
      setSprintCompleted(false);
    }
  }, [settings.sprintMinutes]);

  // Main Focus & Break Timer Tick
  useEffect(() => {
    if (breakPhase === 'on_break') {
      const id = window.setInterval(() => {
        setBreakRemaining((prev) => {
          if (prev <= 1) {
            playGentleChime(settings.soundEnabled);
            sendBreakNotification(
              'Break complete — time to refocus',
              `Ready to jump back into ${activeSubject}?`,
              settings.browserBreakAlerts
            );
            setBreakPhase('refocus');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }

    if (!timerRunning || breakPhase !== 'focus') return;

    const id = window.setInterval(() => {
      setTotalFocusedSeconds((prev) => prev + 1);

      if (settings.timerMode === 'countdown') {
        setCountdownRemaining((prev) => {
          if (prev <= 1) {
            setTimerRunning(false);
            setSprintCompleted(true);
            playGentleChime(settings.soundEnabled);
            sendBreakNotification(
              'Focus sprint complete',
              `Nice work on ${activeSubject}!`,
              settings.browserBreakAlerts
            );
            return 0;
          }
          return prev - 1;
        });
      }

      if (settings.breakReminderEnabled) {
        setFocusedSinceBreak((prev) => {
          const next = prev + 1;
          if (next >= settings.breakIntervalMinutes * 60) {
            setTimerRunning(false);
            setBreakRemaining(settings.breakDurationMinutes * 60);
            setBreakPhase('prompt');
            playGentleChime(settings.soundEnabled);
            sendBreakNotification(
              'Time to take a break',
              `You have focused for ${settings.breakIntervalMinutes} minutes. Step back for ${settings.breakDurationMinutes} minutes, then refocus.`,
              settings.browserBreakAlerts
            );
            return 0;
          }
          return next;
        });
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [
    activeSubject,
    breakPhase,
    settings.breakDurationMinutes,
    settings.breakIntervalMinutes,
    settings.breakReminderEnabled,
    settings.browserBreakAlerts,
    settings.soundEnabled,
    settings.timerMode,
    timerRunning,
  ]);

  const handleToggleFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    setFullscreenNote(null);

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore exit error
      }
      return;
    }

    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setFullscreenNote(
          'Browser fullscreen is unavailable here — full-viewport Focus Mode remains active.'
        );
      }
    } catch {
      setFullscreenNote(
        'Embedded preview blocked browser fullscreen. Open directly on Netlify or press F11 for full screen.'
      );
    }
  }, []);

  const handleResetTimer = () => {
    if (settings.timerMode === 'countdown') {
      setCountdownRemaining(settings.sprintMinutes * 60);
      setSprintCompleted(false);
    } else {
      setTotalFocusedSeconds(0);
    }
    setFocusedSinceBreak(0);
  };

  const handleStartBreak = () => {
    setBreakRemaining(settings.breakDurationMinutes * 60);
    setBreakPhase('on_break');
    setTimerRunning(false);
  };

  const handleSnoozeBreak = () => {
    setFocusedSinceBreak(Math.max(0, (settings.breakIntervalMinutes - 5) * 60));
    setBreakPhase('focus');
    setTimerRunning(true);
  };

  const handleResumeRefocus = () => {
    setBreakPhase('focus');
    setFocusedSinceBreak(0);
    if (settings.timerMode === 'countdown' && countdownRemaining === 0) {
      setCountdownRemaining(settings.sprintMinutes * 60);
      setSprintCompleted(false);
    }
    setTimerRunning(true);
  };

  const handleEnableBrowserBreakAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (settings.browserBreakAlerts) {
      onUpdateSettings({ browserBreakAlerts: false });
      return;
    }
    if (Notification.permission === 'granted') {
      onUpdateSettings({ browserBreakAlerts: true });
      return;
    }
    if (Notification.permission === 'denied') {
      onUpdateSettings({ browserBreakAlerts: false });
      return;
    }
    try {
      const result = await Notification.requestPermission();
      onUpdateSettings({ browserBreakAlerts: result === 'granted' });
    } catch {
      onUpdateSettings({ browserBreakAlerts: false });
    }
  };

  const handleAddAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; url?: string } = {};

    const trimmedName = appName.trim();
    if (!trimmedName) {
      errors.name = 'App name is required.';
    } else if (trimmedName.length > 40) {
      errors.name = 'App name must be 40 characters or fewer.';
    }

    const urlCheck = normalizeAndValidateUrl(appUrl);
    if (!urlCheck.valid) {
      errors.url = urlCheck.error;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    onAddApp({
      name: trimmedName,
      url: urlCheck.normalized,
      description: appDescription.trim() || undefined,
      isDefault: false,
    });

    setAppName('');
    setAppUrl('');
    setAppDescription('');
    setFormErrors({});
    setShowAddForm(false);
  };

  const isCatalogAppAdded = (preset: InstalledStudyApp): FocusApp | undefined => {
    const presetHost = getHostname(preset.url);
    return apps.find(
      (a) => a.id === preset.id || getHostname(a.url) === presetHost
    );
  };

  const handleToggleCatalogApp = (preset: InstalledStudyApp) => {
    const existing = isCatalogAppAdded(preset);
    if (existing) {
      onDeleteApp(existing.id);
    } else {
      onAddApp({
        id: preset.id,
        name: preset.name,
        url: preset.url,
        description: preset.description,
        isDefault: preset.id === 'default-youtube' || preset.id === 'default-google',
      });
    }
  };

  const handleCreateFocusNote = () => {
    const created = onCreateNote('sky', 'both');
    onUpdateNote(created.id, {
      title: `${activeSubject} Focus Note`,
      subject: activeSubject,
    });
    setSelectedNoteId(created.id);
    setNoteSurfaceMode('write');
  };

  const handleYouTubeAction = (e: React.FormEvent) => {
    e.preventDefault();
    const videoId = extractYouTubeVideoId(youtubeInput);
    if (videoId) {
      setEmbeddedVideoId(videoId);
    }
  };

  const youtubeSearchUrl = youtubeInput.trim()
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeInput.trim())}`
    : 'https://www.youtube.com';

  const googleSearchUrl = googleQuery.trim()
    ? `https://www.google.com/search?q=${encodeURIComponent(googleQuery.trim())}`
    : 'https://www.google.com';

  const displayedClock =
    settings.timerMode === 'countdown'
      ? formatDuration(countdownRemaining)
      : formatDuration(totalFocusedSeconds);

  const loggableMinutes = Math.max(1, Math.round(totalFocusedSeconds / 60));
  const secondsUntilNextBreak = Math.max(
    0,
    settings.breakIntervalMinutes * 60 - focusedSinceBreak
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return INSTALLED_STUDY_APPS_CATALOG;
    return INSTALLED_STUDY_APPS_CATALOG.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [catalogSearch]);

  const activeNoteColorStyle =
    NOTE_COLORS.find((c) => c.id === activeNote?.color) ?? NOTE_COLORS[1];

  const notificationPermission =
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported';

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#090E1A]/95">
      {/* Clean Distraction-Free Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090E1A]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onExitFocusMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit Focus</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsTab('timer');
                setSettingsOpen(true);
              }}
              title={
                settings.restrictNotifications
                  ? 'Do Not Disturb active: non-focus notifications suppressed'
                  : 'Notification restrictions paused'
              }
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                settings.restrictNotifications
                  ? 'border-sky-400/30 bg-sky-400/10 text-sky-300 hover:bg-sky-400/15'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {settings.restrictNotifications ? (
                <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="sm:hidden">
                {settings.restrictNotifications ? 'DND' : 'Alerts'}
              </span>
              <span className="hidden sm:inline">
                {settings.restrictNotifications ? 'Notifications Restricted' : 'Alerts Open'}
              </span>
            </button>
          </div>

          {/* Center Focus Timer */}
          <div className="flex items-center gap-2 font-mono text-xs sm:text-sm tabular-nums">
            <span className="text-slate-400 hidden md:inline">
              {settings.timerMode === 'countdown' ? 'Sprint' : 'Focus'}
            </span>
            <span className="rounded-md border border-slate-800 bg-slate-950/90 px-2.5 py-1 font-semibold text-sky-300">
              {displayedClock}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((prev) => !prev)}
              disabled={breakPhase !== 'focus'}
              aria-label={timerRunning ? 'Pause focus timer' : 'Resume focus timer'}
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 hover:text-sky-300 disabled:opacity-40 cursor-pointer"
            >
              {timerRunning ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleResetTimer}
              aria-label="Reset focus timer"
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 hover:text-slate-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {settings.breakReminderEnabled && breakPhase === 'focus' && (
              <span className="hidden lg:inline text-xs text-slate-400 pl-1">
                Break in {Math.ceil(secondsUntilNextBreak / 60)}m
              </span>
            )}
          </div>

          {/* Right Controls: Log, Fullscreen, Settings */}
          <div className="flex items-center gap-2">
            {totalFocusedSeconds >= 60 && (
              <button
                type="button"
                onClick={() => onLogFocusSession(activeSubject, loggableMinutes)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log {loggableMinutes}m</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/90 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-sky-400/60 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>App Settings</span>
            </button>
          </div>
        </div>

        {fullscreenNote && (
          <div className="border-t border-slate-800/80 bg-slate-900/90 px-4 py-2 text-center text-xs text-slate-300">
            {fullscreenNote}{' '}
            <button
              type="button"
              onClick={() => setFullscreenNote(null)}
              className="ml-2 font-medium text-sky-300 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Heading & Active Subject */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]">
              Focus Mode
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">
              {settings.restrictNotifications
                ? 'Do Not Disturb active · Distracting alerts silenced'
                : 'Custom study workspace'}
              {settings.breakReminderEnabled
                ? ` · Break reminder every ${settings.breakIntervalMinutes}m`
                : ''}
              {' · '}
              {apps.length} {apps.length === 1 ? 'app' : 'apps'} allowed
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="focus-mode-subject" className="text-xs text-slate-400 whitespace-nowrap">
              Studying:
            </label>
            <select
              id="focus-mode-subject"
              value={activeSubject}
              onChange={(e) => setActiveSubject(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {subjectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Break / Refocus Banner */}
        {breakPhase !== 'focus' && (
          <section
            aria-live="polite"
            className="rounded-xl border border-sky-400/40 bg-slate-900/90 p-5 shadow-lg backdrop-blur-sm"
          >
            {breakPhase === 'prompt' && (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-400/30 bg-sky-400/15 text-sky-300 shrink-0">
                    <Coffee className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-100">
                      Time to take a {settings.breakDurationMinutes}-minute break
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300">
                      You have focused for {settings.breakIntervalMinutes} minutes. Step away from the screen, stretch, or hydrate before refocusing.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleStartBreak}
                    className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    Start {settings.breakDurationMinutes}m Break
                  </button>
                  <button
                    type="button"
                    onClick={handleSnoozeBreak}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 cursor-pointer whitespace-nowrap"
                  >
                    Snooze 5m
                  </button>
                  <button
                    type="button"
                    onClick={handleResumeRefocus}
                    className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    Skip & Refocus
                  </button>
                </div>
              </div>
            )}

            {breakPhase === 'on_break' && (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-400/15 text-emerald-300 shrink-0">
                    <Coffee className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-100">
                      Break in progress ·{' '}
                      <span className="font-mono text-emerald-300 tabular-nums">
                        {formatDuration(breakRemaining)}
                      </span>
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Focus timer paused. We will chime when it is time to refocus.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResumeRefocus}
                  className="rounded-lg border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-400/25 cursor-pointer whitespace-nowrap shrink-0"
                >
                  End Break & Refocus
                </button>
              </div>
            )}

            {breakPhase === 'refocus' && (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/15 text-amber-300 shrink-0">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-base font-semibold text-slate-100">
                      Break complete — time to refocus
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                      Ready to continue your {activeSubject} session?
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResumeRefocus}
                  className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Resume Focus
                </button>
              </div>
            )}
          </section>
        )}

        {/* Sprint Complete Banner */}
        {sprintCompleted && breakPhase === 'focus' && (
          <section
            aria-live="polite"
            className="flex flex-col gap-3 rounded-xl border border-emerald-400/35 bg-slate-900/90 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                {settings.sprintMinutes}-minute sprint complete
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                Log your {activeSubject} session or take a quick break before starting the next sprint.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onLogFocusSession(activeSubject, loggableMinutes)}
                className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap"
              >
                Log {loggableMinutes}m
              </button>
              <button
                type="button"
                onClick={() => {
                  setSprintCompleted(false);
                  handleStartBreak();
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 cursor-pointer whitespace-nowrap"
              >
                Take {settings.breakDurationMinutes}m Break
              </button>
              <button
                type="button"
                onClick={() => {
                  setSprintCompleted(false);
                  setCountdownRemaining(settings.sprintMinutes * 60);
                  setTimerRunning(true);
                }}
                className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 cursor-pointer whitespace-nowrap"
              >
                New Sprint
              </button>
            </div>
          </section>
        )}

        {/* Main 2-Column Focus Workspace: Allowed Apps + Focus Notes */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Allowed Study Apps & Video Player */}
          <div className="lg:col-span-7 space-y-6">
            <section aria-labelledby="allowed-apps-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2
                    id="allowed-apps-heading"
                    className="font-display text-lg font-semibold text-slate-100"
                  >
                    Allowed Study Apps
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    {apps.length} {apps.length === 1 ? 'app' : 'apps'} in your focus list
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsTab('apps');
                      setSettingsOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <AppWindow className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>App Library</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm((prev) => !prev);
                      setFormErrors({});
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{showAddForm ? 'Cancel' : 'Custom URL'}</span>
                  </button>
                </div>
              </div>

              {/* Add Custom App Form */}
              {showAddForm && (
                <form
                  onSubmit={handleAddAppSubmit}
                  noValidate
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 space-y-4 backdrop-blur-sm"
                >
                  <div>
                    <h3 className="font-display text-sm font-semibold text-slate-100">
                      Add Custom App URL
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Or pick from pre-built study apps inside App Settings → Focus Apps.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="focus-app-name"
                        className="block text-xs font-medium text-slate-300"
                      >
                        App Name
                      </label>
                      <input
                        id="focus-app-name"
                        type="text"
                        maxLength={40}
                        placeholder="e.g. Khan Academy"
                        value={appName}
                        onChange={(e) => {
                          setAppName(e.target.value);
                          if (formErrors.name)
                            setFormErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                      />
                      {formErrors.name && (
                        <p className="mt-1 text-xs text-rose-400" role="alert">
                          {formErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="focus-app-url"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Website URL
                      </label>
                      <input
                        id="focus-app-url"
                        type="url"
                        placeholder="e.g. https://www.khanacademy.org"
                        value={appUrl}
                        onChange={(e) => {
                          setAppUrl(e.target.value);
                          if (formErrors.url)
                            setFormErrors((prev) => ({ ...prev, url: undefined }));
                        }}
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                      />
                      {formErrors.url && (
                        <p className="mt-1 text-xs text-rose-400" role="alert">
                          {formErrors.url}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="focus-app-desc"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Study purpose <span className="text-slate-500">(optional)</span>
                    </label>
                    <input
                      id="focus-app-desc"
                      type="text"
                      maxLength={80}
                      placeholder="e.g. Practice exercises and step-by-step hints"
                      value={appDescription}
                      onChange={(e) => setAppDescription(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="rounded-lg border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
                    >
                      Add to Focus List
                    </button>
                  </div>
                </form>
              )}

              {/* Apps Grid or Empty State */}
              {apps.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center">
                  <p className="font-display text-base font-semibold text-slate-200">
                    No apps in your Focus List
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Open the App Library to pick from study tools or add a custom website.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsTab('apps');
                      setSettingsOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
                  >
                    <AppWindow className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Browse App Library</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {apps.map((app) => {
                    const isYouTube =
                      app.id === 'default-youtube' ||
                      getHostname(app.url).includes('youtube.com');
                    const isGoogle =
                      app.id === 'default-google' ||
                      getHostname(app.url).includes('google.com');

                    return (
                      <div
                        key={app.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-900/75 p-4.5 backdrop-blur-sm"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-950 text-sky-300 shrink-0">
                                {isYouTube ? (
                                  <Youtube
                                    className="h-4.5 w-4.5 text-rose-400"
                                    aria-hidden="true"
                                  />
                                ) : isGoogle ? (
                                  <Search
                                    className="h-4.5 w-4.5 text-sky-300"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Globe
                                    className="h-4.5 w-4.5 text-sky-300"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-display text-sm font-semibold text-slate-100 truncate">
                                  {app.name}
                                </h3>
                                <p className="font-mono text-[11px] text-slate-400 truncate">
                                  {getHostname(app.url)}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onDeleteApp(app.id)}
                              aria-label={`Remove ${app.name} from focus mode`}
                              title={`Remove ${app.name}`}
                              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          {app.description && (
                            <p className="mt-2.5 text-xs text-slate-400 leading-relaxed">
                              {app.description}
                            </p>
                          )}

                          {/* Built-in study launch inputs for YouTube and Google */}
                          {isYouTube && (
                            <form onSubmit={handleYouTubeAction} className="mt-3.5 space-y-2">
                              <label htmlFor="yt-study-input" className="sr-only">
                                Search YouTube or paste lecture video URL
                              </label>
                              <div className="flex gap-1.5">
                                <input
                                  id="yt-study-input"
                                  type="text"
                                  placeholder="Video URL or topic..."
                                  value={youtubeInput}
                                  onChange={(e) => setYoutubeInput(e.target.value)}
                                  className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                                />
                                {extractYouTubeVideoId(youtubeInput) ? (
                                  <button
                                    type="submit"
                                    className="rounded-lg border border-sky-400/50 bg-sky-400/15 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-400/25 cursor-pointer whitespace-nowrap"
                                  >
                                    Watch
                                  </button>
                                ) : (
                                  <a
                                    href={youtubeSearchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-300 whitespace-nowrap"
                                  >
                                    <span>Search</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </form>
                          )}

                          {isGoogle && (
                            <div className="mt-3.5 flex gap-1.5">
                              <label htmlFor="google-study-input" className="sr-only">
                                Search Google for study topic
                              </label>
                              <input
                                id="google-study-input"
                                type="text"
                                placeholder="Search study topic..."
                                value={googleQuery}
                                onChange={(e) => setGoogleQuery(e.target.value)}
                                className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                              />
                              <a
                                href={googleSearchUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-300 whitespace-nowrap"
                              >
                                <span>Search</span>
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 border-t border-slate-800/70 pt-3 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500">
                            Allowed in focus
                          </span>
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/90 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-sky-400 hover:text-slate-950 whitespace-nowrap"
                          >
                            <span>Open</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Distraction-free Embedded YouTube Lecture Player */}
            {embeddedVideoId && (
              <section
                aria-labelledby="embedded-lecture-heading"
                className="rounded-xl border border-slate-800/90 bg-slate-900/75 p-5 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h2
                    id="embedded-lecture-heading"
                    className="font-display text-base font-semibold text-slate-100"
                  >
                    Study Video Player
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEmbeddedVideoId(null)}
                    className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Close player
                  </button>
                </div>
                <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-800 bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${embeddedVideoId}?rel=0`}
                    title="Study lecture video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              </section>
            )}
          </div>

          {/* Right Column: In-Focus Notes Workspace */}
          <aside
            aria-labelledby="focus-notes-heading"
            className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-slate-900/75 p-5 backdrop-blur-sm space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-4.5 w-4.5 text-sky-300" aria-hidden="true" />
                <div>
                  <h2
                    id="focus-notes-heading"
                    className="font-display text-base font-semibold text-slate-100"
                  >
                    Focus Notes
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Saved locally and synced with your Notes tab
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateFocusNote}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-400/15 border border-sky-400/35 px-2.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/25 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Note</span>
              </button>
            </div>

            {/* Note Selector */}
            {sortedNotes.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="focus-note-select" className="sr-only">
                  Select active note
                </label>
                <select
                  id="focus-note-select"
                  value={activeNote?.id ?? ''}
                  onChange={(e) => setSelectedNoteId(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  {sortedNotes.map((note) => (
                    <option key={note.id} value={note.id}>
                      {note.pinned ? '★ ' : ''}
                      {note.title.trim() || 'Untitled Note'}
                      {note.subject ? ` (${note.subject})` : ''}
                    </option>
                  ))}
                </select>

                <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setNoteSurfaceMode('write')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      noteSurfaceMode === 'write'
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteSurfaceMode('sketch')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      noteSurfaceMode === 'sketch'
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Sketch</span>
                  </button>
                </div>
              </div>
            )}

            {activeNote ? (
              <div
                className={`rounded-xl border p-4 space-y-3 ${activeNoteColorStyle.surface}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    aria-label="Note title"
                    value={activeNote.title}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, { title: e.target.value })
                    }
                    placeholder="Note title..."
                    className="min-w-0 flex-1 bg-transparent font-display text-sm font-semibold text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNote(activeNote.id, { pinned: !activeNote.pinned })
                      }
                      aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                      className={`rounded-md p-1.5 cursor-pointer ${
                        activeNote.pinned
                          ? 'text-amber-300 bg-amber-400/15'
                          : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(activeNote.id)}
                      aria-label="Delete note"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Subject & Color Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label="Note subject"
                    value={activeNote.subject ?? ''}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, {
                        subject: e.target.value || undefined,
                      })
                    }
                    className="rounded-md border border-slate-800 bg-slate-950/90 px-2 py-1 text-[11px] text-slate-300 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="">General Note</option>
                    {subjectOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5" role="group" aria-label="Note color">
                    {NOTE_COLORS.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => onUpdateNote(activeNote.id, { color: col.id })}
                        aria-label={col.label}
                        className={`h-3.5 w-3.5 rounded-full ${col.dot} cursor-pointer transition-transform ${
                          activeNote.color === col.id
                            ? 'ring-2 ring-white/80 scale-110'
                            : 'opacity-50 hover:opacity-90'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {noteSurfaceMode === 'write' ? (
                  <textarea
                    aria-label="Focus mode note content"
                    value={activeNote.content}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, { content: e.target.value })
                    }
                    placeholder="Write study notes, key formulas, timestamps, or questions to review..."
                    className="min-h-[270px] w-full resize-y rounded-lg border border-slate-800/80 bg-slate-950/75 p-3 text-xs sm:text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {(['pen', 'highlighter', 'line', 'eraser'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setSketchTool(t)}
                            className={`rounded-md px-2 py-1 text-[11px] capitalize cursor-pointer ${
                              sketchTool === t
                                ? 'bg-sky-400/20 text-sky-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {['#7DD3FC', '#FBBF24', '#34D399', '#FB7185', '#F8FAFC'].map(
                          (ink) => (
                            <button
                              key={ink}
                              type="button"
                              onClick={() => {
                                setSketchColor(ink);
                                if (sketchTool === 'eraser') setSketchTool('pen');
                              }}
                              aria-label={`Ink color ${ink}`}
                              className={`h-3.5 w-3.5 rounded-full cursor-pointer ${
                                sketchColor === ink && sketchTool !== 'eraser'
                                  ? 'ring-2 ring-white/80'
                                  : 'opacity-65'
                              }`}
                              style={{ backgroundColor: ink }}
                            />
                          )
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateNote(activeNote.id, {
                              strokes: activeNote.strokes.slice(0, -1),
                            })
                          }
                          disabled={activeNote.strokes.length === 0}
                          className="ml-1 rounded-md border border-slate-800 px-2 py-0.5 text-[11px] text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                        >
                          Undo
                        </button>
                      </div>
                    </div>

                    <StickyNoteCanvas
                      strokes={activeNote.strokes}
                      onChangeStrokes={(nextStrokes: NoteStroke[]) =>
                        onUpdateNote(activeNote.id, {
                          strokes: nextStrokes,
                          mode: 'both',
                        })
                      }
                      inkColor={sketchColor}
                      strokeWidth={2.5}
                      tool={sketchTool}
                      className="h-[240px] w-full rounded-lg border border-slate-800 bg-slate-950/90"
                      ariaLabel="Focus mode sketch canvas"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>{activeNote.content.length} chars</span>
                  <span>Auto-saved</span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-6 text-center">
                <p className="text-xs text-slate-400">
                  Capture formulas or lecture takeaways without leaving Focus Mode.
                </p>
                <button
                  type="button"
                  onClick={handleCreateFocusNote}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Create Focus Note</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Focus Mode App Settings Modal */}
      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="focus-settings-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSettingsOpen(false);
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0F172A] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Settings className="h-5 w-5 text-sky-300" aria-hidden="true" />
                <div>
                  <h2
                    id="focus-settings-title"
                    className="font-display text-base font-semibold text-slate-100"
                  >
                    Focus Mode Settings
                  </h2>
                  <p className="text-xs text-slate-400">
                    Manage allowed apps, fullscreen & timer behavior, and break reminders.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center gap-1 border-b border-slate-800 bg-slate-950/50 px-5 py-2 overflow-x-auto">
              {(
                [
                  { id: 'apps', label: 'Focus Apps', icon: AppWindow },
                  { id: 'timer', label: 'Screen, Timer & DND', icon: Clock },
                  { id: 'breaks', label: 'Break & Refocus', icon: Coffee },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSettingsTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    settingsTab === id
                      ? 'bg-sky-400/15 text-sky-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {settingsTab === 'apps' && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-100">
                        Available Study Apps Directory
                      </h3>
                      <p className="text-xs text-slate-400">
                        Add or remove apps from your active Focus Mode list.
                      </p>
                    </div>
                    <div className="relative sm:w-56">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        placeholder="Filter apps..."
                        value={catalogSearch}
                        onChange={(e) => setCatalogSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredCatalog.map((preset) => {
                      const activeMatch = isCatalogAppAdded(preset);
                      const added = Boolean(activeMatch);
                      return (
                        <div
                          key={preset.id}
                          className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                            added
                              ? 'border-sky-400/40 bg-sky-400/5'
                              : 'border-slate-800 bg-slate-950/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display text-sm font-semibold text-slate-100 truncate">
                                {preset.name}
                              </span>
                              <span className="text-[11px] text-slate-500 truncate">
                                · {preset.category}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                              {preset.description}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleCatalogApp(preset)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              added
                                ? 'border border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                            }`}
                          >
                            {added ? 'Remove' : 'Add'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Custom Added Apps section inside Settings */}
                  {apps.some(
                    (a) =>
                      !INSTALLED_STUDY_APPS_CATALOG.some(
                        (c) => c.id === a.id || getHostname(c.url) === getHostname(a.url)
                      )
                  ) && (
                    <div className="border-t border-slate-800 pt-4 space-y-2.5">
                      <h4 className="text-xs font-semibold text-slate-300">
                        Custom Added Apps
                      </h4>
                      <div className="space-y-2">
                        {apps
                          .filter(
                            (a) =>
                              !INSTALLED_STUDY_APPS_CATALOG.some(
                                (c) =>
                                  c.id === a.id ||
                                  getHostname(c.url) === getHostname(a.url)
                              )
                          )
                          .map((customApp) => (
                            <div
                              key={customApp.id}
                              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-100 truncate">
                                  {customApp.name}
                                </p>
                                <p className="font-mono text-[11px] text-slate-400 truncate">
                                  {customApp.url}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDeleteApp(customApp.id)}
                                className="rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer shrink-0"
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {settingsTab === 'timer' && (
                <div className="space-y-5">
                  {/* Fullscreen Setting */}
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        Auto-enter Full Screen
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Automatically switch into browser full-screen mode when launching Focus Mode.
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleToggleFullscreen()}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-sky-300 hover:border-sky-400/50 cursor-pointer"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isFullscreen ? 'Exit Full Screen Now' : 'Enter Full Screen Now'}
                        </span>
                      </button>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.autoFullscreen}
                      onClick={() =>
                        onUpdateSettings({ autoFullscreen: !settings.autoFullscreen })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                        settings.autoFullscreen
                          ? 'border-sky-400 bg-sky-400'
                          : 'border-slate-700 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition-transform ${
                          settings.autoFullscreen ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Notification Restrictions Setting */}
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        Restrict Notifications (Do Not Disturb)
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Silences non-essential alerts, banners, and dashboard popups inside StudyLab on desktop and mobile. To mute notifications from other phone apps, also enable your device&apos;s Do Not Disturb mode.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.restrictNotifications}
                      onClick={() =>
                        onUpdateSettings({
                          restrictNotifications: !settings.restrictNotifications,
                        })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                        settings.restrictNotifications
                          ? 'border-sky-400 bg-sky-400'
                          : 'border-slate-700 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition-transform ${
                          settings.restrictNotifications
                            ? 'translate-x-5'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Focus Timer Mode & Sprint Length */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">
                          Focus Timer Mode
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Count down a dedicated sprint or track open-ended study time.
                        </p>
                      </div>

                      <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
                        {(
                          [
                            ['countdown', 'Countdown'],
                            ['stopwatch', 'Stopwatch'],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => onUpdateSettings({ timerMode: mode })}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                              settings.timerMode === mode
                                ? 'bg-sky-400/20 text-sky-300'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {settings.timerMode === 'countdown' && (
                      <div className="space-y-2">
                        <span className="block text-xs font-medium text-slate-300">
                          Sprint Duration (minutes)
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {[15, 25, 45, 60, 90].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => onUpdateSettings({ sprintMinutes: m })}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-mono cursor-pointer ${
                                settings.sprintMinutes === m
                                  ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              {m}m
                            </button>
                          ))}
                          <input
                            type="number"
                            min={5}
                            max={180}
                            aria-label="Custom sprint duration in minutes"
                            value={settings.sprintMinutes}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val)) {
                                onUpdateSettings({
                                  sprintMinutes: Math.min(180, Math.max(5, Math.round(val))),
                                });
                              }
                            }}
                            className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sound Chime Toggle */}
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div className="flex items-start gap-2.5">
                      {settings.soundEnabled ? (
                        <Volume2
                          className="mt-0.5 h-4 w-4 text-sky-300 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <VolumeX
                          className="mt-0.5 h-4 w-4 text-slate-500 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">
                          Gentle Audio Chime
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Play a soft chime when sprints end or break reminders trigger.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.soundEnabled}
                      onClick={() =>
                        onUpdateSettings({ soundEnabled: !settings.soundEnabled })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                        settings.soundEnabled
                          ? 'border-sky-400 bg-sky-400'
                          : 'border-slate-700 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition-transform ${
                          settings.soundEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {settingsTab === 'breaks' && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        Break & Refocus Reminders
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        Get a calm prompt to rest at regular intervals, followed by a refocus cue when break time ends.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.breakReminderEnabled}
                      onClick={() =>
                        onUpdateSettings({
                          breakReminderEnabled: !settings.breakReminderEnabled,
                        })
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                        settings.breakReminderEnabled
                          ? 'border-sky-400 bg-sky-400'
                          : 'border-slate-700 bg-slate-800'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-slate-950 transition-transform ${
                          settings.breakReminderEnabled
                            ? 'translate-x-5'
                            : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {settings.breakReminderEnabled && (
                    <>
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
                        <div className="space-y-2">
                          <label
                            htmlFor="break-interval-input"
                            className="block text-xs font-medium text-slate-300"
                          >
                            Remind me to take a break every (minutes)
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            {[15, 25, 30, 45, 60].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({ breakIntervalMinutes: m })
                                }
                                className={`rounded-lg border px-3 py-1.5 text-xs font-mono cursor-pointer ${
                                  settings.breakIntervalMinutes === m
                                    ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                {m}m
                              </button>
                            ))}
                            <input
                              id="break-interval-input"
                              type="number"
                              min={5}
                              max={120}
                              value={settings.breakIntervalMinutes}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (Number.isFinite(val)) {
                                  onUpdateSettings({
                                    breakIntervalMinutes: Math.min(
                                      120,
                                      Math.max(5, Math.round(val))
                                    ),
                                  });
                                }
                              }}
                              className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label
                            htmlFor="break-duration-input"
                            className="block text-xs font-medium text-slate-300"
                          >
                            Break duration before refocus prompt (minutes)
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            {[3, 5, 10, 15].map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  onUpdateSettings({ breakDurationMinutes: m })
                                }
                                className={`rounded-lg border px-3 py-1.5 text-xs font-mono cursor-pointer ${
                                  settings.breakDurationMinutes === m
                                    ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                                }`}
                              >
                                {m}m
                              </button>
                            ))}
                            <input
                              id="break-duration-input"
                              type="number"
                              min={1}
                              max={30}
                              value={settings.breakDurationMinutes}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (Number.isFinite(val)) {
                                  onUpdateSettings({
                                    breakDurationMinutes: Math.min(
                                      30,
                                      Math.max(1, Math.round(val))
                                    ),
                                  });
                                }
                              }}
                              className="w-20 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-100">
                            Desktop Break & Refocus Alerts
                          </h3>
                          <p className="mt-1 text-xs text-slate-400">
                            Allow browser notifications strictly for break and refocus cues while using allowed external study tabs.
                            {notificationPermission === 'denied' &&
                              ' (Browser blocked notifications — in-app Focus prompts remain active.)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleEnableBrowserBreakAlerts()}
                          disabled={notificationPermission === 'unsupported'}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                            settings.browserBreakAlerts &&
                            notificationPermission === 'granted'
                              ? 'border border-sky-400/40 bg-sky-400/15 text-sky-300'
                              : 'border border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/50'
                          }`}
                        >
                          {settings.browserBreakAlerts &&
                          notificationPermission === 'granted'
                            ? 'Enabled'
                            : 'Allow Alerts'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-3">
                        <span className="text-xs text-slate-300">
                          Preview the break & refocus prompt right now
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setBreakRemaining(settings.breakDurationMinutes * 60);
                            setBreakPhase('prompt');
                            setTimerRunning(false);
                            playGentleChime(settings.soundEnabled);
                            setSettingsOpen(false);
                          }}
                          className="rounded-lg border border-sky-400/40 bg-sky-400/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-400/25 cursor-pointer whitespace-nowrap"
                        >
                          Test Break Prompt
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-5 py-3.5">
              <span className="text-xs text-slate-400">
                Preferences are saved automatically in your browser.
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-lg bg-sky-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
