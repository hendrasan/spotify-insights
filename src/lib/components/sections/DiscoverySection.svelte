<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import ChartCanvas from '../ChartCanvas.svelte';
  import { baseTooltipOptions, readChartTheme } from '../../chart-theme';
  import { fmtMetric, fmtMonthShort } from '../../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    theme: 'light' | 'dark';
    onInspectArtist: (artist: ArtistStat) => void;
  }

  let { data, metric, theme, onInspectArtist }: Props = $props();

  let explorerConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const labels = data.months.map((m) => fmtMonthShort(m.y, m.m));
    const newPct = data.months.map((m) => Math.round((m.newPlays / Math.max(1, m.plays)) * 100));
    const retPct = newPct.map((p) => 100 - p);

    return {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'First-time discoveries',
            data: newPct,
            backgroundColor: tokens.bar,
            borderRadius: 3,
            maxBarThickness: 24,
          },
          {
            label: 'Returning tracks',
            data: retPct,
            backgroundColor: tokens.barMuted,
            borderRadius: 3,
            maxBarThickness: 24,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: tokens.tick, boxWidth: 10, boxHeight: 10, font: { family: "'Geist', sans-serif", size: 11 } },
          },
          tooltip: {
            ...baseTooltipOptions(tokens),
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}%`,
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 }, maxRotation: 0, autoSkip: true },
            grid: { display: false },
            border: { display: false },
          },
          y: {
            stacked: true,
            max: 100,
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 }, callback: (v) => `${v}%` },
            grid: { color: tokens.grid },
            border: { display: false },
          },
        },
      },
    };
  });

  let rankRaceConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const labels = data.months.map((m) => fmtMonthShort(m.y, m.m));
    const top8 = Array.from(data.artistsMap.values())
      .sort((a, b) => (metric === 'time' ? b.ms - a.ms : b.plays - a.plays))
      .slice(0, 8);

    const datasets = top8.map((a, idx) => {
      const seriesData = data.months.map((m) => {
        const ranked = Array.from(m.artists.entries()).sort((x, y) =>
          metric === 'time' ? y[1].ms - x[1].ms : y[1].plays - x[1].plays,
        );
        const pos = ranked.findIndex((r) => r[0] === a.artist);
        return pos >= 0 && pos < 10 ? pos + 1 : null;
      });
      const color = tokens.series[idx % tokens.series.length];
      return {
        label: a.artist,
        data: seriesData,
        borderColor: color,
        backgroundColor: color,
        borderWidth: 1.75,
        tension: 0.25,
        spanGaps: true,
        pointRadius: data.months.length > 24 ? 1.5 : 3,
        pointHoverRadius: 5,
      };
    });

    return {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'nearest', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: tokens.tick, boxWidth: 8, boxHeight: 8, font: { family: "'Geist', sans-serif", size: 10 } },
          },
          tooltip: {
            ...baseTooltipOptions(tokens),
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: #${ctx.parsed.y}`,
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
            reverse: true,
            min: 1,
            max: 10,
            ticks: {
              stepSize: 1,
              color: tokens.tick,
              font: { family: "'Geist Mono', monospace", size: 10 },
              callback: (v) => `#${v}`,
            },
            grid: { color: tokens.grid },
            border: { display: false },
          },
        },
      },
    };
  });
</script>

<section id="sec-discovery" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 100ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Discovery &amp; artist loyalty
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      New tracks versus comfort rotation, monthly artist rank progression, catalog depth, and full-album sessions.
    </p>
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <div class="surface-card p-5">
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Explorer vs. comfort zone</h3>
      <p class="mt-0.5 mb-4 text-xs" style="color: var(--text-muted);">
        Share of monthly plays that were first-time listens in this period
      </p>
      <ChartCanvas config={explorerConfig} height="h-64" themeKey={theme} />
    </div>

    <div class="surface-card p-5">
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Top 8 artist rank race</h3>
      <p class="mt-0.5 mb-4 text-xs" style="color: var(--text-muted);">Monthly top-10 position over time (#1 at top)</p>
      <ChartCanvas config={rankRaceConfig} height="h-64" themeKey={theme} />
    </div>
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
    <!-- One-Hit Wonders -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">One-hit wonders</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Artists you mostly know for a single song (80%+ of their plays, min. 5)
        </p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.oneHitWonders.length}
          {#each data.oneHitWonders as item}
            <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs" style="border-color: var(--border-hairline);">
              <div class="min-w-0">
                <p class="truncate font-medium" style="color: var(--text-primary);">{item.artist}</p>
                <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.hitTrack}</p>
              </div>
              <span class="mono-num shrink-0 font-medium" style="color: var(--accent);">
                {Math.round(item.share * 100)}% ({item.plays})
              </span>
            </div>
          {/each}
        {:else}
          <p class="px-4 py-6 text-xs" style="color: var(--text-muted);">No one-hit wonders found.</p>
        {/if}
      </div>
    </div>

    <!-- Deep Cuts Loyalty -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Deep cuts loyalty</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Artists where you’ve explored the most different songs
        </p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#each data.deepCuts as item}
          {@const artistObj = data.artistsMap.get(item.artist)}
          <button
            type="button"
            class="row-interactive group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs"
            style="border-color: var(--border-hairline);"
            onclick={() => artistObj && onInspectArtist(artistObj)}
          >
            <div class="min-w-0">
              <p class="row-label truncate font-medium" style="color: var(--text-primary);">{item.artist}</p>
              <p class="mono-num text-[11px]" style="color: var(--text-muted);">
                {fmtMetric(item.ms, item.plays, metric)}
              </p>
            </div>
            <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
              {item.uniqueTracks} tracks
            </span>
          </button>
        {/each}
      </div>
    </div>

    <!-- Full-Album Sessions -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Full-album sessions</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Times you played 5+ songs from the same album in a row without switching
        </p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.albumSessions.length}
          {#each data.albumSessions as item}
            <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs" style="border-color: var(--border-hairline);">
              <div class="min-w-0">
                <p class="truncate font-medium" style="color: var(--text-primary);">{item.album}</p>
                <p class="truncate text-[11px]" style="color: var(--text-muted);">
                  {item.artist} · <span class="mono-num">{item.dateKey}</span>
                </p>
              </div>
              <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
                {item.uniqueTracks} tracks
              </span>
            </div>
          {/each}
        {:else}
          <p class="px-4 py-6 text-xs" style="color: var(--text-muted);">
            No 5+ track uninterrupted album runs found.
          </p>
        {/if}
      </div>
    </div>
  </div>
</section>
