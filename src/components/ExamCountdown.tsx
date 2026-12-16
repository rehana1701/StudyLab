import { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { ExamItem } from '../types/study';
import {
  PRESET_SUBJECTS,
  daysUntilDate,
  formatReadableDate,
  getTodayDateStr,
  parseStrictDateUTC,
} from '../utils/studyCalculations';

interface ExamCountdownProps {
  exams: ExamItem[];
  existingSubjects: string[];
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onDeleteExam: (id: string) => void;
  onQuickLogSubject: (subject: string) => void;
}

export function ExamCountdown({
  exams,
  existingSubjects,
  onAddExam,
  onDeleteExam,
  onQuickLogSubject,
}: ExamCountdownProps) {
  const subjectOptions = Array.from(
    new Set([...existingSubjects, ...PRESET_SUBJECTS])
  );

  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState(subjectOptions[0] || 'Science');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date.trim() || !subject.trim()) {
      setError('Enter an exam name, subject, and date.');
      return;
    }
    if (parseStrictDateUTC(date.trim()) === null) {
      setError('Enter a valid calendar date.');
      return;
    }
    if (daysUntilDate(date.trim()) < 0) {
      setError('Exam date must be today or in the future.');
      return;
    }

    onAddExam({
      subject: subject.trim(),
      title: title.trim(),
      date: date.trim(),
    });
    setTitle('');
    setDate('');
    setError(null);
    setShowForm(false);
  };

  return (
    <section
      id="exams"
      aria-labelledby="exams-heading"
      className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:p-6 backdrop-blur-sm"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="exams-heading"
              className="font-display text-lg font-semibold text-slate-100"
            >
              Exam Countdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Keep upcoming tests and midterms visible alongside your study pace.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400/40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showForm ? 'Close' : 'Add Exam'}</span>
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-4 space-y-3 rounded-lg border border-slate-800 bg-slate-950/70 p-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="exam-subject" className="block text-xs text-slate-400">
                  Subject
                </label>
                <select
                  id="exam-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {subjectOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="exam-date" className="block text-xs text-slate-400">
                  Exam Date
                </label>
                <input
                  id="exam-date"
                  type="date"
                  min={getTodayDateStr()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label htmlFor="exam-title" className="block text-xs text-slate-400">
                  Exam or Assessment Title
                </label>
                <input
                  id="exam-title"
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Calculus II Midterm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                Save Exam
              </button>
            </div>

            {error && (
              <p className="text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}
          </form>
        )}

        <div className="mt-4 divide-y divide-slate-800/70">
          {sortedExams.length === 0 ? (
            <div className="py-10 text-center">
              <Calendar className="mx-auto h-6 w-6 text-slate-600" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-300">
                No exams scheduled yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add upcoming exam dates to trigger automatic countdown reminders.
              </p>
            </div>
          ) : (
            sortedExams.map((exam) => {
              const daysLeft = daysUntilDate(exam.date);
              const badgeText =
                daysLeft < 0
                  ? 'Passed'
                  : daysLeft === 0
                    ? 'Today'
                    : daysLeft === 1
                      ? '1 day left'
                      : `${daysLeft} days left`;

              return (
                <div
                  key={exam.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-slate-100 truncate">
                        {exam.title}
                      </span>
                      <span className="text-xs font-medium text-sky-300 truncate">
                        {exam.subject}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      {formatReadableDate(exam.date)} ({exam.date})
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        daysLeft < 0
                          ? 'text-slate-500'
                          : daysLeft <= 3
                            ? 'text-rose-300'
                            : daysLeft <= 7
                              ? 'text-amber-300'
                              : 'text-sky-300'
                      }`}
                    >
                      {badgeText}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuickLogSubject(exam.subject)}
                      className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                    >
                      Prep
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label={`Delete ${exam.title}`}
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

      <div className="mt-5 border-t border-slate-800/70 pt-3.5 text-[11px] text-slate-400">
        Exams within 7 days automatically surface in Smart Study Alerts.
      </div>
    </section>
  );
}
