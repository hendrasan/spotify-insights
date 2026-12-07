# Spotify Insights

A client-side web app for exploring your Spotify Extended Streaming History. Upload individual JSON files or your entire unzipped Spotify export folder to inspect listening totals, streaks, monthly trends, habits, and searchable leaderboards.

Everything runs locally in your browser using a Web Worker. No files or listening data are uploaded to any server.

## Features

- **100% Local Processing**: Parses large multi-year archives in a browser Web Worker (`src/lib/parser.worker.ts`) with live progress and automatic deduplication.
- **Multi-Year & Split-File Support**: Drop individual JSON files or the whole unzipped `Spotify Extended Streaming History` folder. Automatically merges split year files (such as `2026.json` + `2026_1.json`), skips video history and non-JSON files, and alerts you if a split part appears to be missing.
- **Interactive Sample Report**: Preview the full dashboard with built-in demo data while waiting for Spotify to prepare your export.
- **Global Filters**: Filter by year (`All years` or any individual year), timezone, quick-skip threshold (`<15s` to `<60s` or off), playback mode (`All`, `Shuffle`, `Sequential`), and primary metric (`Time` or `Plays`).
- **Analytics Sections**:
  - **Overview**: Total hours, plays, unique tracks and artists, active days, completion rate, first/last plays, longest marathon session, and overall habits.
  - **Calendar & Monthly Evolution**: 365-day activity grid, active/quiet streaks, monthly combo chart, and an **Artist & Song of the month** vertical timeline.
  - **Discovery & Artist Loyalty**: Explorer vs. comfort zone chart, top 8 artist rank race, one-hit wonders, deep cuts loyalty, and full-album sessions.
  - **Deep Listening Habits & Obsessions**: Day streaks, year-round staples matrix, single-day binges, flash obsessions, manual go-tos & instant replays, and dormant comebacks.
  - **Session & Playback Quirks**: Session openers & closers, tracks you never skip, and signature back-to-back song pairings.
  - **Top Artists & Leaderboards**: Interactive Top 10 artists list, searchable/sortable Tracks, Artists, and Albums tables, plus **Artist** and **Track** deep-dive modals.
- **Light & Dark Themes**: Clean light-first UI with a neutral dark mode toggle.

## How to Get Your Spotify Data

1. Open [spotify.com/account/privacy](https://www.spotify.com/account/privacy/) in a web browser and sign in (data requests are not available inside the mobile app).
2. Scroll to **Download your data**.
3. Untick **Account data**, tick **Extended streaming history**, and submit your request.
4. Confirm the request via Spotify's confirmation email.
5. Wait for the download email (typically 2 to 3 weeks, up to 30 days).
6. Unzip the archive and drop the folder or `Streaming_History_Audio_*.json` files into the app.

## Tech Stack

- [Svelte 5](https://svelte.dev/) (runes) + TypeScript
- [Vite](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [Chart.js](https://www.chartjs.org/)
- [@lucide/svelte](https://lucide.dev/)

## Local Development

### Prerequisites

- Node.js 20+ and npm

### Setup & Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check Svelte and TypeScript
npm run check

# Build for production
npm run build

# Preview production build locally
npm run preview
```

## Project Structure

```text
src/
├── App.svelte                      # Root app state, worker orchestration, modals
├── app.css                         # Design tokens (light/dark), typography, motion rules
├── main.ts                         # Entry point
└── lib/
    ├── analytics.ts                # Pure analytics engine across all sections
    ├── chart-theme.ts              # Theme-aware Chart.js styling helpers
    ├── file-utils.ts               # Folder traversal, filename classification, split-file detection
    ├── format.ts                   # Duration, date, and metric formatters
    ├── parser.worker.ts            # Web Worker for non-blocking JSON parsing and deduplication
    ├── sample-data.ts              # Deterministic synthetic 2025 demo archive generator
    ├── toast.svelte.ts             # Reactive toast store (pauses on hidden tab)
    ├── types.ts                    # Shared TypeScript interfaces
    └── components/
        ├── ArtistModal.svelte      # Artist deep-dive modal
        ├── ChartCanvas.svelte      # Reactive Chart.js wrapper
        ├── DashboardHeader.svelte  # Sticky controls, filters, and section nav
        ├── FilesModal.svelte       # Loaded archive inspector and file management
        ├── LandingScreen.svelte    # Upload dropzone, sample trigger, and guide accordion
        ├── Modal.svelte            # Reusable accessible dialog primitive
        ├── SegmentedControl.svelte # Sliding-thumb segmented control
        ├── Toaster.svelte          # Toast notification stack
        ├── TrackModal.svelte       # Track deep-dive modal
        ├── TutorialSteps.svelte    # Step-by-step Spotify data request guide
        └── sections/
            ├── OverviewSection.svelte
            ├── CalendarSection.svelte
            ├── DiscoverySection.svelte
            ├── HabitsSection.svelte
            ├── QuirksSection.svelte
            └── LeaderboardsSection.svelte
```
