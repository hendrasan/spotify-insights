<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import { ArrowUpRight } from '@lucide/svelte';
  import Modal from './Modal.svelte';
  import ChartCanvas from './ChartCanvas.svelte';
  import { daysBetween } from '../analytics';
  import { baseTooltipOptions, readChartTheme } from '../chart-theme';
  import { fmtDateNice, fmtDuration, fmtMonthShort } from '../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode, TrackStat } from '../types';

  interface Props {
    track: TrackStat | null;
    data: ComputedAnalytics;
    metric: MetricMode;
    theme: 'light' | 'dark';
    onclose: () => void;
    onInspectArtist: (artist: ArtistStat) => void;
  }

  let { track, data, metric, theme, onclose, onInspectArtist }: Props = $props();

  let artistObj = $derived(track ? (data.artistsMap.get(track.artist) ?? null) : null);

  let completionPct = $derived(track ? Math.round((track.done / Math.max(1, track.plays)) * 100) : 0);
  let manualPct = $derived(track ? Math.round((track.manualStarts / Math.max(1, track.plays)) * 100) : 0);
  let shufflePct = $derived(track ? Math.round((track.shufflePlays / Math.max(1, track.plays)) * 100) : 0);

  let trackExtras = $derived.by(() => {
    if (!track) return { peakDay: null as { dateKey: string; plays: number } | null, maxStreak: 0, activeDays: 0 };

    // Count plays per calendar day
    const dayCounts = new Map<string, number>();
    for (const d of track.dates) {
      dayCounts.set(d, (dayCounts.get(d) ?? 0) + 1);
    }

    let peakDate = '';
    let peakPlays = 0;
    for (const [d, cnt] of dayCounts) {
      if (cnt > peakPlays) {
        peakPlays = cnt;
        peakDate = d;
      }
    }

    // Longest consecutive-day streak
    const sortedDays = Array.from(dayCounts.keys()).sort();
    let best = sortedDays.length > 0 ? 1 : 0;
    let cur = best;
    for (let i = 1; i < sortedDays.length; i++) {
      if (daysBetween(sortedDays[i - 1], sortedDays[i]) === 1) {
        cur++;
        if (cur > best) best = cur;
      } else {
        cur = 1;
      }
    }

    return {
      peakDay: peakPlays >= 2 ? { dateKey: peakDate, plays: peakPlays } : null,
      maxStreak: best,
      activeDays: sortedDays.length,
    };
  });

  let trendConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const labels = data.months.map((m) => fmtMonthShort(m.y, m.m));
    const series = track
      ? data.months.map((m) =>
          metric === 'time'
            ? +((track.monthMs.get(m.monthKey) ?? 0) / 60000).toFixed(1)
            : (track.monthCounts.get(m.monthKey) ?? 0),
        )
      : [];

    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: metric === 'time' ? 'Minutes' : 'Plays',
            data: series,
            borderColor: tokens.accent,
            backgroundColor: tokens.accentSoft,
            borderWidth: 1.75,
            fill: true,
            tension: 0.3,
            pointRadius: series.length > 24 ? 0 : 2.5,
            pointHoverRadius: 4.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            ...baseTooltipOptions(tokens),
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y ?? 0;
                return metric === 'time' ? `${v.toFixed(1)} min` : `${v.toLocaleString()} plays`;
              },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: tokens.tick,
              font: { family: "'Geist Mono', monospace", size: 10 },
              maxRotation: 0,
              autoSkip: true,
            },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            beginAtZero: true,
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 } },
            grid: { color: tokens.grid },
            border: { display: false },
          },
        },
      },
    };
  });
</script>

<Modal
  open={track !== null}
  title={track?.track ?? ''}
  subtitle={track && track.album !== 'Unknown Album' ? track.album : 'Track deep dive'}
  maxWidth="max-w-2xl"
  {onclose}
