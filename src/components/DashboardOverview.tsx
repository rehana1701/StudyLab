import { useState } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Flame,
  Info,
  Pencil,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import {
  DailyActivity,
  SmartAlert,
  StudySession,
  SubjectStat,
} from '../types/study';
import {
  formatHoursDecimal,
  formatMinutesAsHoursAndMinutes,
  getWeakestSubject,
  isInLast7Days,
} from '../utils/studyCalculations';

interface DashboardOverviewProps {
  sessions: StudySession[];
  subjectStats: SubjectStat[];
  dailyActivity: DailyActivity[];
  weeklyGoalHours: number;
  streak: number;
  alerts: SmartAlert[];
  onUpdateWeeklyGoal: (hours: number) => void;
  onQuickLogSubject: (subject: string) => void;
  onSelectSubjectFilter: (subject: string) => void;
}

export function DashboardOverview({
  sessions,
  subjectStats,
  dailyActivity,
  weeklyGoalHours,
  streak,
  alerts,
  onUpdateWeeklyGoal,
  onQuickLogSubject,
  onSelectSubjectFilter,
}: DashboardOverviewProps) {
  const [chartScope, setChartScope] = useState<'week' | 'all'>('week');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const weeklySessions = sessions.filter((s) => isInLast7Days(s.date));
  const weeklyMinutes = weeklySessions.reduce((acc, s) => acc + s.minutes, 0);
  const targetMinutes = weeklyGoalHours * 60;
  const rawProgressPct = targetMinutes > 0 ? Math.round((weeklyMinutes / targetMinutes) * 100) : 0;
  const clampedProgressPct = Math.min(100, Math.max(0, rawProgressPct));
  const remainingMinutes = Math.max(0, targetMinutes - weeklyMinutes);
  const goalReached = weeklyMinutes >= targetMinutes && targetMinutes > 0;

  const weakestSubject = getWeakestSubject(subjectStats);

  // Chart data derived from selected scope
  const chartSubjects = [...subjectStats]
    .map((stat) => ({
      ...stat,
      displayMinutes: chartScope === 'week' ? stat.weeklyMinutes : stat.totalMinutes,
    }))
    .filter((stat) => stat.displayMinutes > 0)
    .sort((a, b) => b.displayMinutes - a.displayMinutes);

  const maxChartMinutes =
    chartSubjects.length > 0 ? Math.max(...chartSubjects.map((s) => s.displayMinutes)) : 60;

  const maxDailyMinutes = Math.max(
    60,
    Math.ceil(targetMinutes / 7),
    ...dailyActivity.map((d) => d.minutes)
  );
  const dailyPaceTargetMinutes = Math.round(targetMinutes / 7);

  const handleStartEditGoal = () => {
    setGoalInput(String(weeklyGoalHours));
    setGoalError(null);
    setEditingGoal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput.trim());
    if (!goalInput.trim() || Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed <= 0) {
      setGoalError('Enter a positive number of hours.');
      return;
    }
    if (parsed > 168) {
      setGoalError('Weekly target cannot exceed 168 hours.');
      return;
    }
    const rounded = Math.round(parsed * 10) / 10;
    onUpdateWeeklyGoal(rounded);
    setEditingGoal(false);
    setGoalError(null);
  };

  const getAlertVisuals = (
    severity: SmartAlert['severity'],
    category?: SmartAlert['category']
  ) => {
    if (category === 'alarm') {
      return {
        container:
          severity === 'warning'
            ? 'border-amber-400/30 bg-amber-500/[0.07]'
            : 'border-sky-400/25 bg-sky-500/[0.06]',
        iconColor: severity === 'warning' ? 'text-amber-300' : 'text-sky-300',
        label: 'Study alarm',
        Icon: AlarmClock,
      };
    }
    if (category === 'exam') {
      return {
        container:
          severity === 'warning'
            ? 'border-amber-400/30 bg-amber-500/[0.07]'
            : 'border-sky-400/25 bg-sky-500/[0.06]',
        iconColor: severity === 'warning' ? 'text-amber-300' : 'text-sky-300',
        label: 'Exam countdown',
        Icon: CalendarClock,
      };
    }
    switch (severity) {
      case 'warning':
        return {
          container: 'border-amber-400/25 bg-amber-500/[0.06]',
          iconColor: 'text-amber-300',
          label: 'Revision due',
          Icon: CalendarClock,
        };
      case 'danger':
        return {
          container: 'border-rose-400/25 bg-rose-500/[0.06]',
          iconColor: 'text-rose-300',
          label: 'Low confidence',
          Icon: AlertTriangle,
        };
      case 'success':
        return {
          container: 'border-emerald-400/25 bg-emerald-500/[0.06]',
          iconColor: 'text-emerald-300',
          label: 'On track',
          Icon: CheckCircle2,
        };
      default:
        return {
          container: 'border-sky-400/25 bg-sky-500/[0.06]',
          iconColor: 'text-sky-300',
          label: 'Weekly target',
          Icon: Info,
        };
    }
  };

  return (
    <section id="overview" aria-labelledby="overview-heading" className="space-y-6">
      {/* Intro & Goal Progress Band */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="overview-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]"
          >
            Weekly Study Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tracking sessions across the last 7 days, subject balance, and confidence trends.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!editingGoal ? (
            <button
              type="button"
              onClick={handleStartEditGoal}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:bg-slate-800/80 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span className="tabular-nums">Weekly Target: {weeklyGoalHours}h</span>
              <Pencil className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </button>
          ) : (
            <form onSubmit={handleSaveGoal} className="flex flex-wrap items-center gap-2">
              <label htmlFor="weekly-goal-input" className="sr-only">
                Weekly study hours target
              </label>
              <input
                id="weekly-goal-input"
                type="number"
                step="0.5"
                min="0.5"
                max="168"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value);
                  setGoalError(null);
                }}
                className="w-24 rounded-lg border border-sky-400/60 bg-slate-950 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400"
                autoFocus
              />
              <span className="text-xs text-slate-400">hrs/week</span>
              <button
                type="submit"
                className="rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingGoal(false);
                  setGoalError(null);
                }}
                className="rounded-lg border border-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              {goalError && (
                <p className="w-full text-xs text-rose-400" role="alert">
                  {goalError}
                </p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip (single elevation, hairline borders, tabular numerals) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1: Last 7 Days */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <p className="text-xs font-medium text-slate-400">Total Studied (Last 7 Days)</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {formatHoursDecimal(weeklyMinutes)} hrs
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400 tabular-nums">
            {formatMinutesAsHoursAndMinutes(weeklyMinutes)} · {weeklySessions.length}{' '}
            {weeklySessions.length === 1 ? 'session' : 'sessions'}
          </p>
        </div>

        {/* KPI 2: Weekly Goal Progress */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-400">Weekly Target Progress</p>
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                goalReached ? 'text-emerald-300' : 'text-sky-300'
              }`}
            >
              {rawProgressPct}%
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
              {formatHoursDecimal(weeklyMinutes)}
            </span>
            <span className="text-sm text-slate-400">/ {weeklyGoalHours} hrs</span>
          </div>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800"
            role="progressbar"
            aria-valuenow={clampedProgressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Weekly study hours target progress"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                goalReached
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-sky-500 to-cyan-300'
              }`}
              style={{ width: `${clampedProgressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-400 tabular-nums">
            {goalReached
              ? 'Weekly goal met'
              : `${formatMinutesAsHoursAndMinutes(remainingMinutes)} remaining this week`}
          </p>
        </div>

        {/* KPI 3: Weakest Subject */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-400">Weakest Subject</p>
            {weakestSubject && (
              <TrendingDown
                className={`h-4 w-4 ${
                  weakestSubject.lowestConfidence <= 2 ? 'text-rose-400' : 'text-amber-300'
                }`}
                aria-hidden="true"
              />
            )}
          </div>
          {weakestSubject ? (
            <>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="truncate font-display text-xl sm:text-2xl font-semibold text-slate-50">
                  {weakestSubject.subject}
                </span>
                <span className="font-mono text-sm font-medium text-rose-300 tabular-nums shrink-0">
                  {weakestSubject.lowestConfidence}/5
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="tabular-nums">
                  Lowest {weakestSubject.lowestConfidence}/5 · Avg {weakestSubject.avgConfidence}/5
                </span>
                <button
                  type="button"
                  onClick={() => onQuickLogSubject(weakestSubject.subject)}
                  className="font-medium text-sky-300 hover:text-sky-200 hover:underline cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm"
                >
                  Revise
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-xl font-semibold text-slate-300">No data yet</p>
              <p className="mt-2 text-xs text-slate-500">Log a session to track confidence</p>
            </>
          )}
        </div>

        {/* KPI 4: Study Streak */}
        <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-400">Study Streak</p>
            <Flame
              className={`h-4 w-4 ${streak > 0 ? 'text-amber-300' : 'text-slate-600'}`}
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 tabular-nums">
              {streak} {streak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {streak > 0
              ? 'Consecutive study days active'
              : 'Log a session today to start a streak'}
          </p>
        </div>
      </div>

      {/* Smart Alerts Section (F6) */}
      <div
        aria-labelledby="alerts-heading"
        className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="alerts-heading" className="font-display text-base font-semibold text-slate-100">
            Smart Study Alerts
          </h2>
          <span className="text-xs text-slate-400 tabular-nums">
            {alerts.length} active {alerts.length === 1 ? 'reminder' : 'reminders'} · Updates automatically
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {alerts.map((alert) => {
            const visual = getAlertVisuals(alert.severity, alert.category);
            const IconComponent = visual.Icon;
            const inactivityMatch =
              alert.category === 'inactivity'
                ? alert.message.match(/studied (.+?) for \d+ days/)
                : null;
            const actionSubject = inactivityMatch ? inactivityMatch[1] : null;

            return (
              <div
                key={alert.id}
                className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors ${visual.container}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <IconComponent
                    className={`mt-0.5 h-4 w-4 shrink-0 ${visual.iconColor}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className={`font-medium ${visual.iconColor}`}>{visual.label}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-100 leading-snug">
                      {alert.message}
                    </p>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">{alert.detail}</p>
                  </div>
                </div>

                {actionSubject && (
                  <button
                    type="button"
                    onClick={() => onQuickLogSubject(actionSubject)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-950/60 px-2.5 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/50 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <span>Log</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts Grid: Study Time per Subject + 7-Day Daily Rhythm */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Study Time per Subject Chart */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Study Time per Subject
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Click any subject bar to filter your session history below.
              </p>
            </div>

            <div
              role="group"
              aria-label="Chart timeframe"
              className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950/70 p-0.5"
            >
              <button
                type="button"
                onClick={() => setChartScope('week')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartScope === 'week'
                    ? 'bg-sky-400/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setChartScope('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartScope === 'all'
                    ? 'bg-sky-400/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Time
              </button>
            </div>
          </div>

          <div className="mt-5 flex-1 flex flex-col justify-center">
            {chartSubjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 py-10 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No sessions recorded for this period
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Log a study session to visualize subject distribution.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {chartSubjects.map((item) => {
                  const pct = Math.max(4, Math.round((item.displayMinutes / maxChartMinutes) * 100));
                  const isWeak = item.lowestConfidence <= 2;
                  return (
                    <button
                      key={item.subject}
                      type="button"
                      onClick={() => onSelectSubjectFilter(item.subject)}
                      className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-medium text-slate-100 group-hover:text-sky-300 transition-colors truncate">
                            {item.subject}
                          </span>
                          <span className="text-xs text-slate-500 tabular-nums shrink-0">
                            Avg {item.avgConfidence}/5
                          </span>
                        </div>
                        <span className="font-mono text-xs font-medium text-slate-200 tabular-nums shrink-0">
                          {formatMinutesAsHoursAndMinutes(item.displayMinutes)} ·{' '}
                          {formatHoursDecimal(item.displayMinutes)}h
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isWeak
                              ? 'bg-gradient-to-r from-rose-400/90 to-amber-300/90'
                              : 'bg-gradient-to-r from-sky-500 to-cyan-300 group-hover:from-sky-400 group-hover:to-cyan-200'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 7-Day Daily Rhythm Chart */}
        <div className="lg:col-span-5 flex flex-col rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Daily Rhythm (Last 7 Days)
              </h2>
              <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                Target pace: {formatMinutesAsHoursAndMinutes(dailyPaceTargetMinutes)}/day
              </p>
            </div>
            {hoveredDay && (
              <span className="font-mono text-xs text-sky-300 tabular-nums">
                {hoveredDay}
              </span>
            )}
          </div>

          <div className="mt-6 flex-1 flex flex-col justify-end">
            <div className="relative h-44 flex items-end justify-between gap-2 pt-6">
              {/* Target pace dashed reference line */}
              {dailyPaceTargetMinutes <= maxDailyMinutes && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-sky-400/35"
                  style={{
                    bottom: `${Math.max(
                      18,
                      Math.round((dailyPaceTargetMinutes / maxDailyMinutes) * 140) + 24
                    )}px`,
                  }}
                />
              )}

              {dailyActivity.map((day) => {
                const barHeightPx =
                  day.minutes === 0
                    ? 4
                    : Math.max(10, Math.round((day.minutes / maxDailyMinutes) * 140));
                const metDailyPace = day.minutes >= dailyPaceTargetMinutes;

                return (
                  <div
                    key={day.date}
                    onMouseEnter={() =>
                      setHoveredDay(`${day.dayLabel}: ${formatMinutesAsHoursAndMinutes(day.minutes)}`)
                    }
                    onMouseLeave={() => setHoveredDay(null)}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {day.minutes > 0 ? `${formatHoursDecimal(day.minutes)}h` : '—'}
                    </span>
                    <div className="flex h-[140px] w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[30px] rounded-t-md transition-all duration-300 ${
                          day.minutes === 0
                            ? 'bg-slate-800/80'
                            : metDailyPace
                              ? 'bg-gradient-to-t from-sky-500 to-cyan-300'
                              : 'bg-sky-500/55 hover:bg-sky-400/75'
                        }`}
                        style={{ height: `${barHeightPx}px` }}
                        title={`${day.date}: ${formatMinutesAsHoursAndMinutes(day.minutes)}`}
                      />
                    </div>
                    <span
                      className={`text-xs whitespace-nowrap ${
                        day.dayLabel === 'Today' ? 'font-semibold text-sky-300' : 'text-slate-400'
                      }`}
                    >
                      {day.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
