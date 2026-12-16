import {
  ConfidenceRating,
  DailyActivity,
  ExamItem,
  FilterState,
  SmartAlert,
  StudyAlarm,
  StudySession,
  SubjectStat,
  ValidationResult,
} from '../types/study';

export const PRESET_SUBJECTS = [
  'Mathematics',
  'Science',
  'History',
  'Computer Science',
  'Literature',
  'Physics',
  'Chemistry',
  'Languages',
];

export const CONFIDENCE_LABELS: Record<ConfidenceRating, string> = {
  1: 'Struggling',
  2: 'Shaky',
  3: 'Okay',
  4: 'Solid',
  5: 'Confident',
};

/**
 * Returns today's local date formatted as YYYY-MM-DD.
 */
export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns YYYY-MM-DD offset by `deltaDays` relative to today's local date.
 */
export function getOffsetDateStr(deltaDays: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + deltaDays);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses YYYY-MM-DD strictly and returns UTC midnight timestamp if valid, else null.
 */
export function parseStrictDateUTC(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return probe.getTime();
}

/**
 * Returns whole days elapsed from `dateStr` until today (0 = today, 1 = yesterday, negative = future).
 */
export function diffDaysFromToday(dateStr: string): number {
  const entryUTC = parseStrictDateUTC(dateStr);
  const todayUTC = parseStrictDateUTC(getTodayDateStr());
  if (entryUTC === null || todayUTC === null) return 9999;
  return Math.round((todayUTC - entryUTC) / 86_400_000);
}

export function daysUntilDate(dateStr: string): number {
  return -diffDaysFromToday(dateStr);
}

/**
 * "This week" means the last 7 days, including today and the 6 days before it.
 */
export function isInLast7Days(dateStr: string): boolean {
  const diff = diffDaysFromToday(dateStr);
  return diff >= 0 && diff <= 6;
}

