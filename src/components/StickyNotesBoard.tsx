import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eraser,
  Highlighter,
  Maximize2,
  Minus,
  Pen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  StickyNote as StickyNoteIcon,
  Trash2,
  X,
} from 'lucide-react';
import { NoteMode, NoteStroke, StickyNote, StickyNoteColor } from '../types/study';
import { PRESET_SUBJECTS } from '../utils/studyCalculations';
import { exportNoteSketchPng, StickyNoteCanvas } from './StickyNoteCanvas';

interface StickyNotesBoardProps {
  notes: StickyNote[];
  existingSubjects: string[];
  onCreateNote: (color?: StickyNoteColor, mode?: NoteMode) => StickyNote;
  onUpdateNote: (id: string, patch: Partial<Omit<StickyNote, 'id' | 'createdAt'>>) => void;
  onDeleteNote: (id: string) => void;
}

const NOTE_THEMES: Record<
  StickyNoteColor,
  {
    label: string;
    card: string;
    topStrip: string;
    swatch: string;
  }
> = {
  sky: {
    label: 'Ice Blue',
    card: 'border-sky-400/30 bg-sky-950/25',
    topStrip: 'bg-sky-400/70',
    swatch: 'bg-sky-400',
  },
  amber: {
    label: 'Warm Amber',
    card: 'border-amber-400/30 bg-amber-950/20',
    topStrip: 'bg-amber-400/75',
    swatch: 'bg-amber-400',
  },
  emerald: {
    label: 'Mint Sage',
    card: 'border-emerald-400/30 bg-emerald-950/20',
    topStrip: 'bg-emerald-400/70',
    swatch: 'bg-emerald-400',
  },
  rose: {
    label: 'Soft Rose',
    card: 'border-rose-400/30 bg-rose-950/20',
    topStrip: 'bg-rose-400/70',
    swatch: 'bg-rose-400',
  },
  slate: {
    label: 'Slate Ink',
    card: 'border-slate-700/90 bg-slate-900/75',
    topStrip: 'bg-slate-400/60',
    swatch: 'bg-slate-400',
  },
};

const INK_COLORS = [
  { label: 'Chalk White', value: '#F8FAFC' },
  { label: 'Sky Blue', value: '#38BDF8' },
  { label: 'Warm Amber', value: '#FBBF24' },
  { label: 'Mint Green', value: '#34D399' },
  { label: 'Coral Rose', value: '#FB7185' },
];

