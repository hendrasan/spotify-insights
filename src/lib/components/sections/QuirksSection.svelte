<script lang="ts">
  import type { ChartConfiguration } from 'chart.js';
  import { CornerDownRight } from '@lucide/svelte';
  import ChartCanvas from '../ChartCanvas.svelte';
  import { baseTooltipOptions, readChartTheme } from '../../chart-theme';
  import type { ComputedAnalytics } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    theme: 'light' | 'dark';
  }

  let { data, theme }: Props = $props();

  let quadrantConfig = $derived.by<ChartConfiguration>(() => {
    const tokens = readChartTheme(theme);
    const top60 = Array.from(data.tracksMap.values())
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 60);

    const points = top60.map((t) => ({
      x: t.plays,
      y: +(t.ms / t.plays / 60000).toFixed(2),
      label: `${t.track} — ${t.artist}`,
    }));

    return {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Tracks',
            data: points,
            backgroundColor: tokens.bar,
            pointRadius: 4.5,
            pointHoverRadius: 6.5,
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
                const raw = ctx.raw as { label: string; x: number; y: number };
                return `${raw.label}: ${raw.x} plays, ${raw.y}m avg`;
              },
            },
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: 'Play count',
              color: tokens.tick,
              font: { family: "'Geist', sans-serif", size: 11 },
            },
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 } },
            grid: { color: tokens.grid },
            border: { display: false },
          },
          y: {
            title: {
              display: true,
              text: 'Avg duration (min)',
              color: tokens.tick,
              font: { family: "'Geist', sans-serif", size: 11 },
            },
            ticks: { color: tokens.tick, font: { family: "'Geist Mono', monospace", size: 10 } },
            grid: { color: tokens.grid },
            border: { display: false },
          },
        },
      },
    };
  });
</script>

<section id="sec-quirks" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 160ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Session &amp; playback quirks
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      Session bookends, unskippable tracks, frequent back-to-back transitions, and play-length distribution.
    </p>
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
    <!-- Openers & Closers -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Session openers &amp; closers</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">First and last tracks of sessions (≥30m gap)</p>
      </div>
      <div class="space-y-4 p-4 text-xs">
        <div>
          <p class="mb-1.5 text-[11px] font-medium" style="color: var(--accent);">Top openers</p>
          <div class="divide-y" style="border-color: var(--border-hairline);">
            {#each data.openers as item}
              <div class="flex items-baseline justify-between gap-2 py-1.5" style="border-color: var(--border-hairline);">
                <span class="truncate" style="color: var(--text-primary);">
                  {item.track} <span style="color: var(--text-muted);">— {item.artist}</span>
                </span>
                <span class="mono-num shrink-0 font-medium" style="color: var(--accent);">{item.count}×</span>
              </div>
            {/each}
          </div>
        </div>

        <div>
          <p class="mb-1.5 text-[11px] font-medium" style="color: var(--text-muted);">Top closers</p>
          <div class="divide-y" style="border-color: var(--border-hairline);">
            {#each data.closers as item}
              <div class="flex items-baseline justify-between gap-2 py-1.5" style="border-color: var(--border-hairline);">
                <span class="truncate" style="color: var(--text-primary);">
                  {item.track} <span style="color: var(--text-muted);">— {item.artist}</span>
                </span>
                <span class="mono-num shrink-0 font-medium" style="color: var(--text-secondary);">{item.count}×</span>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Never Skipped Hall of Fame -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Never skipped hall of fame</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">10+ plays with ≥95% full completion</p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.neverSkipped.length}
          {#each data.neverSkipped as t}
            <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs" style="border-color: var(--border-hairline);">
              <div class="min-w-0">
                <p class="truncate font-medium" style="color: var(--text-primary);">{t.track}</p>
                <p class="truncate text-[11px]" style="color: var(--text-muted);">{t.artist}</p>
              </div>
              <span class="mono-num shrink-0 font-medium" style="color: var(--accent);">
                {Math.round((t.done / t.plays) * 100)}% ({t.plays})
              </span>
            </div>
          {/each}
        {:else}
          <p class="px-4 py-6 text-xs" style="color: var(--text-muted);">
            No tracks with 10+ plays and ≥95% completion.
          </p>
        {/if}
      </div>
    </div>

    <!-- Signature Pairings -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Signature song pairings</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">Most frequent back-to-back transitions</p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.pairings.length}
          {#each data.pairings as p}
            <div class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs" style="border-color: var(--border-hairline);">
              <div class="min-w-0">
                <p class="truncate font-medium" style="color: var(--text-primary);">{p.aTrack}</p>
                <p class="mt-0.5 flex items-center gap-1 truncate text-[11px]" style="color: var(--text-muted);">
                  <CornerDownRight class="h-3 w-3 shrink-0" />
                  <span class="truncate">{p.bTrack}</span>
                </p>
              </div>
              <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">{p.count}×</span>
            </div>
          {/each}
        {:else}
          <p class="px-4 py-6 text-xs" style="color: var(--text-muted);">No recurring pairings found.</p>
        {/if}
      </div>
    </div>
  </div>

  <!-- Engagement Quadrant -->
  <div class="surface-card p-5">
    <h3 class="text-sm font-medium" style="color: var(--text-primary);">Track engagement quadrant</h3>
    <p class="mt-0.5 mb-4 text-xs" style="color: var(--text-muted);">
      Play count versus average listening duration (minutes) for your top 60 tracks
    </p>
    <ChartCanvas config={quadrantConfig} height="h-72" themeKey={theme} />
  </div>
</section>
