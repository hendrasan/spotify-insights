<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import { ArrowUpRight } from '@lucide/svelte';
  import Modal from './Modal.svelte';
  import ChartCanvas from './ChartCanvas.svelte';
  import { baseTooltipOptions, readChartTheme } from '../chart-theme';
  import { fmtHoursPrecise, fmtMetric, fmtMonthShort } from '../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode, TrackStat } from '../types';

  interface Props {
    artist: ArtistStat | null;
    data: ComputedAnalytics;
    metric: MetricMode;
    theme: 'light' | 'dark';
    onclose: () => void;
    onInspectTrack?: (track: TrackStat) => void;
  }

  let { artist, data, metric, theme, onclose, onInspectTrack }: Props = $props();

  let sharePct = $derived(artist ? ((artist.ms / Math.max(1, data.totalMs)) * 100).toFixed(1) : '0.0');

  let topTracks = $derived.by(() => {
    if (!artist) return [];
    return Array.from(data.tracksMap.values())
      .filter((t) => t.artist === artist.artist)
      .sort((a, b) => (metric === 'time' ? b.ms - a.ms : b.plays - a.plays))
      .slice(0, 8);
  });

  let maxTrackVal = $derived.by(() => {
    const first = topTracks[0];
    if (!first) return 1;
    return Math.max(1, metric === 'time' ? first.ms : first.plays);
  });

  let trendConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const labels = data.months.map((m) => fmtMonthShort(m.y, m.m));
    const series = artist
      ? data.months.map((m) =>
          metric === 'time'
            ? +((artist.monthMs.get(m.monthKey) ?? 0) / 3600000).toFixed(2)
            : (artist.monthPlays.get(m.monthKey) ?? 0),
        )
      : [];

    return {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: metric === 'time' ? 'Hours' : 'Plays',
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
  open={artist !== null}
  title={artist?.artist ?? ''}
  subtitle="Artist deep dive"
  maxWidth="max-w-2xl"
  {onclose}
>
  {#if artist}
    <div class="space-y-5">
      <div
        class="grid grid-cols-2 overflow-hidden rounded-xl sm:grid-cols-4"
        style="box-shadow: inset 0 0 0 1px var(--border-hairline);"
      >
        <div class="p-3.5" style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);">
          <p class="text-[11px]" style="color: var(--text-muted);">Total time</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {fmtHoursPrecise(artist.ms)}
          </p>
        </div>
        <div class="p-3.5" style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);">
          <p class="text-[11px]" style="color: var(--text-muted);">Valid plays</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {artist.plays.toLocaleString()}
          </p>
        </div>
        <div class="p-3.5" style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);">
          <p class="text-[11px]" style="color: var(--text-muted);">Unique tracks</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
            {artist.tracks.size.toLocaleString()}
          </p>
        </div>
        <div class="p-3.5" style="border-bottom: 1px solid var(--border-hairline);">
          <p class="text-[11px]" style="color: var(--text-muted);">Share of period</p>
          <p class="mono-num mt-1 text-base font-semibold" style="color: var(--accent);">{sharePct}%</p>
        </div>
      </div>

      <div>
        <p class="mb-2.5 text-xs font-medium" style="color: var(--text-secondary);">Monthly trend</p>
        <div
          class="rounded-xl p-3.5"
          style="background-color: var(--bg-subtle); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        >
          <ChartCanvas config={trendConfig} height="h-44" themeKey={theme} />
        </div>
      </div>

      <div>
        <p class="mb-2 text-xs font-medium" style="color: var(--text-secondary);">Top tracks</p>
        <div class="-mx-2 divide-y" style="border-color: var(--border-hairline);">
          {#each topTracks as t, i (t.trackKey)}
            {@const pct = ((metric === 'time' ? t.ms : t.plays) / maxTrackVal) * 100}
            <button
              type="button"
              class="row-interactive block w-full cursor-pointer rounded-lg px-2 py-2 text-left text-xs"
              style="border-color: var(--border-hairline);"
              onclick={() => onInspectTrack?.(t)}
            >
              <div class="flex items-baseline justify-between gap-3">
                <span class="flex min-w-0 items-center gap-1.5 font-medium" style="color: var(--text-primary);">
                  <span class="mono-num shrink-0" style="color: var(--text-muted);">{i + 1}</span>
                  <span class="row-label truncate">{t.track}</span>
                  <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
                    <ArrowUpRight class="h-3 w-3" />
                  </span>
                </span>
                <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
                  {fmtMetric(t.ms, t.plays, metric)}
                </span>
              </div>
              <div class="mt-1.5 ml-5 h-1 overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
                <div
                  class="row-bar h-full rounded-full"
                  style="width: {pct.toFixed(1)}%; background-color: var(--accent);"
                ></div>
              </div>
            </button>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</Modal>
