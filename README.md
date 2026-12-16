<p align="center">
  <img src="public/assets/aistudio/image_7aa16626_1ce6da64.png" alt="StudyLab Logo" width="160" />
</p>

# StudyLab — Smart Study Planner

A dark-themed personal study planner built to help students log daily study sessions, monitor progress towards a weekly study-hours goal, spot neglected or low-confidence subjects, jot and sketch sticky notes, and stay focused with smart alerts and a distraction-free Focus Mode.

**Live Website:** [https://rehana1701.github.io/StudyLab/](https://rehana1701.github.io/StudyLab/)

## Application Overview

StudyLab turns daily study logs into immediate, actionable insights with zero sign-up required:

- **Rolling 7-Day Tracking**: Calculates weekly study hours across today and the 6 days prior, tracking progress against a customizable weekly target.
- **Confidence & Subject Balance**: Visualizes time spent per subject alongside daily study rhythm and automatically flags the weakest subject based on recorded confidence ratings (1–5).
- **Dynamic Smart Alerts**: Surfaces real-time reminders when a subject hasn't been studied for 3+ days, shows the remaining hours needed to hit the weekly target, highlights low-confidence subjects, and announces upcoming exams (within 7 days) and study session alarms (within 24 hours).
- **Sticky Notes & Sketchpad**: Dedicated **Notes** tab where students can pin color-coded sticky notes, write formulas, and draw diagrams using a pen, highlighter, straight-line tool, and eraser, with an enlarged drawing pad and PNG export.
- **Study Alarms**: Dedicated **Alarms** tab where students can schedule alarms for their next study sessions using quick presets (`+15m`, `+30m`, `+1h`, `7:00 PM`, `Tomorrow 9 AM`) or custom dates/times, repeat daily, test the ring chime, and snooze or jump straight into Focus Mode when an alarm rings.
- **Distraction-Free Tools**: Includes a built-in **Focus Timer** with a Full Screen mode and completion chime, **Exam Countdown** right alongside it on the overview page, and a full-screen **Focus Mode** with sprint countdown/stopwatch timers, notification restrictions, App Settings (curated study apps directory with add/remove options + custom URLs), recurring break & refocus reminders, and synced in-focus notes.
- **Works Immediately Without Login**: Opens straight into the planner with automatic browser persistence (`localStorage`) so study logs, weekly targets, exam countdowns, study alarms, sticky notes, Focus settings, and Focus Mode apps stay saved across page refreshes and browser restarts.

## Screenshots

### Weekly Overview, Smart Alerts & Charts
![StudyLab Dashboard Overview](src/assets/images/dashboard_overview_preview_1796840341119.jpg)

### Saved Session History, Focus Timer, Exam Countdown & Focus Mode
![StudyLab Session History and Focus Tools](src/assets/images/session_history_focus_preview_1796840342841.jpg)

## Features

- **Add Study Session (F1)**: Form with validation for date, subject, positive minutes studied, confidence rating (1–5), and optional topic notes. Rejects blank fields, non-positive or >24h durations, invalid calendar dates, and future dates.
- **Saved History (F2)**: Newest-first session history saved locally in the browser (`localStorage`) so data remains after refreshing or reopening with no account required.
- **Edit & Delete (F3)**: Edit or delete any saved record (with an Undo option) and immediately recalculate dashboard totals, charts, goal progress, and alerts.
- **Filter & Search (F4)**: Filter records by search text, subject category, date range (From / To), or the last 7 days.
- **Goal & Dashboard (F5)**: Editable weekly study-hours target, 7-day study total, weakest subject indicator, progress bar, Study Time per Subject chart, and 7-day Daily Rhythm chart.
- **Smart Alerts (F6)**: Dynamic date- and goal-aware alerts for neglected subjects (3+ days without study), remaining hours towards the weekly target, low confidence subjects, upcoming exams, upcoming study alarms, and active study streaks (with a gentle chime when new alerts trigger).
- **Bonus Features**: Built-in **Focus Timer** (with Full Screen mode & sprint completion chime), **Exam Countdown** widget, dedicated **Alarms** tab (custom date/time or quick presets, repeat daily, ringing alarm modal with Snooze & Start Focus Mode), Sticky Notes & Sketchpad (**Notes** tab with write/draw modes, straight-line tool, enlarged canvas, and PNG export), upgraded **Focus Mode** (full-screen mode, sprint timer, notification restrictions, App Settings with study app library add/remove, break & refocus reminders, and Focus Notes), and independent Snow & Cursor Glow footer toggles.

## Deploying to GitHub Pages

1. Make sure the repository (`rehana1701/StudyLab`) is **Public** under **Settings → General → Danger Zone**.
2. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` automatically runs `.github/workflows/deploy.yml`:
   - **Install dependencies**: `npm install --legacy-peer-deps`
   - **Build command**: `npm run build`
   - **Publish directory**: `./dist`
4. Your live site is served at **[https://rehana1701.github.io/StudyLab/](https://rehana1701.github.io/StudyLab/)** and runs completely in the browser using `localStorage` with no login, backend, or API keys required.

## AI Tools, App Builders & Libraries Used

- **AI Tool / App Builder**: Google AI Studio (Gemini)
- **Frontend Framework**: React 19, TypeScript
- **Build Tool**: Vite 8 (`@vitejs/plugin-react`)
- **Styling & Typography**: Tailwind CSS v4 (`@tailwindcss/vite`), Google Fonts (`Outfit`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Icons**: Lucide React (`lucide-react`)
- **Browser Persistence**: `localStorage` (automatic local saving with cross-tab sync, no login required)
- **Hosting**: GitHub Pages ([https://rehana1701.github.io/StudyLab/](https://rehana1701.github.io/StudyLab/))

## Running the Application Locally

> **Tip:** You can also open the live app directly at **[https://rehana1701.github.io/StudyLab/](https://rehana1701.github.io/StudyLab/)** with no installation required.

### Prerequisites
- Node.js 20+ (Node 22 LTS recommended)

### Steps
```bash
# 1. Clone the repository
git clone https://github.com/rehana1701/StudyLab.git
cd StudyLab

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Start the development server (runs at http://localhost:3000)
npm run dev

# 4. Build for production (outputs to ./dist)
npm run build
```

## Author

- **GitHub**: [@rehana1701](https://github.com/rehana1701)
- **Live Site**: [https://rehana1701.github.io/StudyLab/](https://rehana1701.github.io/StudyLab/)
- **Backup netlify link**: [https://https://rstudylab.netlify.app/](https://rstudylab.netlify.app/)
