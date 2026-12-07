<script lang="ts">
  import { AlertTriangle, Plus, Upload, Eye, ArrowLeft } from '@lucide/svelte';
  import ParseWorker from './lib/parser.worker?worker';
  import type { ParseWorkerMessage, ParseWorkerRequest } from './lib/parser.worker';
  import { computeAnalytics, extractAvailableYears, mergeAndDedupeEvents } from './lib/analytics';
  import { analyzeSplitFileHints, extractFilesFromDataTransfer } from './lib/file-utils';
  import { generateSampleArchive } from './lib/sample-data';
  import { toast } from './lib/toast.svelte';
  import type {
    ArtistStat,
    FilterState,
    MonthStat,
    ParsedFileSummary,
    RawStreamEvent,
    TrackStat,
  } from './lib/types';

  import Toaster from './lib/components/Toaster.svelte';
  import Modal from './lib/components/Modal.svelte';
  import TutorialSteps from './lib/components/TutorialSteps.svelte';
  import LandingScreen from './lib/components/LandingScreen.svelte';
  import DashboardHeader from './lib/components/DashboardHeader.svelte';
  import FilesModal from './lib/components/FilesModal.svelte';
  import ArtistModal from './lib/components/ArtistModal.svelte';
  import TrackModal from './lib/components/TrackModal.svelte';
  import MonthModal from './lib/components/MonthModal.svelte';
  import OverviewSection from './lib/components/sections/OverviewSection.svelte';
  import CalendarSection from './lib/components/sections/CalendarSection.svelte';
  import DiscoverySection from './lib/components/sections/DiscoverySection.svelte';
  import HabitsSection from './lib/components/sections/HabitsSection.svelte';
  import QuirksSection from './lib/components/sections/QuirksSection.svelte';
  import LeaderboardsSection from './lib/components/sections/LeaderboardsSection.svelte';

  // Theme state (persisted, defaults to crisp editorial light)
  let theme = $state<'light' | 'dark'>(
    typeof localStorage !== 'undefined' && localStorage.getItem('ln-theme') === 'dark' ? 'dark' : 'light',
  );

  $effect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('ln-theme', theme);
    } catch {
      // Ignore storage errors
    }
  });

  function toggleTheme() {
    theme = theme === 'dark' ? 'light' : 'dark';
  }

  // Archive data state
  let rawEvents = $state<RawStreamEvent[]>([]);
  let loadedFiles = $state<ParsedFileSummary[]>([]);
  let duplicatesRemoved = $state(0);
  let isSampleMode = $state(false);

  // Filter state
  let filters = $state<FilterState>({
    year: 'all',
    tz: 'local',
    skipSec: 30,
    mode: 'all',
    metric: 'time',
  });

  // UI state
  let parsing = $state<{
    active: boolean;
    fileIndex: number;
    totalFiles: number;
    fileName: string;
    parsedRows: number;
  }>({
    active: false,
    fileIndex: 0,
    totalFiles: 0,
    fileName: '',
    parsedRows: 0,
  });

  let filesModalOpen = $state(false);
  let guideModalOpen = $state(false);
  let inspectedArtist = $state<ArtistStat | null>(null);
  let inspectedTrack = $state<TrackStat | null>(null);
  let inspectedMonthKey = $state<string | null>(null);
  let inspectedMonthMode = $state<'artists' | 'tracks'>('tracks');
  let hintsDismissed = $state(false);
  let activeSection = $state('sec-overview');
  let dashDragging = $state(false);
  let dashDragDepth = 0;

  let fileInputEl: HTMLInputElement | null = $state(null);
  let folderInputEl: HTMLInputElement | null = $state(null);
  let pendingAppend = false;

  // Derived analytics
  let availableYears = $derived(extractAvailableYears(rawEvents, filters.tz, filters.skipSec));

  // Reset year filter to 'all' if current year no longer exists in archive
  $effect(() => {
    if (filters.year !== 'all' && availableYears.length > 0) {
      const exists = availableYears.some((y) => y.year === filters.year);
      if (!exists) filters.year = 'all';
    }
  });

  let analytics = $derived(rawEvents.length > 0 ? computeAnalytics(rawEvents, filters) : null);
  let splitHints = $derived(analyzeSplitFileHints(loadedFiles));
  let includedFileCount = $derived(loadedFiles.filter((f) => f.included).length);

  let dateRangeLabel = $derived(
    analytics ? `${analytics.firstEvent.dateKey} to ${analytics.lastEvent.dateKey}` : 'No matching plays',
  );

  // Keep inspectedArtist / inspectedTrack / inspectedMonth fresh when filters change
  let currentInspectedArtist = $derived(
    inspectedArtist && analytics ? (analytics.artistsMap.get(inspectedArtist.artist) ?? null) : null,
  );
  let currentInspectedTrack = $derived(
    inspectedTrack && analytics ? (analytics.tracksMap.get(inspectedTrack.trackKey) ?? null) : null,
  );
  let currentInspectedMonth = $derived(
    inspectedMonthKey && analytics
      ? (analytics.months.find((m) => m.monthKey === inspectedMonthKey) ?? null)
      : null,
  );

  function openArtist(artist: ArtistStat) {
    inspectedTrack = null;
    inspectedMonthKey = null;
    inspectedArtist = artist;
  }

  function openTrack(track: TrackStat) {
    inspectedArtist = null;
    inspectedMonthKey = null;
    inspectedTrack = track;
  }

  function openMonth(month: MonthStat, mode: 'artists' | 'tracks') {
    inspectedArtist = null;
    inspectedTrack = null;
    inspectedMonthMode = mode;
    inspectedMonthKey = month.monthKey;
  }

  // Scrollspy for sticky sub-navigation
  $effect(() => {
    if (rawEvents.length === 0) return;
    const ids = [
      'sec-overview',
      'sec-calendar',
      'sec-discovery',
      'sec-habits',
      'sec-quirks',
      'sec-leaderboards',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            activeSection = entry.target.id;
          }
        }
      },
      { rootMargin: '-20% 0px -68% 0px', threshold: 0 },
    );

    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  });

  function updateFilter<K extends keyof FilterState>(key: K, val: FilterState[K]) {
    filters[key] = val;
  }

  function openFilePicker(append: boolean) {
    pendingAppend = append;
    fileInputEl?.click();
  }

  function openFolderPicker(append: boolean) {
    pendingAppend = append;
    folderInputEl?.click();
  }

  function clearArchive() {
    rawEvents = [];
    loadedFiles = [];
    duplicatesRemoved = 0;
    isSampleMode = false;
    inspectedArtist = null;
    inspectedTrack = null;
    inspectedMonthKey = null;
    hintsDismissed = false;
    filters.year = 'all';
    toast.push('Archive cleared', { tone: 'neutral' });
  }

  function loadSampleReport() {
    const sample = generateSampleArchive();
    rawEvents = sample.events;
    loadedFiles = sample.fileSummaries;
    duplicatesRemoved = 0;
    isSampleMode = true;
    inspectedArtist = null;
    inspectedTrack = null;
    inspectedMonthKey = null;
    hintsDismissed = false;
    filters.year = 'all';
    filters.mode = 'all';
    filters.skipSec = 30;
    window.scrollTo({ top: 0 });
    toast.push('Viewing sample report', {
      description: 'Demo data loaded. Upload your own Spotify files anytime.',
      tone: 'neutral',
    });
  }

  function exitSampleMode() {
    rawEvents = [];
    loadedFiles = [];
    duplicatesRemoved = 0;
    isSampleMode = false;
    inspectedArtist = null;
    inspectedTrack = null;
    inspectedMonthKey = null;
    filters.year = 'all';
    window.scrollTo({ top: 0 });
  }

  function ingestFiles(files: File[], append: boolean) {
    if (!files.length) return;

    parsing = {
      active: true,
      fileIndex: 0,
      totalFiles: files.length,
      fileName: files[0].name,
      parsedRows: 0,
    };

    const worker = new ParseWorker();
    const request: ParseWorkerRequest = { files, includeVideo: false };

    worker.onmessage = (e: MessageEvent<ParseWorkerMessage>) => {
      const msg = e.data;
      if (msg.type === 'progress') {
        parsing = {
          active: true,
          fileIndex: msg.fileIndex,
          totalFiles: msg.totalFiles,
          fileName: msg.fileName,
          parsedRows: msg.parsedRows,
        };
      } else if (msg.type === 'done') {
        worker.terminate();
        parsing.active = false;
        hintsDismissed = false;

        // Never merge real user files into dummy sample data
        const shouldAppend = append && !isSampleMode && rawEvents.length > 0;
        isSampleMode = false;

        if (shouldAppend) {
          const merged = mergeAndDedupeEvents(rawEvents, msg.events);
          rawEvents = merged.events;

          const existingById = new Map(loadedFiles.map((f) => [f.id, f]));
          for (const f of msg.fileSummaries) {
            existingById.set(f.id, f);
          }
          loadedFiles = Array.from(existingById.values());
          duplicatesRemoved += msg.duplicatesRemoved + merged.duplicatesRemoved;

          const addedCount = msg.fileSummaries.filter((f) => f.included).length;
          toast.push(`Merged ${addedCount} audio file${addedCount === 1 ? '' : 's'}`, {
            description: `${rawEvents.length.toLocaleString()} total music streams loaded.`,
            tone: 'success',
          });
        } else {
          rawEvents = msg.events;
          loadedFiles = msg.fileSummaries;
          duplicatesRemoved = msg.duplicatesRemoved;
          filters.year = 'all';

          const audioCount = msg.fileSummaries.filter((f) => f.included).length;
          const extra =
            msg.skippedVideoCount > 0 ? ` (${msg.skippedVideoCount} video files skipped)` : '';
          toast.push(
            `Loaded ${msg.events.length.toLocaleString()} streams from ${audioCount} file${audioCount === 1 ? '' : 's'}`,
            { description: extra ? extra.trim() : undefined, tone: 'success' },
          );
        }
      } else if (msg.type === 'error') {
        worker.terminate();
        parsing.active = false;
        toast.push('Could not read archive', { description: msg.message, tone: 'error', durationMs: 6500 });
      }
    };

    worker.onerror = () => {
      worker.terminate();
      parsing.active = false;
      toast.push('Unexpected error while parsing files', { tone: 'error' });
    };

    worker.postMessage(request);
  }

  function handleInputChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) ingestFiles(files, pendingAppend);
  }

  // Dashboard-wide drag-and-drop to quickly add more files (e.g. 2021_1.json)
  function handleDashDragEnter(e: DragEvent) {
    if (rawEvents.length === 0) return;
    e.preventDefault();
    dashDragDepth++;
    dashDragging = true;
  }

  function handleDashDragOver(e: DragEvent) {
    if (rawEvents.length === 0) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  }

  function handleDashDragLeave(e: DragEvent) {
    if (rawEvents.length === 0) return;
    e.preventDefault();
    dashDragDepth = Math.max(0, dashDragDepth - 1);
    if (dashDragDepth === 0) dashDragging = false;
  }

  async function handleDashDrop(e: DragEvent) {
    if (rawEvents.length === 0) return;
    e.preventDefault();
    dashDragDepth = 0;
    dashDragging = false;
    if (!e.dataTransfer) return;
    const files = await extractFilesFromDataTransfer(e.dataTransfer);
    if (files.length) ingestFiles(files, !isSampleMode);
  }
