<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import { ArrowUpRight } from '@lucide/svelte';
  import ChartCanvas from '../ChartCanvas.svelte';
  import SegmentedControl from '../SegmentedControl.svelte';
  import { baseTooltipOptions, readChartTheme } from '../../chart-theme';
  import {
    fmtDateNice,
    fmtDuration,
    fmtMonthShort,
    MONTH_NAMES,
    topStatFromMap,
  } from '../../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode, MonthStat, TrackStat } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    selectedYear: string;
    availableYears: string[];
    theme: 'light' | 'dark';
    onInspectArtist: (artist: ArtistStat) => void;
    onInspectTrack: (track: TrackStat) => void;
    onInspectMonth: (month: MonthStat, mode: 'artists' | 'tracks') => void;
  }

  let {
    data,
    metric,
    selectedYear,
    availableYears,
    theme,
    onInspectArtist,
    onInspectTrack,
    onInspectMonth,
  }: Props = $props();

  // When viewing 'all' years, let user inspect a specific year on the 365-day calendar
  let calendarYear = $state<string>('');
  let effectiveCalYear = $derived(
    selectedYear !== 'all'
      ? selectedYear
      : calendarYear && availableYears.includes(calendarYear)
        ? calendarYear
        : availableYears[0] ?? String(data.lastEvent.y),
  );

  let hoveredDay = $state<string | null>(null);
  let showAllEras = $state(false);
  let eraMode = $state<'artists' | 'tracks'>('artists');
  let eraOrder = $state<'desc' | 'asc'>('desc');

  const eraModeOptions: readonly { value: 'artists' | 'tracks'; label: string }[] = [
    { value: 'artists', label: 'Top artists' },
    { value: 'tracks', label: 'Top tracks' },
  ];

  const eraOrderOptions: readonly { value: 'desc' | 'asc'; label: string }[] = [
    { value: 'desc', label: 'Newest' },
    { value: 'asc', label: 'Oldest' },
  ];

  // Build calendar cells for the effective year (Jan 1 -> Dec 31)
  let calendarModel = $derived.by(() => {
    const yearNum = Number(effectiveCalYear);
    const startTs = Date.UTC(yearNum, 0, 1);
    const endTs = Date.UTC(yearNum, 11, 31);

    let maxVal = 1;
    const yearPrefix = `${yearNum}-`;
    for (const [dk, info] of data.daysMap) {
      if (!dk.startsWith(yearPrefix)) continue;
      const v = metric === 'time' ? info.ms : info.plays;
      if (v > maxVal) maxVal = v;
    }

    const startDow = new Date(startTs).getUTCDay();
    const cells: Array<{
      dateKey: string | null;
      level: 0 | 1 | 2 | 3 | 4;
      ms: number;
      plays: number;
    }> = [];

    for (let p = 0; p < startDow; p++) {
      cells.push({ dateKey: null, level: 0, ms: 0, plays: 0 });
    }

    const monthStarts: Array<{ label: string; col: number }> = [];
    let lastMonth = -1;

    for (let t = startTs; t <= endTs; t += 86400000) {
      const d = new Date(t);
      const m = d.getUTCMonth();
      const col = Math.floor(cells.length / 7);
      if (m !== lastMonth) {
        monthStarts.push({ label: MONTH_NAMES[m], col });
        lastMonth = m;
      }

      const dk = `${d.getUTCFullYear()}-${String(m + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      const info = data.daysMap.get(dk);
      const v = info ? (metric === 'time' ? info.ms : info.plays) : 0;
      const ratio = v / maxVal;
      const level: 0 | 1 | 2 | 3 | 4 =
        v === 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.75 ? 3 : 4;
      cells.push({ dateKey: dk, level, ms: info?.ms ?? 0, plays: info?.plays ?? 0 });
    }

    const totalCols = Math.ceil(cells.length / 7);
    return { cells, monthStarts, totalCols };
  });

  let hoveredDayInfo = $derived.by(() => {
    if (!hoveredDay) return null;
    const info = data.daysMap.get(hoveredDay);
    return {
      label: fmtDateNice(hoveredDay),
      ms: info?.ms ?? 0,
      plays: info?.plays ?? 0,
    };
  });

  // Monthly combo chart
  let monthlyChartConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const labels = data.months.map((m) => fmtMonthShort(m.y, m.m));
    const values = data.months.map((m) => (metric === 'time' ? +(m.ms / 3600000).toFixed(2) : m.plays));

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: metric === 'time' ? 'Hours' : 'Plays',
            data: values,
            backgroundColor: tokens.bar,
            borderRadius: 4,
            maxBarThickness: 28,
          },
          {
            type: 'line',
            label: 'Trend',
            data: values,
            borderColor: tokens.lineSecondary,
            backgroundColor: tokens.lineSecondary,
            borderWidth: 1.5,
            tension: 0.32,
            pointRadius: values.length > 24 ? 0 : 2.5,
            pointHoverRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...baseTooltipOptions(tokens),
            callbacks: {
              label: (ctx) => {
                if (ctx.datasetIndex === 1) return '';
                const v = ctx.parsed.y ?? 0;
                return metric === 'time' ? `${v.toFixed(1)} hours` : `${v.toLocaleString()} plays`;
              },
            },
          },
        },
        scales: {
          x: {
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 }, maxRotation: 0, autoSkip: true },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 } },
            grid: { color: tokens.grid },
            border: { display: false },
          },
        },
      },
    };
  });

  let eraTimeline = $derived.by(() => {
    const ordered = eraOrder === 'desc' ? [...data.months].reverse() : data.months;

    // Always rank Artist & Song of the month by play count so longer songs don't skew results
    const allEntries = ordered.map((m) => {
      if (eraMode === 'artists') {
        const top = topStatFromMap(m.artists, 'plays');
        const sharePct = Math.round((top.plays / Math.max(1, m.plays)) * 100);
        return {
          month: m,
          primary: top.key,
          secondary: `${sharePct}% of monthly plays · ${fmtDuration(top.ms)}`,
          ms: top.ms,
          plays: top.plays,
          artistObj: data.artistsMap.get(top.key) ?? null,
          trackObj: null as TrackStat | null,
        };
      }

      const top = topStatFromMap(m.tracks, 'plays');
      const [trackName, trackArtist] = top.key.split('|||');
      return {
        month: m,
        primary: trackName ?? top.key,
        secondary: trackArtist ?? '',
        ms: top.ms,
        plays: top.plays,
        artistObj: null as ArtistStat | null,
        trackObj: data.tracksMap.get(top.key) ?? null,
      };
    });

    let maxPlays = 1;
    let peakMonthKey = '';
    for (const entry of allEntries) {
      if (entry.plays > maxPlays) {
        maxPlays = entry.plays;
        peakMonthKey = entry.month.monthKey;
      }
    }

    const items = showAllEras ? allEntries : allEntries.slice(0, 12);
    const multiYear = new Set(items.map((e) => e.month.y)).size > 1;
    return { items, maxPlays, peakMonthKey, multiYear };
  });
</script>

<section id="sec-calendar" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 40ms;">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
        Calendar &amp; monthly evolution
      </h2>
      <p class="text-[13px]" style="color: var(--text-secondary);">
        Daily listening intensity, active and quiet streaks, monthly trajectory, and your top artist and song each month.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span
        class="mono-num rounded-md px-2.5 py-1 font-medium"
        style="background-color: var(--accent-soft); color: var(--accent);"
      >
        Active streak: {data.maxActiveStreak}d
      </span>
      <span
        class="mono-num rounded-md px-2.5 py-1 font-medium"
        style="background-color: var(--bg-subtle); color: var(--text-secondary);"
      >
        Quiet stretch: {data.maxQuietStreak}d
      </span>
    </div>
  </div>

  <!-- 365-Day Calendar -->
  <div class="surface-card p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Daily listening activity</h3>
        {#if selectedYear === 'all' && availableYears.length > 1}
          <select
            class="mono-num rounded-md px-2 py-0.5 text-xs font-medium"
            style="background-color: var(--bg-subtle); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
            value={effectiveCalYear}
            onchange={(e) => (calendarYear = (e.currentTarget as HTMLSelectElement).value)}
            aria-label="Calendar year"
          >
            {#each availableYears as yr}
              <option value={yr}>{yr}</option>
            {/each}
          </select>
        {:else}
          <span class="mono-num text-xs" style="color: var(--text-muted);">{effectiveCalYear}</span>
        {/if}
      </div>

      <div class="flex items-center gap-1.5 text-[11px]" style="color: var(--text-muted);">
        <span>Less</span>
        {#each [0, 1, 2, 3, 4] as lvl}
          <span class="inline-block h-2.5 w-2.5 rounded-[2px]" style="background-color: var(--cal-{lvl});"></span>
        {/each}
        <span>More</span>
      </div>
    </div>

    <div class="overflow-x-auto py-1">
      <div class="mx-auto w-fit">
        <!-- Month labels -->
        <div
          class="mb-1.5 grid pl-8 text-[11px]"
          style="grid-template-columns: repeat({calendarModel.totalCols}, 16px); color: var(--text-muted);"
        >
          {#each calendarModel.monthStarts as ms}
            <span style="grid-column: {ms.col + 1};">{ms.label}</span>
          {/each}
        </div>

        <div class="flex items-start gap-2.5">
          <!-- Day of week labels -->
          <div class="grid h-[109px] w-5.5 grid-rows-7 items-center text-[10px]" style="color: var(--text-muted);">
            <span></span>
            <span>Mon</span>
            <span></span>
            <span>Wed</span>
            <span></span>
            <span>Fri</span>
            <span></span>
          </div>

          <!-- Cells -->
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            class="inline-grid grid-flow-col grid-rows-7 gap-[3px]"
            onmouseleave={() => (hoveredDay = null)}
          >
            {#each calendarModel.cells as cell}
              {#if cell.dateKey}
                <div
                  class="cal-cell"
                  style="background-color: var(--cal-{cell.level});"
                  onmouseenter={() => (hoveredDay = cell.dateKey)}
                  role="img"
                  aria-label="{cell.dateKey}: {cell.plays} plays"
                ></div>
              {:else}
                <div class="h-[13px] w-[13px]"></div>
              {/if}
            {/each}
          </div>
        </div>
      </div>
    </div>

    <div class="mt-3 flex h-5 items-center justify-center text-xs" style="color: var(--text-secondary);">
      {#if hoveredDayInfo}
        <span class="mono-num font-medium" style="color: var(--text-primary);">{hoveredDayInfo.label}:</span>
        <span class="mx-1"></span>
        {#if hoveredDayInfo.plays > 0}
          <span class="mono-num">{fmtDuration(hoveredDayInfo.ms)} ({hoveredDayInfo.plays.toLocaleString()} plays)</span>
        {:else}
          <span style="color: var(--text-muted);">No plays logged</span>
        {/if}
      {:else}
        <span style="color: var(--text-muted);">Hover any square to inspect daily totals.</span>
      {/if}
    </div>
  </div>

  <!-- Monthly Evolution Chart -->
  <div class="surface-card p-5">
    <div class="mb-4 flex items-center justify-between gap-2">
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Monthly evolution</h3>
      <span class="mono-num text-xs" style="color: var(--text-muted);">
        {data.months.length} month{data.months.length === 1 ? '' : 's'}
      </span>
    </div>
    <ChartCanvas config={monthlyChartConfig} height="h-64" themeKey={theme} />
  </div>

  <!-- Musical Eras Vertical Timeline -->
  <div class="surface-card overflow-hidden">
    <div
      class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
      style="border-bottom: 1px solid var(--border-hairline);"
    >
      <div>
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Artist &amp; Song of the month</h3>
        <p class="text-xs" style="color: var(--text-muted);">
          {#if eraMode === 'artists'}
            Your #1 most-played artist each month (ranked by plays)
          {:else}
            Your #1 most-played song each month (ranked by plays)
          {/if}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <SegmentedControl
          options={eraModeOptions}
          value={eraMode}
          onchange={(v) => (eraMode = v)}
          ariaLabel="Artist or song of the month"
        />
        {#if data.months.length > 1}
          <SegmentedControl
            options={eraOrderOptions}
            value={eraOrder}
            onchange={(v) => (eraOrder = v)}
            ariaLabel="Timeline order"
          />
        {/if}
      </div>
    </div>

    <div class="py-2">
      {#each eraTimeline.items as entry, idx (entry.month.monthKey)}
        {@const m = entry.month}
        {@const prev = idx > 0 ? eraTimeline.items[idx - 1].month : null}
        {@const next = idx < eraTimeline.items.length - 1 ? eraTimeline.items[idx + 1].month : null}
        {@const showYearHeader = eraTimeline.multiYear && (!prev || prev.y !== m.y)}
        {@const endsBeforeYearHeader = eraTimeline.multiYear && next !== null && next.y !== m.y}
        {@const isPeak = m.monthKey === eraTimeline.peakMonthKey && data.months.length > 1}
        {@const pct = (entry.plays / eraTimeline.maxPlays) * 100}
        {@const isFirst = idx === 0}
        {@const isLast = idx === eraTimeline.items.length - 1}
        {@const canInspect = eraMode === 'artists' ? entry.artistObj !== null : entry.trackObj !== null}

        {#if showYearHeader}
          <div
            class="flex items-center gap-3 px-5 pt-3 pb-1.5"
            class:pt-1.5={isFirst}
          >
            <span class="mono-num w-14 text-xs font-semibold" style="color: var(--text-primary);">
              {m.y}
            </span>
            <div class="h-px flex-1" style="background-color: var(--border-hairline);"></div>
          </div>
        {/if}

        <div class="era-row row-interactive relative flex w-full items-center gap-3 px-5 py-2.5">
          <!-- Month label -->
          <span class="mono-num w-14 shrink-0 text-xs" style="color: var(--text-muted);">
            {MONTH_NAMES[m.m]}{!eraTimeline.multiYear ? ` ${String(m.y).slice(2)}` : ''}
          </span>

          <!-- Vertical timeline rail & node -->
          <span class="relative flex w-4 shrink-0 self-stretch items-center justify-center" aria-hidden="true">
            <span
              class="absolute w-px"
              style="
                background-color: var(--border-strong);
                top: {isFirst || showYearHeader ? '50%' : '-10px'};
                bottom: {isLast || endsBeforeYearHeader ? '50%' : '-10px'};
              "
            ></span>
            {#if isPeak}
              <span
                class="relative z-10 h-2.5 w-2.5 rounded-full"
                style="background-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft);"
              ></span>
            {:else}
              <span
                class="era-dot relative z-10 h-2 w-2 rounded-full"
                style="background-color: var(--bg-surface); box-shadow: inset 0 0 0 1.5px var(--border-strong);"
              ></span>
            {/if}
          </span>

          <!-- Primary & secondary (clickable for artist/track deep dive) -->
          <button
            type="button"
            class="min-w-0 flex-1 cursor-pointer text-left disabled:cursor-default"
            onclick={() => {
              if (eraMode === 'artists' && entry.artistObj) {
                onInspectArtist(entry.artistObj);
              } else if (eraMode === 'tracks' && entry.trackObj) {
                onInspectTrack(entry.trackObj);
              }
            }}
            disabled={!canInspect}
          >
            <div class="flex items-center gap-2">
              <span
                class="row-label truncate text-[13px] font-medium"
                style="color: var(--text-primary);"
                title={entry.primary}
              >
                {entry.primary}
              </span>
              {#if isPeak}
                <span
                  class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                  style="background-color: var(--accent-soft); color: var(--accent);"
                >
                  Peak
                </span>
              {/if}
              <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
                <ArrowUpRight class="h-3 w-3" />
              </span>
            </div>
            <p class="mt-0.5 truncate text-xs" style="color: var(--text-secondary);" title={entry.secondary}>
              {entry.secondary}
            </p>
          </button>

          <!-- Per-item volume bar + metric + View top 10 -->
          <div class="flex shrink-0 items-center gap-3">
            <div
              class="hidden h-1.5 w-20 overflow-hidden rounded-full md:block"
              style="background-color: var(--bg-subtle);"
            >
              <div
                class="row-bar h-full rounded-full"
                style="width: {pct.toFixed(1)}%; background-color: {isPeak ? 'var(--accent)' : 'var(--text-muted)'};"
              ></div>
            </div>
            <span
              class="mono-num w-20 text-right text-xs font-medium"
              style="color: {isPeak ? 'var(--accent)' : 'var(--text-secondary)'};"
            >
              {entry.plays.toLocaleString()} play{entry.plays === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              class="pressable cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap"
              style="background-color: var(--bg-subtle); color: var(--text-secondary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
              onclick={() => onInspectMonth(m, eraMode)}
            >
              Top 10
            </button>
          </div>
        </div>
      {/each}
    </div>

    {#if data.months.length > 12}
      <div
        class="flex items-center justify-between px-5 py-3 text-xs"
        style="border-top: 1px solid var(--border-hairline);"
      >
        <span class="mono-num" style="color: var(--text-muted);">
          Showing {eraTimeline.items.length} of {data.months.length} months
        </span>
        <button
          type="button"
          class="pressable rounded-md px-2.5 py-1 font-medium row-hover"
          style="color: var(--accent);"
          onclick={() => (showAllEras = !showAllEras)}
        >
          {showAllEras ? 'Show 12 months' : `Show all ${data.months.length} months`}
        </button>
      </div>
    {/if}
  </div>
</section>

<style>
  .era-dot {
    transition: box-shadow 150ms ease, background-color 150ms ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .era-row:hover .era-dot {
      box-shadow: inset 0 0 0 2px var(--accent) !important;
    }
  }
</style>
