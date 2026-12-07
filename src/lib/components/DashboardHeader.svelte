<script lang="ts">
  import { FolderKanban, HelpCircle, Sun, Moon, AlertTriangle, Eye } from '@lucide/svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import type {
    FilterState,
    MetricMode,
    PlaybackMode,
    TimezoneOption,
    YearSummary,
  } from '../types';

  interface Props {
    filters: FilterState;
    availableYears: YearSummary[];
    dateRangeLabel: string;
    excludedSkips: number;
    loadedFileCount: number;
    hasSplitHints: boolean;
    isSampleMode: boolean;
    activeSection: string;
    theme: 'light' | 'dark';
    onFilterChange: <K extends keyof FilterState>(key: K, val: FilterState[K]) => void;
    onOpenFiles: () => void;
    onUploadOwn: () => void;
    onOpenGuide: () => void;
    onToggleTheme: () => void;
  }

  let {
    filters,
    availableYears,
    dateRangeLabel,
    excludedSkips,
    loadedFileCount,
    hasSplitHints,
    isSampleMode,
    activeSection,
    theme,
    onFilterChange,
    onOpenFiles,
    onUploadOwn,
    onOpenGuide,
    onToggleTheme,
  }: Props = $props();

  const metricOptions: readonly { value: MetricMode; label: string }[] = [
    { value: 'time', label: 'Time' },
    { value: 'plays', label: 'Plays' },
  ];

  const navItems = [
    { id: 'sec-overview', label: 'Overview' },
    { id: 'sec-calendar', label: 'Calendar & monthly' },
    { id: 'sec-discovery', label: 'Discovery' },
    { id: 'sec-habits', label: 'Deep habits' },
    { id: 'sec-quirks', label: 'Session quirks' },
    { id: 'sec-leaderboards', label: 'Leaderboards' },
  ];
</script>

<header
  class="sticky top-0 z-40 backdrop-blur-md"
  style="background-color: var(--bg-header); border-bottom: 1px solid var(--border-hairline);"