</script>

<!-- Hidden File & Folder Pickers -->
<input
  bind:this={fileInputEl}
  type="file"
  accept=".json,application/json"
  multiple
  class="hidden"
  onchange={handleInputChange}
/>
<input
  bind:this={folderInputEl}
  type="file"
  multiple
  webkitdirectory
  class="hidden"
  onchange={handleInputChange}
/>

<!-- Parsing Progress Overlay -->
{#if parsing.active}
  <div
    class="fixed inset-0 z-[90] flex items-center justify-center p-4"
    style="background-color: rgba(0,0,0,0.35); backdrop-filter: blur(4px);"
  >
    <div
      class="w-full max-w-sm rounded-2xl p-5"
      style="background-color: var(--bg-surface); box-shadow: var(--shadow-modal);"
    >
      <div class="flex items-center gap-3">
        <span
          class="spinner h-4 w-4 shrink-0 rounded-full border-2"
          style="border-color: var(--border-strong); border-top-color: var(--accent);"
        ></span>
        <div class="min-w-0 flex-1">
          <p class="text-[13px] font-medium" style="color: var(--text-primary);">
            Reading archive ({parsing.fileIndex}/{parsing.totalFiles})
          </p>
          <p class="mono-num truncate text-xs" style="color: var(--text-muted);">
            {parsing.fileName}
          </p>
        </div>
      </div>

      <div class="mt-4 h-1.5 w-full overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
        <div
          class="h-full rounded-full"
          style="width: {parsing.totalFiles > 0 ? Math.round((parsing.fileIndex / parsing.totalFiles) * 100) : 10}%; background-color: var(--accent); transition: width 180ms linear;"
        ></div>
      </div>

      <div class="mt-2.5 flex items-center justify-between text-[11px]" style="color: var(--text-muted);">
        <span>100% local in-browser worker</span>
        {#if parsing.parsedRows > 0}
          <span class="mono-num">{parsing.parsedRows.toLocaleString()} streams</span>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- Dashboard Drop Overlay (append files by dropping anywhere) -->
{#if dashDragging}
  <div
    class="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center p-6"
    style="background-color: rgba(0,0,0,0.32); backdrop-filter: blur(3px);"
  >
    <div
      class="flex flex-col items-center gap-2 rounded-2xl px-8 py-7 text-center"
      style="background-color: var(--bg-surface); box-shadow: var(--shadow-modal); border: 1.5px dashed var(--accent);"
    >
      <Upload class="h-5 w-5" style="color: var(--accent);" />
      <p class="text-sm font-medium" style="color: var(--text-primary);">
        {isSampleMode ? 'Drop to replace sample with your files' : 'Drop to merge files into your archive'}
      </p>
      <p class="text-xs" style="color: var(--text-secondary);">
        {isSampleMode ? 'Your Spotify history stays 100% local in your browser.' : 'Duplicates are removed automatically.'}
      </p>
    </div>
  </div>
{/if}

{#if rawEvents.length === 0}
  <LandingScreen
    {theme}
    onToggleTheme={toggleTheme}
    onFilesSelected={(files) => ingestFiles(files, false)}
    onOpenFilePicker={() => openFilePicker(false)}
    onOpenFolderPicker={() => openFolderPicker(false)}
    onLoadSample={loadSampleReport}
  />
{:else}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="min-h-screen pb-20"
    ondragenter={handleDashDragEnter}
    ondragover={handleDashDragOver}
    ondragleave={handleDashDragLeave}
    ondrop={handleDashDrop}
  >
    <DashboardHeader
      {filters}
      {availableYears}
      {dateRangeLabel}
      excludedSkips={analytics?.excludedSkips ?? 0}
      loadedFileCount={includedFileCount}
      hasSplitHints={splitHints.length > 0}
      {isSampleMode}
      {activeSection}
      {theme}
      onFilterChange={updateFilter}
      onOpenFiles={() => (filesModalOpen = true)}
      onUploadOwn={() => openFilePicker(false)}
      onOpenGuide={() => (guideModalOpen = true)}
      onToggleTheme={toggleTheme}
    />

    <main class="mx-auto max-w-6xl space-y-12 px-4 pt-7 sm:px-6">
      <!-- Sample Mode Banner -->
      {#if isSampleMode}
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs"
          style="background-color: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent-border);"
        >
          <div class="flex items-start gap-2.5 min-w-0">
            <Eye class="mt-0.5 h-4 w-4 shrink-0" style="color: var(--accent);" />
            <div class="space-y-0.5">
              <p class="font-medium" style="color: var(--text-primary);">
                Viewing a sample report
              </p>
              <p style="color: var(--text-secondary);">
                This is just demo data so you can explore the insights while waiting for Spotify’s email.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              class="pressable inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium"
              style="background-color: var(--text-primary); color: var(--bg-page);"
              onclick={() => openFilePicker(false)}
            >
              <Upload class="h-3.5 w-3.5" />
              Upload your files
            </button>
            <button
              type="button"
              class="pressable inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium row-hover"
              style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: var(--shadow-card);"
              onclick={exitSampleMode}
            >
              <ArrowLeft class="h-3.5 w-3.5" />
              Back
            </button>
          </div>
        </div>
      {/if}

      <!-- Split-file advisory banner if a year looks partial -->
      {#if !isSampleMode && splitHints.length > 0 && !hintsDismissed}
        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs"
          style="background-color: var(--warning-bg); box-shadow: inset 0 0 0 1px var(--warning-border); color: var(--warning-ink);"
        >
          <div class="flex items-start gap-2.5 min-w-0">
            <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
            <div class="space-y-0.5">
              <p class="font-medium">
                {splitHints.length === 1 ? 'Possible split-year file missing' : `${splitHints.length} years may have additional split parts`}
              </p>
              <p class="opacity-90">{splitHints[0].message}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="pressable inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium"
              style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: var(--shadow-card);"
              onclick={() => openFilePicker(true)}
            >
              <Plus class="h-3.5 w-3.5" />
              Add files
            </button>
            <button
              type="button"
              class="pressable rounded-lg px-2 py-1.5 font-medium opacity-80 hover:opacity-100"
              onclick={() => (hintsDismissed = true)}
            >
              Dismiss
            </button>
          </div>
        </div>
      {/if}

      {#if analytics}
        <OverviewSection
          data={analytics}
          metric={filters.metric}
          skipSec={filters.skipSec}
          onInspectArtist={openArtist}
        />

        <CalendarSection
          data={analytics}
          metric={filters.metric}
          selectedYear={filters.year}
          availableYears={availableYears.map((y) => y.year)}
          {theme}
          onInspectArtist={openArtist}
          onInspectTrack={openTrack}
          onInspectMonth={openMonth}
        />

        <DiscoverySection
          data={analytics}
          metric={filters.metric}
          {theme}
          onInspectArtist={openArtist}
        />

        <HabitsSection data={analytics} />

        <QuirksSection data={analytics} />

        <LeaderboardsSection
          data={analytics}
          metric={filters.metric}
          onInspectArtist={openArtist}
          onInspectTrack={openTrack}
        />
      {:else}
        <div class="surface-card flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <p class="text-sm font-medium" style="color: var(--text-primary);">No plays match the current filters</p>
          <p class="text-xs" style="color: var(--text-secondary);">
            Try relaxing the skip threshold or switching playback mode back to all modes.
          </p>
          <button
            type="button"
            class="pressable mt-2 rounded-lg px-3.5 py-1.5 text-xs font-medium"
            style="background-color: var(--text-primary); color: var(--bg-page);"
            onclick={() => {
              filters.mode = 'all';
              filters.skipSec = 30;
              filters.year = 'all';
            }}
          >
            Reset filters
          </button>
        </div>
      {/if}
    </main>
  </div>
{/if}

<!-- Modals -->
<FilesModal
  open={filesModalOpen}
  files={loadedFiles}
  hints={splitHints}
  totalRawEvents={rawEvents.length}
  {duplicatesRemoved}
  onclose={() => (filesModalOpen = false)}
  onAddFiles={() => openFilePicker(true)}
  onAddFolder={() => openFolderPicker(true)}
  onClearAll={clearArchive}
/>

<Modal
  open={guideModalOpen}
  title="How to get your Spotify archive"
  subtitle="Request your Extended Streaming History from Spotify Privacy"
  maxWidth="max-w-2xl"
  onclose={() => (guideModalOpen = false)}
>
  <TutorialSteps />
</Modal>

{#if analytics}
  <ArtistModal
    artist={currentInspectedArtist}
    data={analytics}
    metric={filters.metric}
    {theme}
    onclose={() => (inspectedArtist = null)}
    onInspectTrack={openTrack}
  />

  <TrackModal
    track={currentInspectedTrack}
    data={analytics}
    metric={filters.metric}
    {theme}
    onclose={() => (inspectedTrack = null)}
    onInspectArtist={openArtist}
  />

  <MonthModal
    month={currentInspectedMonth}
    initialMode={inspectedMonthMode}
    data={analytics}
    onclose={() => (inspectedMonthKey = null)}
    onSelectMonth={(m) => (inspectedMonthKey = m.monthKey)}
    onInspectArtist={openArtist}
    onInspectTrack={openTrack}
  />
{/if}

<Toaster />

<style>
  .spinner {
    animation: spin 620ms linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
