<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import ChartCanvas from '../ChartCanvas.svelte';
  import { baseTooltipOptions, readChartTheme } from '../../chart-theme';
  import {
    fmtDateNice,
    fmtDuration,
    fmtMetric,
    fmtMonthShort,
    MONTH_NAMES,
    topFromMap,
  } from '../../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    selectedYear: string;
    availableYears: string[];
    theme: 'light' | 'dark';
    onInspectArtist: (artist: ArtistStat) => void;
  }

  let { data, metric, selectedYear, availableYears, theme, onInspectArtist }: Props = $props();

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

  let visibleEras = $derived.by(() => {
    // Newest months first if multi-year, chronological if single year (<=12)
    const list = data.months.length > 12 ? [...data.months].reverse() : data.months;
    return showAllEras ? list : list.slice(0, 12);
  });
</script>

<section id="sec-calendar" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 40ms;">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
        Calendar &amp; monthly evolution
      </h2>
      <p class="text-[13px]" style="color: var(--text-secondary);">
        Daily listening intensity, active and quiet streaks, monthly trajectory, and musical eras.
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

    <div class="overflow-x-auto pb-1">
      <div class="inline-block min-w-max">
        <!-- Month labels -->
        <div
          class="mb-1.5 grid pl-7 text-[10px]"
          style="grid-template-columns: repeat({calendarModel.totalCols}, 14px); color: var(--text-muted);"
        >
          {#each calendarModel.monthStarts as ms}
            <span style="grid-column: {ms.col + 1};">{ms.label}</span>
          {/each}
        </div>

        <div class="flex items-start gap-2">
          <!-- Day of week labels -->
          <div class="grid h-[95px] grid-rows-7 items-center text-[10px]" style="color: var(--text-muted);">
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
                <div class="h-[11px] w-[11px]"></div>
              {/if}
            {/each}
          </div>
        </div>
      </div>
    </div>

    <div class="mt-3 flex h-5 items-center text-xs" style="color: var(--text-secondary);">
      {#if hoveredDayInfo}
        <span class="mono-num font-medium" style="color: var(--text-primary);">{hoveredDayInfo.label}</span>
        <span class="mx-2" style="color: var(--border-strong);">—</span>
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

  <!-- Musical Eras -->
  <div class="surface-card overflow-hidden">
    <div
      class="flex items-center justify-between gap-2 px-5 py-3.5"
      style="border-bottom: 1px solid var(--border-hairline);"
    >
      <div>
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Musical eras</h3>
        <p class="text-xs" style="color: var(--text-muted);">Leading artist and track for each month</p>
      </div>
      {#if data.months.length > 12}
        <button
          type="button"
          class="pressable rounded-md px-2.5 py-1 text-xs font-medium row-hover"
          style="color: var(--accent);"
          onclick={() => (showAllEras = !showAllEras)}
        >
          {showAllEras ? 'Show latest 12' : `Show all ${data.months.length} months`}
        </button>
      {/if}
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {#each visibleEras as m (m.monthKey)}
        {@const topA = topFromMap(m.artists).key}
        {@const topT = topFromMap(m.tracks).key.split('|||')[0]}
        {@const artistObj = data.artistsMap.get(topA)}
        <div
          class="p-4"
          style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);"
        >
          <div class="flex items-baseline justify-between gap-2">
            <span class="mono-num text-xs font-medium" style="color: var(--accent);">
              {MONTH_NAMES[m.m]} {m.y}
            </span>
            <span class="mono-num text-[11px]" style="color: var(--text-muted);">
              {fmtMetric(m.ms, m.plays, metric)}
            </span>
          </div>
          {#if artistObj}
            <button
              type="button"
              class="pressable mt-1.5 block max-w-full truncate text-left text-[13px] font-medium hover:underline"
              style="color: var(--text-primary);"
              title={topA}
              onclick={() => onInspectArtist(artistObj)}
            >
              {topA}
            </button>
          {:else}
            <p class="mt-1.5 truncate text-[13px] font-medium" style="color: var(--text-primary);" title={topA}>
              {topA}
            </p>
          {/if}
          <p class="mt-0.5 truncate text-xs" style="color: var(--text-secondary);" title={topT}>
            {topT}
          </p>
        </div>
      {/each}
    </div>
  </div>
</section>
