import { useEffect, useState } from 'react';
import {
  AlarmClock,
  BellRing,
  Check,
  Plus,
  Repeat,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { StudyAlarm } from '../types/study';
import { playAlarmRing } from '../utils/sound';
import {
  PRESET_SUBJECTS,
  formatMinutesAsHoursAndMinutes,
  formatReadableDate,
  formatTime12h,
  getAlarmNextTimestamp,
  getTodayDateStr,
  parseStrictDateUTC,
} from '../utils/studyCalculations';

interface StudyAlarmsProps {
  alarms: StudyAlarm[];
  existingSubjects: string[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAddAlarm: (alarm: Omit<StudyAlarm, 'id' | 'createdAt'>) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onQuickLogSubject: (subject: string) => void;
}

function getLocalDateAndTimeFromMs(ts: number): { date: string; time: string } {
  const dt = new Date(ts);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

export function StudyAlarms({
  alarms,
  existingSubjects,
  soundEnabled,
  onToggleSound,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onQuickLogSubject,
}: StudyAlarmsProps) {
  const subjectOptions = Array.from(
    new Set([...existingSubjects, ...PRESET_SUBJECTS])
  );

  const defaultSlot = getLocalDateAndTimeFromMs(Date.now() + 30 * 60_000);
  const [subject, setSubject] = useState(subjectOptions[0] || 'Science');
  const [date, setDate] = useState(defaultSlot.date);
  const [time, setTime] = useState(defaultSlot.time);
  const [label, setLabel] = useState('');
  const [repeatDaily, setRepeatDaily] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!justSaved) return;
    const id = window.setTimeout(() => setJustSaved(false), 2500);
    return () => window.clearTimeout(id);
  }, [justSaved]);

  const applyQuickOffset = (minutesFromNow: number) => {
    const slot = getLocalDateAndTimeFromMs(Date.now() + minutesFromNow * 60_000);
    setDate(slot.date);
    setTime(slot.time);
    setRepeatDaily(false);
    setError(null);
  };

  const applyFixedHour = (daysAhead: number, hour24: number) => {
    const base = new Date();
    const target = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate() + daysAhead,
      hour24,
      0,
      0,
      0
    );
    const slot = getLocalDateAndTimeFromMs(target.getTime());
    setDate(slot.date);
    setTime(slot.time);
    setError(null);
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
    } catch {
      // Ignore permission rejection
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !date.trim() || !time.trim()) {
      setError('Select a subject, date, and time for your alarm.');
      return;
    }
    if (parseStrictDateUTC(date.trim()) === null) {
      setError('Enter a valid calendar date.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time.trim())) {
      setError('Enter a valid alarm time.');
      return;
    }

    const [y, m, d] = date.trim().split('-').map(Number);
    const [hh, mm] = time.trim().split(':').map(Number);
    const targetTs = new Date(y, m - 1, d, hh, mm, 0, 0).getTime();

    if (!repeatDaily && targetTs < Date.now() - 60_000) {
      setError('Choose a future time today or a later date.');
      return;
    }

    onAddAlarm({
      subject: subject.trim(),
      label: label.trim() || undefined,
      date: date.trim(),
      time: time.trim(),
      enabled: true,
      repeatDaily,
    });

    const nextSlot = getLocalDateAndTimeFromMs(Date.now() + 30 * 60_000);
    setDate(nextSlot.date);
    setTime(nextSlot.time);
    setLabel('');
    setRepeatDaily(false);
    setError(null);
    setJustSaved(true);
  };

  const sortedAlarms = [...alarms].sort((a, b) => {
    if (a.enabled !== b.enabled) return a.enabled ? -1 : 1;
    return getAlarmNextTimestamp(a, nowMs) - getAlarmNextTimestamp(b, nowMs);
  });

  const activeCount = alarms.filter((a) => a.enabled).length;

  return (
    <section id="alarms" aria-labelledby="alarms-heading" className="space-y-6">
      {/* Page Header matching Notes page */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="alarms-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]"
          >
            Study Alarms
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Set alarms for your upcoming study sessions with optional daily repeats and chime alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => playAlarmRing(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span>Test Ring</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              soundEnabled
                ? 'border-sky-400/40 bg-sky-400/10 text-sky-300 hover:bg-sky-400/15'
                : 'border-slate-700 bg-slate-900/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>

          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={() => void handleRequestNotifications()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BellRing className="h-4 w-4" aria-hidden="true" />
              <span>Allow Pop-up Alerts</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column Alarms Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Schedule New Alarm Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-5 space-y-4 rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:p-6 backdrop-blur-sm"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Schedule Study Alarm
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pick a quick preset or set any date and time for your next session.
            </p>
          </div>

          {/* Quick presets */}
          <div className="space-y-1.5">
            <span className="block text-xs text-slate-400">Quick Set</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyQuickOffset(15)}
                className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs font-mono text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
              >
                +15m
              </button>
              <button
                type="button"
                onClick={() => applyQuickOffset(30)}
                className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs font-mono text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
              >
                +30m
              </button>
              <button
                type="button"
                onClick={() => applyQuickOffset(60)}
                className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs font-mono text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
              >
                +1h
              </button>
              <button
                type="button"
                onClick={() => applyFixedHour(0, 19)}
                className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
              >
                7:00 PM
              </button>
              <button
                type="button"
                onClick={() => applyFixedHour(1, 9)}
                className="rounded-md border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
              >
                Tomorrow 9 AM
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="alarm-subject" className="block text-xs text-slate-400">
              Subject
            </label>
            <select
              id="alarm-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {subjectOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="alarm-date" className="block text-xs text-slate-400">
                Date
              </label>
              <input
                id="alarm-date"
                type="date"
                min={getTodayDateStr()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="alarm-time" className="block text-xs text-slate-400">
                Time
              </label>
              <input
                id="alarm-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="alarm-label" className="block text-xs text-slate-400">
              Session note <span className="text-slate-500">(optional)</span>
            </label>
            <input
              id="alarm-label"
              type="text"
              maxLength={60}
              placeholder="e.g. Finish calculus problem set"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={repeatDaily}
              onChange={(e) => setRepeatDaily(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-700 bg-slate-950 text-sky-400 focus:ring-sky-400"
            />
            <span>Repeat daily at this time</span>
          </label>

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-300 cursor-pointer"
          >
            {justSaved ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Alarm Added</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Study Alarm</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Scheduled Alarms List */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:p-6 backdrop-blur-sm">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Scheduled Alarms
                </h2>
                <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                  {activeCount} active · {alarms.length} total saved in this browser
                </p>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-800/70">
              {sortedAlarms.length === 0 ? (
                <div className="py-14 text-center">
                  <AlarmClock
                    className="mx-auto h-8 w-8 text-slate-600"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-medium text-slate-300">
                    No study alarms scheduled yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Use the form on the left to add an alarm for your next study session.
                  </p>
                </div>
              ) : (
                sortedAlarms.map((alarm) => {
                  const targetTs = getAlarmNextTimestamp(alarm, nowMs);
                  const diffMins = Math.round((targetTs - nowMs) / 60_000);
                  const isPassed = !alarm.repeatDaily && diffMins < -1;
                  const statusText = !alarm.enabled
                    ? 'Off'
                    : isPassed
                      ? 'Passed'
                      : diffMins <= 0
                        ? 'Ringing soon'
                        : diffMins < 60
                          ? `in ${diffMins}m`
                          : diffMins < 1440
                            ? `in ${formatMinutesAsHoursAndMinutes(diffMins)}`
                            : formatReadableDate(alarm.date);

                  return (
                    <div
                      key={alarm.id}
                      className={`flex items-center justify-between gap-3 py-4 first:pt-2 last:pb-0 ${
                        !alarm.enabled ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-lg font-semibold text-slate-100 tabular-nums">
                            {formatTime12h(alarm.time)}
                          </span>
                          <span className="text-xs font-medium text-sky-300 truncate">
                            {alarm.subject}
                          </span>
                          {alarm.repeatDaily && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Repeat className="h-3 w-3" aria-hidden="true" />
                              <span>Daily</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400 truncate tabular-nums">
                          {alarm.repeatDaily ? 'Every day' : formatReadableDate(alarm.date)}
                          {alarm.label ? ` · ${alarm.label}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`hidden sm:inline font-mono text-xs tabular-nums ${
                            !alarm.enabled || isPassed
                              ? 'text-slate-500'
                              : diffMins <= 15
                                ? 'text-amber-300 font-semibold'
                                : 'text-sky-300'
                          }`}
                        >
                          {statusText}
                        </span>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={alarm.enabled}
                          aria-label={`Toggle alarm for ${alarm.subject} at ${formatTime12h(alarm.time)}`}
                          onClick={() => onToggleAlarm(alarm.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
                            alarm.enabled
                              ? 'border-sky-400 bg-sky-400'
                              : 'border-slate-700 bg-slate-800'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition-transform ${
                              alarm.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onQuickLogSubject(alarm.subject)}
                          className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                        >
                          Log
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteAlarm(alarm.id)}
                          aria-label={`Delete alarm for ${alarm.subject}`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-3.5 text-[11px] text-slate-400">
            <span>
              {soundEnabled
                ? 'Alarms ring with gentle chimes and appear in Smart Study Alerts while StudyLab is open.'
                : 'Alarm sound is muted — click Sound On above to hear rings.'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
