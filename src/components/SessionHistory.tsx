import { Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { FilterState, StudySession } from '../types/study';
import {
  CONFIDENCE_LABELS,
  filterSessions,
  formatHoursDecimal,
  formatMinutesAsHoursAndMinutes,
  formatReadableDate,
} from '../utils/studyCalculations';

interface SessionHistoryProps {
  sessions: StudySession[];
  subjects: string[];
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (id: string) => void;
  onOpenNewSession: () => void;
  onResetSampleData: () => void;
}

export function SessionHistory({
  sessions,
  subjects,
  filters,
  onChangeFilters,
  onEditSession,
  onDeleteSession,
  onOpenNewSession,
  onResetSampleData,
}: SessionHistoryProps) {
  const filtered = filterSessions(sessions, filters);
  const filteredTotalMinutes = filtered.reduce((acc, s) => acc + s.minutes, 0);

  const hasActiveFilters =
    filters.searchQuery.trim() !== '' ||
    filters.subject !== 'ALL' ||
    filters.dateFrom !== '' ||
    filters.dateTo !== '' ||
    filters.windowScope !== 'all';

  const clearFilters = () => {
    onChangeFilters({
      searchQuery: '',
      subject: 'ALL',
      dateFrom: '',
      dateTo: '',
      windowScope: 'all',
    });
  };

  const getConfidenceColorClass = (confidence: number) => {
    if (confidence <= 2) return 'text-rose-300';
    if (confidence === 3) return 'text-amber-300';
    return 'text-emerald-300';
  };

  return (
    <section
      id="history"
      aria-labelledby="history-heading"
      className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-5 sm:p-6 backdrop-blur-sm"
    >
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="history-heading" className="font-display text-lg font-semibold text-slate-100">
            Saved Session History
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            Showing {filtered.length} of {sessions.length}{' '}
            {sessions.length === 1 ? 'session' : 'sessions'} ·{' '}
            {formatMinutesAsHoursAndMinutes(filteredTotalMinutes)} (
            {formatHoursDecimal(filteredTotalMinutes)} hrs)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onResetSampleData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Restore Sample Data</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-400/20 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar (F4) */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-y border-slate-800/80 py-4 md:grid-cols-12">
        {/* Search box */}
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <label htmlFor="history-search" className="sr-only">
            Search sessions
          </label>
          <input
            id="history-search"
            type="text"
            placeholder="Search subject, notes, or date..."
            value={filters.searchQuery}
            onChange={(e) =>
              onChangeFilters({ ...filters, searchQuery: e.target.value })
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pr-8 pl-9 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, searchQuery: '' })}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Subject filter */}
        <div className="md:col-span-3">
          <label htmlFor="filter-subject" className="sr-only">
            Filter by subject
          </label>
          <select
            id="filter-subject"
            value={filters.subject}
            onChange={(e) =>
              onChangeFilters({ ...filters, subject: e.target.value })
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          >
            <option value="ALL">All subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        {/* Date range From / To */}
        <div className="grid grid-cols-2 gap-2 md:col-span-3">
          <div>
            <label htmlFor="filter-date-from" className="sr-only">
              From date
            </label>
            <input
              id="filter-date-from"
              type="date"
              aria-label="From date"
              title="From date"
              value={filters.dateFrom}
              onChange={(e) =>
                onChangeFilters({ ...filters, dateFrom: e.target.value })
              }
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>
          <div>
            <label htmlFor="filter-date-to" className="sr-only">
              To date
            </label>
            <input
              id="filter-date-to"
              type="date"
              aria-label="To date"
              title="To date"
              value={filters.dateTo}
              onChange={(e) =>
                onChangeFilters({ ...filters, dateTo: e.target.value })
              }
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>
        </div>

        {/* Window scope toggle */}
        <div className="flex items-center justify-between gap-2 md:col-span-2 md:justify-end">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, windowScope: 'all' })}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filters.windowScope === 'all'
                  ? 'bg-sky-400/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => onChangeFilters({ ...filters, windowScope: 'week' })}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filters.windowScope === 'week'
                  ? 'bg-sky-400/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              7 Days
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 hover:underline whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty States or Data Views */}
      {sessions.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-slate-200">No study sessions saved yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Add your first study session to see history, subject charts, and weekly progress.
          </p>
          <button
            type="button"
            onClick={onOpenNewSession}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log First Entry</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            No sessions match your current filters
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Try clearing the search term, subject filter, or date range.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="mt-2 hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Subject</th>
                  <th className="py-3 px-4 font-medium">Topic / Notes</th>
                  <th className="py-3 px-4 text-right font-medium">Duration</th>
                  <th className="py-3 px-4 text-right font-medium">Confidence</th>
                  <th className="py-3 pl-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((session) => (
                  <tr
                    key={session.id}
                    className="transition-colors hover:bg-slate-800/35"
                  >
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span className="text-slate-200 font-medium">
                        {formatReadableDate(session.date)}
                      </span>
                      <span className="ml-2 font-mono text-xs text-slate-500 tabular-nums">
                        {session.date}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-100 whitespace-nowrap">
                      {session.subject}
                    </td>
                    <td className="py-3 px-4 text-slate-400 max-w-xs truncate">
                      {session.notes ? session.notes : <span className="text-slate-600">—</span>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-200 tabular-nums whitespace-nowrap">
                      {session.minutes}m
                      <span className="ml-1.5 text-xs text-slate-500">
                        ({formatMinutesAsHoursAndMinutes(session.minutes)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${getConfidenceColorClass(
                          session.confidence
                        )}`}
                      >
                        {session.confidence}/5
                      </span>
                      <span className="ml-1.5 text-xs text-slate-400">
                        · {CONFIDENCE_LABELS[session.confidence]}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditSession(session)}
                          aria-label={`Edit ${session.subject} session on ${session.date}`}
                          className="rounded-md p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-sky-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label={`Delete ${session.subject} session on ${session.date}`}
                          className="rounded-md p-2 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="mt-3 divide-y divide-slate-800/70 md:hidden">
            {filtered.map((session) => (
              <div key={session.id} className="py-3.5 first:pt-2 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-medium text-slate-100 truncate">
                      {session.subject}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 tabular-nums">
                      <span>{formatReadableDate(session.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{session.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-200">
                        {session.minutes}m ({formatMinutesAsHoursAndMinutes(session.minutes)})
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${getConfidenceColorClass(
                      session.confidence
                    )}`}
                  >
                    {session.confidence}/5 · {CONFIDENCE_LABELS[session.confidence]}
                  </span>
                </div>

                {session.notes && (
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {session.notes}
                  </p>
                )}

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditSession(session)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-sky-300 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 py-2 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
