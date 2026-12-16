import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { playGentleChime } from '../utils/sound';
import { PRESET_SUBJECTS } from '../utils/studyCalculations';

interface FocusTimerProps {
  existingSubjects: string[];
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onLogCompletedTimer: (subject: string, minutes: number) => void;
}

const TIMER_PRESETS = [25, 45, 60];

export function FocusTimer({
  existingSubjects,
  soundEnabled = true,
  onToggleSound,
  onLogCompletedTimer,
}: FocusTimerProps) {
  const subjectOptions = Array.from(
    new Set([...existingSubjects, ...PRESET_SUBJECTS])
  );
  const [selectedSubject, setSelectedSubject] = useState(
    subjectOptions[0] || 'Science'
  );
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [secondsRemaining, setSecondsRemaining] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isFullscreenOverlay, setIsFullscreenOverlay] = useState(false);
  const prevSecondsRemainingRef = useRef(secondsRemaining);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (prevSecondsRemainingRef.current > 0 && secondsRemaining === 0) {
      playGentleChime(soundEnabled);
    }
    prevSecondsRemainingRef.current = secondsRemaining;
  }, [secondsRemaining, soundEnabled]);

  const handleExitFullscreen = useCallback(() => {
    setIsFullscreenOverlay(false);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      try {
        void document.exitFullscreen().catch(() => {});
      } catch {
        // Ignore exit error
      }
    }
  }, []);

  const handleEnterFullscreen = useCallback(() => {
    setIsFullscreenOverlay(true);
    if (
      typeof document !== 'undefined' &&
      !document.fullscreenElement &&
      document.documentElement.requestFullscreen
    ) {
      try {
        void document.documentElement.requestFullscreen().catch(() => {});
      } catch {
        // Full-viewport overlay remains active cleanly
      }
    }
  }, []);

  // Sync overlay if user presses Escape (both native fullscreen and overlay fallback)
  useEffect(() => {
    if (!isFullscreenOverlay) return;
    let wasNativeFullscreen = Boolean(document.fullscreenElement);

    const onFullscreenChange = () => {
      const isNativeNow = Boolean(document.fullscreenElement);
      if (isNativeNow) {
        wasNativeFullscreen = true;
      } else if (wasNativeFullscreen) {
        setIsFullscreenOverlay(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleExitFullscreen();
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleExitFullscreen, isFullscreenOverlay]);

  const totalSeconds = durationMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsRemaining);
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const progressPct =
    totalSeconds > 0 ? Math.round((elapsedSeconds / totalSeconds) * 100) : 0;

  const minsDisplay = String(Math.floor(secondsRemaining / 60)).padStart(2, '0');
  const secsDisplay = String(secondsRemaining % 60).padStart(2, '0');

  const handleSelectPreset = (mins: number) => {
    setIsRunning(false);
    setDurationMinutes(mins);
    setSecondsRemaining(mins * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsRemaining(durationMinutes * 60);
  };

  const handleLogTimer = () => {
    const minsToLog =
      secondsRemaining === 0 ? durationMinutes : elapsedMinutes;
    setIsRunning(false);
    onLogCompletedTimer(selectedSubject, minsToLog);
    setSecondsRemaining(durationMinutes * 60);
    if (isFullscreenOverlay) {
      handleExitFullscreen();
    }
  };

  const statusText =
    secondsRemaining === 0
      ? 'Sprint complete — ready to log'
      : isRunning
        ? `Studying ${selectedSubject}`
        : elapsedSeconds > 0
          ? `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s elapsed`
          : 'Ready to start';

  return (
    <>
      <section
        id="timer"
        aria-labelledby="timer-heading"
        className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:p-6 backdrop-blur-sm"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="timer-heading"
                className="font-display text-lg font-semibold text-slate-100"
              >
                Focus Timer
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Run a timed study sprint and save elapsed minutes straight to your log.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded-md px-2.5 py-1 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      durationMinutes === preset
                        ? 'bg-sky-400/15 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>

              {onToggleSound && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? 'Mute timer chime' : 'Enable timer chime'}
                  title={soundEnabled ? 'Chime: On' : 'Chime: Muted'}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-300 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer shrink-0"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleEnterFullscreen}
                aria-label="Open Focus Timer in full screen"
                title="Full Screen Timer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Full Screen</span>
              </button>
            </div>
          </div>

          {/* Subject select */}
          <div className="mt-5">
            <label
              htmlFor="timer-subject"
              className="block text-xs font-medium text-slate-400"
            >
              Active subject
            </label>
            <select
              id="timer-subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            >
              {subjectOptions.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {/* Clock Readout */}
          <div className="my-6 flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-slate-950/60 py-7">
            <span className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {minsDisplay}:{secsDisplay}
            </span>
            <span className="mt-2 text-xs text-slate-400 tabular-nums">
              {statusText}
            </span>

            <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (secondsRemaining === 0) {
                setSecondsRemaining(durationMinutes * 60);
              }
              setIsRunning((prev) => !prev);
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap"
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>
                  {secondsRemaining === 0
                    ? 'Restart'
                    : elapsedSeconds > 0
                      ? 'Resume'
                      : 'Start Sprint'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset timer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>

          {elapsedSeconds >= 60 && (
            <button
              type="button"
              onClick={handleLogTimer}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>
                Log {secondsRemaining === 0 ? durationMinutes : elapsedMinutes}m
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Immersive Full-Screen Focus Timer Overlay */}
      {isFullscreenOverlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fullscreen-timer-heading"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#090E1A]/98 p-6 sm:p-10 backdrop-blur-md"
        >
          {/* Top Bar */}
          <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="fullscreen-timer-heading"
                className="font-display text-base sm:text-lg font-semibold text-slate-100"
              >
                Focus Timer · {selectedSubject}
              </h2>
              <p className="text-xs text-slate-400">
                Press Esc or Exit Full Screen to return to dashboard
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/90 p-0.5">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded-md px-3 py-1.5 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                      durationMinutes === preset
                        ? 'bg-sky-400/15 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {preset}m
                  </button>
                ))}
              </div>

              {onToggleSound && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? 'Mute timer chime' : 'Enable timer chime'}
                  title={soundEnabled ? 'Chime: On' : 'Chime: Muted'}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer shrink-0"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleExitFullscreen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Exit Full Screen</span>
              </button>
            </div>
          </div>

          {/* Center Large Clock */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center text-center">
            <select
              aria-label="Active subject in full screen timer"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="mb-6 rounded-lg border border-slate-800 bg-slate-900/90 px-4 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {subjectOptions.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>

            <div className="font-mono text-7xl sm:text-8xl md:text-9xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {minsDisplay}:{secsDisplay}
            </div>

            <p className="mt-4 text-sm sm:text-base text-slate-400 tabular-nums">
              {statusText}
            </p>

            <div className="mt-6 h-2 w-64 sm:w-80 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (secondsRemaining === 0) {
                    setSecondsRemaining(durationMinutes * 60);
                  }
                  setIsRunning((prev) => !prev);
                }}
                className="inline-flex min-w-[160px] items-center justify-center gap-2 rounded-lg bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {secondsRemaining === 0
                        ? 'Restart'
                        : elapsedSeconds > 0
                          ? 'Resume'
                          : 'Start Sprint'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>

              {elapsedSeconds >= 60 && (
                <button
                  type="button"
                  onClick={handleLogTimer}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Log {secondsRemaining === 0 ? durationMinutes : elapsedMinutes}m
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="text-center text-xs text-slate-500">
            StudyLab · Distraction-free Focus Timer
          </div>
        </div>
      )}
    </>
  );
}
