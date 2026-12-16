import { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { ExamItem } from '../types/study';
import {
  PRESET_SUBJECTS,
  diffDaysFromToday,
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
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState(existingSubjects[0] || PRESET_SUBJECTS[0]);
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [error, setError] = useState<string | null>(null);

  const subjectOptions = Array.from(new Set([...existingSubjects, ...PRESET_SUBJECTS]));

  const sortedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !title.trim() || !examDate.trim()) {
      setError('Enter subject, exam title, and exam date.');
      return;
    }
    if (parseStrictDateUTC(examDate.trim()) === null) {
      setError('Enter a valid calendar date.');
      return;
    }
    const daysUntil = -diffDaysFromToday(examDate.trim());
    if (daysUntil < 0) {
      setError('Exam date must be today or in the future.');
      return;
    }
    onAddExam({
      subject: subject.trim(),
      title: title.trim(),
      examDate: examDate.trim(),
    });
    setTitle('');
    setExamDate('');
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
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="exams-heading" className="font-display text-lg font-semibold text-slate-100">
              Exam Countdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Upcoming assessments automatically trigger revision reminders.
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
                  Exam date
                </label>
                <input
                  id="exam-date"
                  type="date"
                  min={getTodayDateStr()}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs sm:text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="exam-title" className="block text-xs text-slate-400">
                Exam name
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
            {error && (
              <p className="text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="rounded-lg bg-sky-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
              >
                Save Exam
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 divide-y divide-slate-800/70">
          {sortedExams.length === 0 ? (
            <div className="py-10 text-center">
              <Calendar className="mx-auto h-6 w-6 text-slate-600" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-300">No upcoming exams</p>
              <p className="mt-1 text-xs text-slate-500">
                Add test dates to track days remaining and trigger smart reminders.
              </p>
            </div>
          ) : (
            sortedExams.map((exam) => {
              const daysUntil = -diffDaysFromToday(exam.examDate);
              const isUrgent = daysUntil >= 0 && daysUntil <= 7;
              const countdownText =
                daysUntil < 0
                  ? 'Passed'
                  : daysUntil === 0
                    ? 'Today'
                    : daysUntil === 1
                      ? '1 day left'
                      : `${daysUntil} days left`;

              return (
                <div
                  key={exam.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-100 truncate">
                        {exam.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                      {exam.subject} · {formatReadableDate(exam.examDate)} ({exam.examDate})
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        daysUntil < 0
                          ? 'text-slate-500'
                          : isUrgent
                            ? 'text-amber-300'
                            : 'text-sky-300'
                      }`}
                    >
                      {countdownText}
                    </span>

                    <button
                      type="button"
                      onClick={() => onQuickLogSubject(exam.subject)}
                      className="rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                    >
                      Study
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
    </section>
  );
}