export function formatMinutesAsHoursAndMinutes(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatHoursDecimal(totalMinutes: number): string {
  const hours = totalMinutes / 60;
  if (Number.isInteger(hours)) return `${hours}`;
  return hours.toFixed(1);
}

export function formatReadableDate(dateStr: string): string {
  const utc = parseStrictDateUTC(dateStr);
  if (utc === null) return dateStr;
  const diff = diffDaysFromToday(dateStr);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  const [y, m, d] = dateStr.split('-').map(Number);
  const local = new Date(y, m - 1, d);
  return local.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: y !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Validates a study session input (F1). Rejects blank fields, negative/zero minutes,
 * impossible calendar dates, and future dates.
 */
export function validateStudySessionInput(input: {
  date: string;
  subject: string;
  minutes: string | number;
  confidence: number | null;
}): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  const trimmedDate = input.date.trim();
  if (!trimmedDate) {
    errors.date = 'Study date is required.';
  } else {
    const parsedUTC = parseStrictDateUTC(trimmedDate);
    if (parsedUTC === null) {
      errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
    } else {
      const year = Number(trimmedDate.slice(0, 4));
      if (year < 2000) {
        errors.date = 'Date cannot be earlier than the year 2000.';
      } else if (diffDaysFromToday(trimmedDate) < 0) {
        errors.date = 'Study date cannot be in the future.';
      }
    }
  }

  const trimmedSubject = input.subject.trim();
  if (!trimmedSubject) {
    errors.subject = 'Please select or enter a subject.';
  } else if (trimmedSubject.length > 50) {
    errors.subject = 'Subject name must be 50 characters or fewer.';
  }

  const numericMinutes =
    typeof input.minutes === 'number' ? input.minutes : Number(String(input.minutes).trim());
  if (String(input.minutes).trim() === '' || Number.isNaN(numericMinutes)) {
    errors.minutes = 'Enter the number of minutes studied.';
  } else if (!Number.isFinite(numericMinutes) || numericMinutes <= 0) {
    errors.minutes = 'Minutes studied must be a positive number.';
  } else if (numericMinutes > 1440) {
    errors.minutes = 'A single session cannot exceed 1,440 minutes (24 hours).';
  }

  if (
    input.confidence === null ||
    !Number.isInteger(input.confidence) ||
    input.confidence < 1 ||
    input.confidence > 5
  ) {
    errors.confidence = 'Select a confidence rating from 1 to 5.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

export function computeSubjectStats(sessions: StudySession[]): SubjectStat[] {
  const grouped = new Map<
    string,
    {
      displaySubject: string;
      totalMinutes: number;
      weeklyMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lowestConfidence: ConfidenceRating;
      lastStudiedDate: string;
    }
  >();

  for (const s of sessions) {
    const key = s.subject.trim().toLowerCase();
    const existing = grouped.get(key);
    const inWeek = isInLast7Days(s.date);

    if (!existing) {
      grouped.set(key, {
        displaySubject: s.subject.trim(),
        totalMinutes: s.minutes,
        weeklyMinutes: inWeek ? s.minutes : 0,
        sessionCount: 1,
        confidenceSum: s.confidence,
        lowestConfidence: s.confidence,
        lastStudiedDate: s.date,
      });
    } else {
      existing.totalMinutes += s.minutes;
      if (inWeek) existing.weeklyMinutes += s.minutes;
      existing.sessionCount += 1;
      existing.confidenceSum += s.confidence;
      if (s.confidence < existing.lowestConfidence) {
        existing.lowestConfidence = s.confidence;
      }
      if (s.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = s.date;
      }
    }
  }

  return Array.from(grouped.values()).map((item) => ({
    subject: item.displaySubject,
    totalMinutes: item.totalMinutes,
    weeklyMinutes: item.weeklyMinutes,
    sessionCount: item.sessionCount,
    avgConfidence: Number((item.confidenceSum / item.sessionCount).toFixed(1)),
    lowestConfidence: item.lowestConfidence,
    lastStudiedDate: item.lastStudiedDate,
    daysSinceLastStudied: Math.max(0, diffDaysFromToday(item.lastStudiedDate)),
  }));
}

export function getWeakestSubject(subjectStats: SubjectStat[]): SubjectStat | null {
  if (subjectStats.length === 0) return null;
  return [...subjectStats].sort((a, b) => {
    if (a.lowestConfidence !== b.lowestConfidence) {
      return a.lowestConfidence - b.lowestConfidence;
    }
    if (a.avgConfidence !== b.avgConfidence) {
      return a.avgConfidence - b.avgConfidence;
    }
    return a.totalMinutes - b.totalMinutes;
  })[0];
}

export function computeDailyActivityLast7Days(sessions: StudySession[]): DailyActivity[] {
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    if (isInLast7Days(s.date)) {
      byDate.set(s.date, (byDate.get(s.date) ?? 0) + s.minutes);
    }
  }

  const days: DailyActivity[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateStr = getOffsetDateStr(offset);
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const dayLabel =
      offset === 0
        ? 'Today'
        : dt.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({
      date: dateStr,
      dayLabel,
      minutes: byDate.get(dateStr) ?? 0,
    });
  }
  return days;
}

export function computeStudyStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0;
  const studiedDates = new Set(sessions.map((s) => s.date));

  let cursorOffset = studiedDates.has(getTodayDateStr()) ? 0 : -1;
  if (!studiedDates.has(getOffsetDateStr(cursorOffset))) {
    return 0;
  }

  let streak = 0;
  while (studiedDates.has(getOffsetDateStr(cursorOffset))) {
    streak += 1;
    cursorOffset -= 1;
  }
  return streak;
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getAlarmNextTimestamp(alarm: StudyAlarm, nowMs = Date.now()): number {
  const [y, m, d] = alarm.date.split('-').map(Number);
  const [hh, mm] = alarm.time.split(':').map(Number);
  if (alarm.repeatDaily) {
    const now = new Date(nowMs);
    const todayTarget = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hh,
      mm,
      0,
      0
    ).getTime();
    if (todayTarget >= nowMs - 30_000) return todayTarget;
    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      hh,
      mm,
      0,
      0
    ).getTime();
  }
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

export function generateSmartAlerts(params: {
  sessions: StudySession[];
  subjectStats: SubjectStat[];
  weeklyMinutes: number;
  weeklyGoalHours: number;
  streak: number;
  exams: ExamItem[];
  alarms: StudyAlarm[];
}): SmartAlert[] {
  const { sessions, subjectStats, weeklyMinutes, weeklyGoalHours, streak, exams, alarms } = params;
  const alerts: SmartAlert[] = [];

  if (sessions.length === 0) {
    alerts.push({
      id: 'empty-log',
      severity: 'info',
      category: 'goal',
      message: 'No study sessions logged yet.',
      detail: `Log your first session to start tracking progress towards your ${weeklyGoalHours}-hour weekly target.`,
    });
    return alerts;
  }

  // 1. Inactivity alerts (subjects not studied for 3+ days)
  const neglected = [...subjectStats]
    .filter((s) => s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  for (const subj of neglected.slice(0, 2)) {
    alerts.push({
      id: `inactivity-${subj.subject.toLowerCase()}`,
      severity: 'warning',
      category: 'inactivity',
      message: `You haven't studied ${subj.subject} for ${subj.daysSinceLastStudied} days. Time to revise it!`,
      detail: `Last session was ${formatReadableDate(subj.lastStudiedDate)} · Avg confidence ${subj.avgConfidence}/5.`,
    });
  }

  // 2. Weekly goal progress alert
  const targetMinutes = Math.round(weeklyGoalHours * 60);
  const remainingMinutes = targetMinutes - weeklyMinutes;

  if (remainingMinutes > 0) {
    const shortHoursText =
      remainingMinutes % 60 === 0
        ? `${remainingMinutes / 60} ${remainingMinutes / 60 === 1 ? 'hour' : 'hours'}`
        : `${(remainingMinutes / 60).toFixed(1)} hours`;

    const suggestedPerDay = Math.ceil(remainingMinutes / 3);
    alerts.push({
      id: 'weekly-gap',
      severity: 'info',
      category: 'goal',
      message: `You're ${shortHoursText} short of this week's target.`,
      detail: `You've logged ${formatMinutesAsHoursAndMinutes(weeklyMinutes)} of ${weeklyGoalHours}h in the last 7 days — about ${formatMinutesAsHoursAndMinutes(suggestedPerDay)}/day over 3 days closes the gap.`,
    });
  } else {
    const extraMinutes = Math.abs(remainingMinutes);
    alerts.push({
      id: 'weekly-met',
      severity: 'success',
      category: 'goal',
      message: `Weekly target achieved! You've hit your ${weeklyGoalHours}-hour study goal.`,
      detail:
        extraMinutes > 0
          ? `You're ${formatMinutesAsHoursAndMinutes(extraMinutes)} ahead of target over the last 7 days.`
          : 'Right on target for the last 7 days.',
    });
  }

  // 3. Lowest confidence subject alert
  const weakest = getWeakestSubject(subjectStats);
  if (weakest && weakest.lowestConfidence <= 2) {
    alerts.push({
      id: `weakest-${weakest.subject.toLowerCase()}`,
      severity: 'danger',
      category: 'confidence',
      message: `${weakest.subject} has your lowest recorded confidence (${weakest.lowestConfidence}/5).`,
      detail: `Average confidence is ${weakest.avgConfidence}/5 across ${weakest.sessionCount} ${weakest.sessionCount === 1 ? 'session' : 'sessions'}. Schedule a focused review sprint.`,
    });
  }

  // 4. Upcoming exam countdown reminder (within 7 days)
  const upcomingExams = exams
    .map((exam) => ({ exam, daysLeft: daysUntilDate(exam.date) }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcomingExams.length > 0) {
    const next = upcomingExams[0];
    const whenText =
      next.daysLeft === 0
        ? 'today'
        : next.daysLeft === 1
          ? 'tomorrow'
          : `in ${next.daysLeft} days`;
    alerts.push({
      id: `exam-${next.exam.id}`,
      severity: next.daysLeft <= 2 ? 'warning' : 'info',
      category: 'exam',
      message: `Upcoming exam: ${next.exam.subject} (${next.exam.title}) is ${whenText}.`,
      detail: 'Prioritize targeted practice problems and timed recall before exam day.',
    });
  }

  // 5. Next upcoming study session alarm (within 24 hours)
  const nowMs = Date.now();
  const upcomingAlarms = alarms
    .filter((alarm) => alarm.enabled)
    .map((alarm) => ({
      alarm,
      ts: getAlarmNextTimestamp(alarm, nowMs),
    }))
    .filter((item) => item.ts >= nowMs - 30_000 && item.ts - nowMs <= 86_400_000)
    .sort((a, b) => a.ts - b.ts);

  if (upcomingAlarms.length > 0) {
    const next = upcomingAlarms[0];
    const minsUntil = Math.max(0, Math.round((next.ts - nowMs) / 60_000));
    const whenText =
      minsUntil === 0
        ? 'right now'
        : minsUntil < 60
          ? `in ${minsUntil}m`
          : `in ${formatMinutesAsHoursAndMinutes(minsUntil)}`;
    alerts.push({
      id: `alarm-${next.alarm.id}-${next.alarm.time}`,
      severity: minsUntil <= 15 ? 'warning' : 'info',
      category: 'alarm',
      message: `Next study alarm: ${next.alarm.subject} at ${formatTime12h(next.alarm.time)} (${whenText}).`,
      detail: next.alarm.label
        ? `${next.alarm.label} · Keep this tab open to hear your alarm ring.`
        : 'Keep this tab open to hear your study session alarm ring.',
    });
  }

  // 6. Study streak encouragement
  if (streak >= 3) {
    alerts.push({
      id: 'streak-active',
      severity: 'success',
      category: 'streak',
      message: `${streak}-day study streak active! Keep your momentum going.`,
      detail: 'Log at least one session today or tomorrow to preserve your streak.',
    });
  }

  return alerts;
}

export function filterSessions(sessions: StudySession[], filters: FilterState): StudySession[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return sortSessionsNewestFirst(sessions).filter((session) => {
    if (filters.windowScope === 'week' && !isInLast7Days(session.date)) {
      return false;
    }
    if (filters.subject !== 'ALL' && session.subject.toLowerCase() !== filters.subject.toLowerCase()) {
      return false;
    }
    if (filters.dateFrom && session.date < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && session.date > filters.dateTo) {
      return false;
    }
    if (query) {
      const matchesSubject = session.subject.toLowerCase().includes(query);
      const matchesNotes = (session.notes ?? '').toLowerCase().includes(query);
      const matchesDate = session.date.includes(query);
      if (!matchesSubject && !matchesNotes && !matchesDate) {
        return false;
      }
    }
    return true;
  });
}