>
  {#if track}
    <div class="space-y-5">
      <!-- Artist jump bar -->
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span style="color: var(--text-muted);">Artist</span>
          {#if artistObj}
            <button
              type="button"
              class="pressable inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium row-hover"
              style="color: var(--text-primary); background-color: var(--bg-subtle); box-shadow: inset 0 0 0 1px var(--border-hairline);"
              onclick={() => artistObj && onInspectArtist(artistObj)}
            >
              <span class="truncate">{track.artist}</span>
              <ArrowUpRight class="h-3 w-3 shrink-0" style="color: var(--text-muted);" />
            </button>
          {:else}
            <span class="font-medium" style="color: var(--text-primary);">{track.artist}</span>
          {/if}
        </div>
        <span class="mono-num text-[11px]" style="color: var(--text-muted);">
          {fmtDateNice(track.firstDate)}{track.firstDate !== track.lastDate ? ` to ${fmtDateNice(track.lastDate)}` : ''}
        </span>
      </div>

      <!-- 4 KPIs -->
      <div
        class="grid grid-cols-2 overflow-hidden rounded-xl sm:grid-cols-4"
        style="box-shadow: inset 0 0 0 1px var(--border-hairline);"
      >
        <div
          class="p-3.5"
          style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);"
        >
          <p class="text-[11px]" style="color: var(--text-muted);">Total time</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {fmtDuration(track.ms)}
          </p>
        </div>
        <div
          class="p-3.5"
          style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);"
        >
          <p class="text-[11px]" style="color: var(--text-muted);">Valid plays</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {track.plays.toLocaleString()}
          </p>
        </div>
        <div
          class="p-3.5"
          style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);"
        >
          <p class="text-[11px]" style="color: var(--text-muted);">Completion rate</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--accent);">
            {completionPct}%
          </p>
        </div>
        <div class="p-3.5" style="border-bottom: 1px solid var(--border-hairline);">
          <p class="text-[11px]" style="color: var(--text-muted);">Manually picked</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {manualPct}%
          </p>
        </div>
      </div>

      <!-- Monthly curve -->
      <div>
        <p class="mb-2.5 text-xs font-medium" style="color: var(--text-secondary);">
          Monthly activity ({metric === 'time' ? 'minutes' : 'plays'})
        </p>
        <div
          class="rounded-xl p-3.5"
          style="background-color: var(--bg-subtle); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        >
          <ChartCanvas config={trendConfig} height="h-44" themeKey={theme} />
        </div>
      </div>

      <!-- Quick facts -->
      <div
        class="divide-y rounded-xl px-4 text-xs"
        style="box-shadow: inset 0 0 0 1px var(--border-hairline); border-color: var(--border-hairline);"
      >
        <div class="flex items-baseline justify-between gap-4 py-2.5" style="border-color: var(--border-hairline);">
          <span style="color: var(--text-muted);">Days played</span>
          <span class="mono-num font-medium" style="color: var(--text-primary);">
            {trackExtras.activeDays.toLocaleString()} day{trackExtras.activeDays === 1 ? '' : 's'}
          </span>
        </div>

        {#if trackExtras.peakDay}
          <div class="flex items-baseline justify-between gap-4 py-2.5" style="border-color: var(--border-hairline);">
            <span style="color: var(--text-muted);">Biggest single day</span>
            <span class="mono-num font-medium" style="color: var(--text-primary);">
              {trackExtras.peakDay.plays} plays on {fmtDateNice(trackExtras.peakDay.dateKey)}
            </span>
          </div>
        {/if}

        {#if trackExtras.maxStreak >= 2}
          <div class="flex items-baseline justify-between gap-4 py-2.5" style="border-color: var(--border-hairline);">
            <span style="color: var(--text-muted);">Longest streak</span>
            <span class="mono-num font-medium" style="color: var(--accent);">
              {trackExtras.maxStreak} consecutive days
            </span>
          </div>
        {/if}

        <div class="flex items-baseline justify-between gap-4 py-2.5" style="border-color: var(--border-hairline);">
          <span style="color: var(--text-muted);">Playback style</span>
          <span class="mono-num font-medium" style="color: var(--text-primary);">
            {shufflePct}% shuffle · {100 - shufflePct}% sequential
          </span>
        </div>
      </div>
    </div>
  {/if}
</Modal>
