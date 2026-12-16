import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ConfidenceRating, StudySession, ValidationResult } from '../types/study';
import {
  CONFIDENCE_LABELS,
  PRESET_SUBJECTS,
  getTodayDateStr,
  validateStudySessionInput,
} from '../utils/studyCalculations';

interface SessionFormModalProps {
  isOpen: boolean;
  editingSession: StudySession | null;
  prefillSubject?: string;
  prefillMinutes?: number;
  existingSubjects: string[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceRating;
    notes?: string;
  }) => void;
}

const MINUTE_PRESETS = [25, 45, 60, 90, 120];
const CONFIDENCE_VALUES: ConfidenceRating[] = [1, 2, 3, 4, 5];

export function SessionFormModal({
  isOpen,
  editingSession,
  prefillSubject,
  prefillMinutes,
  existingSubjects,
  onClose,
  onSave,
}: SessionFormModalProps) {
  const [date, setDate] = useState(getTodayDateStr());
  const [subject, setSubject] = useState('');
  const [minutes, setMinutes] = useState('45');
  const [confidence, setConfidence] = useState<ConfidenceRating | null>(3);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ValidationResult['errors']>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingSession) {
      setDate(editingSession.date);
      setSubject(editingSession.subject);
      setMinutes(String(editingSession.minutes));
      setConfidence(editingSession.confidence);
      setNotes(editingSession.notes ?? '');
    } else {
      setDate(getTodayDateStr());
      setSubject(prefillSubject ?? '');
      setMinutes(prefillMinutes ? String(prefillMinutes) : '45');
      setConfidence(3);
      setNotes('');
    }
    setErrors({});
  }, [isOpen, editingSession, prefillSubject, prefillMinutes]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subjectSuggestions = Array.from(
    new Set([...existingSubjects, ...PRESET_SUBJECTS])
  ).slice(0, 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStudySessionInput({
      date,
      subject,
      minutes,
      confidence,
    });

    if (!validation.valid || confidence === null) {
      setErrors(validation.errors);
      return;
    }

    onSave({
      id: editingSession?.id,
      date: date.trim(),
      subject: subject.trim(),
      minutes: Math.round(Number(minutes)),
      confidence,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#0F172A] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2
              id="session-modal-title"
              className="font-display text-lg font-semibold text-slate-50"
            >
              {editingSession ? 'Edit Study Session' : 'Log Study Session'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Record date, subject, duration, and confidence rating.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          {/* Date + Minutes row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="session-date"
                className="block text-xs font-medium text-slate-300"
              >
                Date
              </label>
              <input
                id="session-date"
                type="date"
                value={date}
                max={getTodayDateStr()}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
              {errors.date && (
                <p className="mt-1.5 text-xs text-rose-400" role="alert">
                  {errors.date}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="session-minutes"
                className="block text-xs font-medium text-slate-300"
              >
                Minutes studied
              </label>
              <input
                id="session-minutes"
                type="number"
                min={1}
                max={1440}
                step={1}
                placeholder="e.g. 45"
                value={minutes}
                onChange={(e) => {
                  setMinutes(e.target.value);
                  if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              />
              {errors.minutes && (
                <p className="mt-1.5 text-xs text-rose-400" role="alert">
                  {errors.minutes}
                </p>
              )}
            </div>
          </div>

          {/* Quick minute presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-slate-500">Quick duration:</span>
            {MINUTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setMinutes(String(preset));
                  if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                  Number(minutes) === preset
                    ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {preset}m
              </button>
            ))}
          </div>

          {/* Subject input + quick options */}
          <div>
            <label
              htmlFor="session-subject"
              className="block text-xs font-medium text-slate-300"
            >
              Subject
            </label>
            <input
              id="session-subject"
              type="text"
              maxLength={50}
              placeholder="e.g. Science, Mathematics, History"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {subjectSuggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setSubject(item);
                    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    subject.trim().toLowerCase() === item.toLowerCase()
                      ? 'border-sky-400/60 bg-sky-400/15 text-sky-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            {errors.subject && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.subject}
              </p>
            )}
          </div>

          {/* Confidence Rating 1-5 */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">
                Confidence rating (1 to 5)
              </span>
              {confidence !== null && (
                <span className="text-xs text-sky-300 tabular-nums">
                  {confidence}/5 · {CONFIDENCE_LABELS[confidence]}
                </span>
              )}
            </div>
            <div
              role="group"
              aria-label="Confidence rating from 1 to 5"
              className="mt-2 grid grid-cols-5 gap-2"
            >
              {CONFIDENCE_VALUES.map((val) => {
                const selected = confidence === val;
                return (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setConfidence(val);
                      if (errors.confidence) {
                        setErrors((prev) => ({ ...prev, confidence: undefined }));
                      }
                    }}
                    className={`flex flex-col items-center justify-center rounded-lg border py-2.5 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      selected
                        ? val <= 2
                          ? 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                          : val === 3
                            ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                            : 'border-sky-400/70 bg-sky-400/15 text-sky-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <span className="font-mono text-sm font-semibold tabular-nums">{val}</span>
                    <span className="mt-0.5 text-[10px] leading-none opacity-85">
                      {CONFIDENCE_LABELS[val]}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.confidence && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.confidence}
              </p>
            )}
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="session-notes"
              className="block text-xs font-medium text-slate-300"
            >
              Topic or notes <span className="text-slate-500">(optional)</span>
            </label>
            <input
              id="session-notes"
              type="text"
              maxLength={120}
              placeholder="e.g. Organic chemistry reaction mechanisms"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-400 px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {editingSession ? 'Save Changes' : 'Add Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
