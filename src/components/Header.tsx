import { Plus } from 'lucide-react';

export type NavSection = 'overview' | 'history' | 'timer' | 'exams' | 'alarms' | 'notes';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenNewSession: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'Session Log' },
  { id: 'timer', label: 'Focus Timer' },
  { id: 'exams', label: 'Exams' },
  { id: 'alarms', label: 'Alarms' },
  { id: 'notes', label: 'Notes' },
];

export function Header({
  activeSection,
  onNavigate,
  onOpenNewSession,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090E1A]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Brand logo + wordmark */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('overview');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm"
        >
          <img
            src="./assets/aistudio/image_7aa16626_1ce6da64_1ce6da64.png"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-8 w-8 object-contain shrink-0 drop-shadow-[0_0_8px_rgba(186,230,253,0.45)]"
          />
          <span>StudyLab</span>
        </a>

        {/* Zone 2: Concise single-line text nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm ${
                  isActive
                    ? 'text-sky-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-px bg-sky-400"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenNewSession}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-sm shadow-sky-500/20 transition-colors duration-150 hover:bg-sky-300 active:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090E1A]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log Session</span>
          </button>
        </div>
      </div>
    </header>
  );
}