>
  <div class="mx-auto max-w-6xl px-4 sm:px-6">
    <!-- Top Control Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3 py-3">
      <!-- Brand + Period Meta -->
      <div class="flex min-w-0 items-center gap-3">
        <div class="flex items-center gap-2 shrink-0">
          <span
            class="flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold"
            style="background-color: var(--text-primary); color: var(--bg-page);"
          >
            S
          </span>
          <span class="text-sm font-semibold tracking-tight" style="color: var(--text-primary);">
            Spotify Insights
          </span>
        </div>

        <span class="hidden h-4 w-px sm:block" style="background-color: var(--border-strong);"></span>

        <div class="hidden min-w-0 items-center gap-2 text-xs sm:flex">
          <span class="mono-num truncate" style="color: var(--text-secondary);">{dateRangeLabel}</span>
          {#if excludedSkips > 0}
            <span
              class="mono-num hidden rounded-md px-2 py-0.5 text-[11px] lg:inline-block"
              style="background-color: var(--bg-subtle); color: var(--text-muted);"
            >
              {excludedSkips.toLocaleString()} skips &lt;{filters.skipSec}s excl.
            </span>
          {/if}
        </div>
      </div>

      <!-- Controls -->
      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {#if availableYears.length > 1}
          <select
            aria-label="Filter year"
            class="mono-num rounded-lg px-2.5 py-1.5 text-xs font-medium"
            style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
            value={filters.year}
            onchange={(e) => onFilterChange('year', (e.currentTarget as HTMLSelectElement).value)}
          >
            <option value="all">All years ({availableYears.length})</option>
            {#each availableYears as yr}
              <option value={yr.year}>{yr.year} ({yr.plays.toLocaleString()})</option>
            {/each}
          </select>
        {/if}

        <select
          aria-label="Timezone"
          class="rounded-lg px-2 py-1.5 text-xs font-medium"
          style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
          value={filters.tz}
          onchange={(e) =>
            onFilterChange('tz', (e.currentTarget as HTMLSelectElement).value as TimezoneOption)}
        >
          <option value="local">Local time</option>
          <option value="7">WIB (UTC+7)</option>
          <option value="8">WITA (UTC+8)</option>
          <option value="9">WIT (UTC+9)</option>
          <option value="0">UTC</option>
          <option value="1">CET (UTC+1)</option>
          <option value="-5">EST (UTC-5)</option>
          <option value="-8">PST (UTC-8)</option>
        </select>

        <select
          aria-label="Skip threshold"
          class="mono-num rounded-lg px-2 py-1.5 text-xs font-medium"
          style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
          value={filters.skipSec}
          onchange={(e) => onFilterChange('skipSec', Number((e.currentTarget as HTMLSelectElement).value))}
        >
          <option value={0}>No skip filter</option>
          <option value={15}>Skip &lt;15s</option>
          <option value={30}>Skip &lt;30s</option>
          <option value={45}>Skip &lt;45s</option>
          <option value={60}>Skip &lt;60s</option>
        </select>

        <select
          aria-label="Playback mode"
          class="rounded-lg px-2 py-1.5 text-xs font-medium"
          style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
          value={filters.mode}
          onchange={(e) =>
            onFilterChange('mode', (e.currentTarget as HTMLSelectElement).value as PlaybackMode)}
        >
          <option value="all">All modes</option>
          <option value="shuffle">Shuffle only</option>
          <option value="sequential">Sequential only</option>
        </select>

        <SegmentedControl
          options={metricOptions}
          value={filters.metric}
          onchange={(v) => onFilterChange('metric', v)}
          ariaLabel="Primary metric"
        />

        {#if isSampleMode}
          <button
            type="button"
            class="pressable inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
            style="background-color: var(--accent-soft); color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent-border);"
            onclick={onUploadOwn}
          >
            <Eye class="h-3.5 w-3.5" />
            <span>Sample data</span>
          </button>
        {:else}
          <button
            type="button"
            class="pressable row-hover relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium"
            style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
            onclick={onOpenFiles}
          >
            {#if hasSplitHints}
              <AlertTriangle class="h-3.5 w-3.5" style="color: var(--warning-ink);" />
            {:else}
              <FolderKanban class="h-3.5 w-3.5" style="color: var(--text-muted);" />
            {/if}
            <span class="mono-num">{loadedFileCount} file{loadedFileCount === 1 ? '' : 's'}</span>
          </button>
        {/if}

        <button
          type="button"
          class="pressable row-hover flex h-7 w-7 items-center justify-center rounded-lg"
          style="color: var(--text-secondary);"
          aria-label="How to get Spotify data"
          title="How to get your data"
          onclick={onOpenGuide}
        >
          <HelpCircle class="h-4 w-4" />
        </button>

        <button
          type="button"
          class="pressable row-hover flex h-7 w-7 items-center justify-center rounded-lg"
          style="color: var(--text-secondary);"
          aria-label="Toggle color theme"
          onclick={onToggleTheme}
        >
          {#if theme === 'dark'}
            <Sun class="h-4 w-4" />
          {:else}
            <Moon class="h-4 w-4" />
          {/if}
        </button>
      </div>
    </div>

    <!-- Section Navigation -->
    <nav class="-mb-px flex items-center gap-1 overflow-x-auto no-scrollbar text-xs">
      {#each navItems as item (item.id)}
        {@const isActive = activeSection === item.id}
        <a
          href="#{item.id}"
          class="nav-link relative whitespace-nowrap px-2.5 py-2 font-medium"
          style="color: {isActive ? 'var(--text-primary)' : 'var(--text-muted)'};"
        >
          {item.label}
          {#if isActive}
            <span
              class="absolute right-2 bottom-0 left-2 h-[2px] rounded-full"
              style="background-color: var(--text-primary);"
            ></span>
          {/if}
        </a>
      {/each}
    </nav>
  </div>
</header>

<style>
  .nav-link {
    transition: color 140ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .nav-link:hover {
      color: var(--text-primary) !important;
    }
  }
</style>