const STROKE_SIZES = [
  { label: 'Fine', width: 2.2 },
  { label: 'Medium', width: 4 },
  { label: 'Bold', width: 7 },
];

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function StickyNotesBoard({
  notes,
  existingSubjects,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
}: StickyNotesBoardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [viewFilter, setViewFilter] = useState<'all' | 'pinned' | 'sketches'>('all');

  // Active drawing brush settings (shared across board so drawing feels effortless)
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser' | 'line'>('pen');
  const [inkColor, setInkColor] = useState('#38BDF8');
  const [strokeWidth, setStrokeWidth] = useState(4);

  // Expanded modal note id & layout ('canvas' = huge full-width drawing pad, 'split' = notes + drawing)
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [expandedLayout, setExpandedLayout] = useState<'canvas' | 'split'>('canvas');

  useEffect(() => {
    if (!expandedNoteId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedNoteId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expandedNoteId]);

  const allSubjects = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of [...existingSubjects, ...PRESET_SUBJECTS]) {
      const trimmed = s.trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    for (const n of notes) {
      const trimmed = (n.subject || '').trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [existingSubjects, notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((note) => {
        if (viewFilter === 'pinned' && !note.pinned) return false;
        if (viewFilter === 'sketches' && note.strokes.length === 0) return false;
        if (
          subjectFilter !== 'ALL' &&
          (note.subject || '').trim().toLowerCase() !== subjectFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${note.title} ${note.content} ${note.subject || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, searchQuery, subjectFilter, viewFilter]);

  const expandedNote = useMemo(
    () => notes.find((n) => n.id === expandedNoteId) ?? null,
    [notes, expandedNoteId]
  );

  const handleAddNote = (mode: NoteMode = 'both') => {
    const colorOrder: StickyNoteColor[] = ['amber', 'sky', 'emerald', 'rose', 'slate'];
    const nextColor = colorOrder[notes.length % colorOrder.length];
    onCreateNote(nextColor, mode);
  };

  const renderDrawToolbar = (note: StickyNote) => (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/75 px-2.5 py-2">
      {/* Tool mode: Pen / Highlighter / Eraser / Straight Line */}
      <div className="flex items-center gap-1" role="group" aria-label="Drawing tool">
        <button
          type="button"
          onClick={() => setTool('pen')}
          title="Pen"
          aria-label="Pen tool"
          className={`rounded-md p-1.5 transition-colors cursor-pointer ${
            tool === 'pen'
              ? 'bg-sky-400/20 text-sky-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Pen className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTool('highlighter')}
          title="Highlighter"
          aria-label="Highlighter tool"
          className={`rounded-md p-1.5 transition-colors cursor-pointer ${
            tool === 'highlighter'
              ? 'bg-sky-400/20 text-sky-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTool('eraser')}
          title="Eraser"
          aria-label="Eraser tool"
          className={`rounded-md p-1.5 transition-colors cursor-pointer ${
            tool === 'eraser'
              ? 'bg-sky-400/20 text-sky-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setTool('line')}
          title="Straight line (hold Shift to snap angles)"
          aria-label="Straight line tool"
          className={`rounded-md p-1.5 transition-colors cursor-pointer ${
            tool === 'line'
              ? 'bg-sky-400/20 text-sky-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Minus className="h-3.5 w-3.5 -rotate-45" aria-hidden="true" />
        </button>
      </div>

      {/* Ink colors */}
      <div className="flex items-center gap-1.5" role="group" aria-label="Ink color">
        {INK_COLORS.map((swatch) => {
          const active = inkColor === swatch.value && tool !== 'eraser';
          return (
            <button
              key={swatch.value}
              type="button"
              onClick={() => {
                setInkColor(swatch.value);
                if (tool === 'eraser') setTool('pen');
              }}
              aria-label={swatch.label}
              title={swatch.label}
              className={`h-4 w-4 rounded-full transition-transform cursor-pointer ${
                active ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-950 scale-110' : 'opacity-80 hover:opacity-100'
              }`}
              style={{ backgroundColor: swatch.value }}
            />
          );
        })}
      </div>

      {/* Stroke width + Undo / Clear */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1 border-r border-slate-800 pr-1.5" role="group" aria-label="Brush size">
          {STROKE_SIZES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setStrokeWidth(s.width)}
              title={`${s.label} stroke`}
              aria-label={`${s.label} stroke`}
              className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors cursor-pointer ${
                strokeWidth === s.width
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className="rounded-full bg-current"
                style={{ width: s.width + 2, height: s.width + 2 }}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={note.strokes.length === 0}
          onClick={() =>
            onUpdateNote(note.id, { strokes: note.strokes.slice(0, -1) })
          }
          title="Undo last stroke"
          aria-label="Undo last stroke"
          className="rounded-md p-1.5 text-slate-400 transition-colors hover:text-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={note.strokes.length === 0}
          onClick={() => onUpdateNote(note.id, { strokes: [] })}
          className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        >
          Clear
        </button>

        {expandedNoteId !== note.id && (
          <button
            type="button"
            onClick={() => {
              setExpandedLayout('canvas');
              setExpandedNoteId(note.id);
            }}
            title="Enlarge drawing pad"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px] font-medium text-sky-300 transition-colors hover:border-sky-400/50 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            <span>Enlarge</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <section id="notes" aria-labelledby="notes-heading" className="space-y-6">
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id="notes-heading"
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 [text-wrap:balance]"
          >
            Sticky Notes &amp; Sketchpad
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Write key formulas, pin study reminders, or draw quick diagrams—saved automatically in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleAddNote('draw')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pen className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span>New Sketch Note</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddNote('both')}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Sticky Note</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-slate-900/70 p-4 backdrop-blur-sm md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sticky notes or subjects..."
              aria-label="Search sticky notes"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pr-3 pl-9 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter notes by subject"
            className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs sm:text-sm text-slate-200 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
          >
            <option value="ALL">All Subjects</option>
            {allSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Note filter"
            className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950/80 p-0.5"
          >
            {(
              [
                ['all', 'All'],
                ['pinned', 'Pinned'],
                ['sketches', 'With Drawings'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewFilter(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewFilter === key
                    ? 'bg-sky-400/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-400 tabular-nums">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'}
          </span>
        </div>
      </div>

      {/* Empty State or Sticky Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
          <StickyNoteIcon className="h-8 w-8 text-sky-300/80" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold text-slate-100">
            {notes.length === 0 ? 'Your sticky note board is empty' : 'No matching sticky notes'}
          </h2>
          <p className="mt-1 max-w-md text-xs sm:text-sm text-slate-400">
            {notes.length === 0
              ? 'Create a sticky note to jot down key formulas, revision checklists, or hand-drawn diagrams.'
              : 'Try clearing your search or switching subject filters.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (notes.length === 0) {
                handleAddNote('both');
              } else {
                setSearchQuery('');
                setSubjectFilter('ALL');
                setViewFilter('all');
              }
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-sky-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{notes.length === 0 ? 'Create First Sticky Note' : 'Show All Notes'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 items-start">
          {filteredNotes.map((note) => {
            const theme = NOTE_THEMES[note.color];
            const showText = note.mode === 'text' || note.mode === 'both';
            const showDraw = note.mode === 'draw' || note.mode === 'both';

            return (
              <article
                key={note.id}
                className={`relative flex flex-col overflow-hidden rounded-xl border backdrop-blur-sm transition-colors ${theme.card}`}
              >
                {/* Sticky note top tape strip */}
                <div className={`h-1 w-full ${theme.topStrip}`} aria-hidden="true" />

                <div className="flex flex-col gap-3 p-4">
                  {/* Title & Quick Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <input
                      type="text"
                      value={note.title}
                      onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
                      placeholder="Sticky note title..."
                      aria-label="Note title"
                      className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-display text-base font-semibold text-slate-100 placeholder:text-slate-500 hover:border-slate-700/70 focus:border-sky-400/60 focus:bg-slate-950/60 focus:outline-none"
                    />

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateNote(note.id, { pinned: !note.pinned })}
                        title={note.pinned ? 'Unpin note' : 'Pin note to top'}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note to top'}
                        className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                          note.pinned
                            ? 'bg-sky-400/15 text-sky-300'
                            : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setExpandedLayout(note.mode === 'draw' ? 'canvas' : 'split');
                          setExpandedNoteId(note.id);
                        }}
                        title="Enlarge note and drawing pad"
                        aria-label="Enlarge sticky note"
                        className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-200 cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        title="Delete sticky note"
                        aria-label="Delete sticky note"
                        className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Clean unboxed metadata + mode switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <select
                        value={note.subject || ''}
                        onChange={(e) =>
                          onUpdateNote(note.id, {
                            subject: e.target.value || undefined,
                          })
                        }
                        aria-label="Note subject"
                        className="max-w-[130px] truncate rounded bg-transparent py-0.5 text-xs font-medium text-slate-300 hover:text-sky-300 focus:bg-slate-950 focus:outline-none cursor-pointer"
                      >
                        <option value="" className="bg-slate-950 text-slate-300">
                          General Note
                        </option>
                        {allSubjects.map((subj) => (
                          <option key={subj} value={subj} className="bg-slate-950 text-slate-100">
                            {subj}
                          </option>
                        ))}
                      </select>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums whitespace-nowrap">
                        {formatRelativeTime(note.updatedAt)}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="Sticky note mode"
                      className="inline-flex items-center rounded-md border border-slate-800/90 bg-slate-950/70 p-0.5"
                    >
                      {(
                        [
                          ['text', 'Write'],
                          ['draw', 'Draw'],
                          ['both', 'Both'],
                        ] as const
                      ).map(([modeKey, modeLabel]) => (
                        <button
                          key={modeKey}
                          type="button"
                          onClick={() => onUpdateNote(note.id, { mode: modeKey })}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            note.mode === modeKey
                              ? 'bg-sky-400/20 text-sky-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {modeLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Text Note Editor */}
                  {showText && (
                    <textarea
                      value={note.content}
                      onChange={(e) => onUpdateNote(note.id, { content: e.target.value })}
                      placeholder="Write important notes, formulas, or to-do reminders..."
                      aria-label="Note content"
                      rows={note.mode === 'text' ? 6 : 3}
                      className="w-full resize-y rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 text-xs sm:text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                    />
                  )}

                  {/* Drawing Sketchpad */}
                  {showDraw && (
                    <div className="space-y-2">
                      {renderDrawToolbar(note)}
                      <StickyNoteCanvas
                        strokes={note.strokes}
                        onChangeStrokes={(nextStrokes: NoteStroke[]) =>
                          onUpdateNote(note.id, { strokes: nextStrokes })
                        }
                        inkColor={inkColor}
                        strokeWidth={strokeWidth}
                        tool={tool}
                        className="aspect-[16/10] w-full"
                        ariaLabel={`Drawing canvas for ${note.title || 'sticky note'}`}
                      />
                    </div>
                  )}

                  {/* Sticky Color Selector + Sketch Export */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5" role="group" aria-label="Sticky note color">
                      {(Object.keys(NOTE_THEMES) as StickyNoteColor[]).map((cKey) => {
                        const t = NOTE_THEMES[cKey];
                        const isSelected = note.color === cKey;
                        return (
                          <button
                            key={cKey}
                            type="button"
                            onClick={() => onUpdateNote(note.id, { color: cKey })}
                            title={t.label}
                            aria-label={`Set color ${t.label}`}
                            className={`h-3.5 w-3.5 rounded-full transition-transform cursor-pointer ${t.swatch} ${
                              isSelected
                                ? 'ring-2 ring-slate-100 ring-offset-1 ring-offset-slate-950 scale-110'
                                : 'opacity-65 hover:opacity-100'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {note.strokes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => exportNoteSketchPng(note.strokes, note.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>Save PNG</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Enlarged Sticky Note & Sketchpad Modal */}
      {expandedNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="expanded-note-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpandedNoteId(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-5 backdrop-blur-sm"
        >
          <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] shadow-2xl">
            <div className={`h-1.5 w-full ${NOTE_THEMES[expandedNote.color].topStrip}`} />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-5">
              <input
                id="expanded-note-title"
                type="text"
                value={expandedNote.title}
                onChange={(e) => onUpdateNote(expandedNote.id, { title: e.target.value })}
                placeholder="Sticky note title..."
                aria-label="Expanded note title"
                className="min-w-[180px] flex-1 rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-lg font-semibold text-slate-50 focus:border-sky-400/60 focus:bg-slate-950 focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Enlarged view mode"
                  className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950/80 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedLayout('canvas')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      expandedLayout === 'canvas'
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Full Drawing
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedLayout('split')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      expandedLayout === 'split'
                        ? 'bg-sky-400/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Notes + Drawing
                  </button>
                </div>

                {expandedNote.strokes.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      exportNoteSketchPng(expandedNote.strokes, expandedNote.title)
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save PNG</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setExpandedNoteId(null)}
                  aria-label="Close enlarged note"
                  className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {expandedLayout === 'canvas' ? (
                <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-3">
                  {renderDrawToolbar(expandedNote)}
                  <StickyNoteCanvas
                    strokes={expandedNote.strokes}
                    onChangeStrokes={(nextStrokes: NoteStroke[]) =>
                      onUpdateNote(expandedNote.id, { strokes: nextStrokes })
                    }
                    inkColor={inkColor}
                    strokeWidth={strokeWidth}
                    tool={tool}
                    className="aspect-[16/10] max-h-[70vh] w-full"
                    ariaLabel={`Full-size drawing canvas for ${expandedNote.title || 'sticky note'}`}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-4 flex flex-col gap-2">
                    <label htmlFor="expanded-note-textarea" className="text-xs font-medium text-slate-400">
                      Written Notes
                    </label>
                    <textarea
                      id="expanded-note-textarea"
                      value={expandedNote.content}
                      onChange={(e) =>
                        onUpdateNote(expandedNote.id, { content: e.target.value })
                      }
                      placeholder="Write detailed study notes, key definitions, or formulas..."
                      className="min-h-[220px] lg:min-h-[420px] w-full flex-1 resize-none rounded-lg border border-slate-800 bg-slate-950/75 p-3.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                    />
                  </div>

                  <div className="lg:col-span-8 flex flex-col gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      Drawing Pad
                    </span>
                    {renderDrawToolbar(expandedNote)}
                    <StickyNoteCanvas
                      strokes={expandedNote.strokes}
                      onChangeStrokes={(nextStrokes: NoteStroke[]) =>
                        onUpdateNote(expandedNote.id, { strokes: nextStrokes })
                      }
                      inkColor={inkColor}
                      strokeWidth={strokeWidth}
                      tool={tool}
                      className="aspect-[16/10] w-full"
                      ariaLabel={`Expanded drawing canvas for ${expandedNote.title || 'sticky note'}`}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
