<script lang="ts">
  import { ArrowUpRight } from '@lucide/svelte';
  import { fmtDuration, fmtHours, fmtHoursPrecise, fmtMins } from '../../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    skipSec: number;
    onInspectArtist: (artist: ArtistStat) => void;
  }

  let { data, metric, skipSec, onInspectArtist }: Props = $props();

  let completionRate = $derived(((data.completedPlays / data.totalPlays) * 100).toFixed(1));
  let shufflePct = $derived(Math.round((data.shufflePlays / data.totalPlays) * 100));
  let avgDailyMs = $derived(data.totalMs / Math.max(1, data.activeDays));

  let topArtist = $derived.by(() => {
    let best: ArtistStat | null = null;
    for (const a of data.artistsMap.values()) {
      if (!best) {
        best = a;
        continue;
      }
      const curVal = metric === 'time' ? a.ms : a.plays;
      const bestVal = metric === 'time' ? best.ms : best.plays;
      if (curVal > bestVal) best = a;
    }
    return best;
  });

  let peakHourLabel = $derived(
    `${String(data.peakHour).padStart(2, '0')}:00–${String((data.peakHour + 1) % 24).padStart(2, '0')}:00`,
  );

  let peakArchetype = $derived(
    data.peakHour >= 22 || data.peakHour < 5
      ? 'Night owl'
      : data.peakHour < 12
        ? 'Morning starter'
        : 'Daytime listener',
  );

  let shuffleArchetype = $derived(
    shufflePct >= 60 ? 'Spontaneous shuffler' : shufflePct <= 40 ? 'Intentional curator' : 'Balanced playback',
  );

  let avgPlaysPerTrack = $derived((data.totalPlays / Math.max(1, data.uniqueTracks)).toFixed(1));
  let avgTracksPerArtist = $derived((data.uniqueTracks / Math.max(1, data.uniqueArtists)).toFixed(1));

  let kpis = $derived([
    { label: 'Total listening', value: fmtHours(data.totalMs), sub: fmtMins(data.totalMs) },
    {
      label: 'Plays',
      value: data.totalPlays.toLocaleString(),
      sub: skipSec > 0 ? `Excluding <${skipSec}s skips` : 'All logged plays',
    },
    { label: 'Unique tracks', value: data.uniqueTracks.toLocaleString(), sub: `Avg ${avgPlaysPerTrack} plays each` },
    { label: 'Unique artists', value: data.uniqueArtists.toLocaleString(), sub: `Avg ${avgTracksPerArtist} tracks each` },
    {
      label: 'Active days',
      value: data.activeDays.toLocaleString(),
      sub: `${data.maxActiveStreak}-day longest streak`,
    },
    { label: 'Completion rate', value: `${completionRate}%`, sub: 'Finished without skipping' },
  ]);
</script>

<section id="sec-overview" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 0ms;">
  <div class="flex flex-wrap items-baseline justify-between gap-2">
    <div>
      <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
        Overview
      </h2>
      <p class="text-[13px]" style="color: var(--text-secondary);">
        Your listening totals, first and last plays, longest session, and overall habits.
      </p>
    </div>
  </div>

  <!-- 6 KPIs in one calm hairline-divided surface -->
  <div class="surface-card grid grid-cols-2 overflow-hidden sm:grid-cols-3 lg:grid-cols-6">
    {#each kpis as kpi, i}
      <div
        class="p-4 sm:p-5"
        style="border-right: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline);"
        class:lg:border-r-0={i === 5}
      >
        <p class="text-xs font-medium" style="color: var(--text-muted);">{kpi.label}</p>
        <p class="mono-num mt-1.5 text-2xl font-semibold tracking-tight" style="color: var(--text-primary);">
          {kpi.value}
        </p>
        <p class="mt-1 text-xs" style="color: var(--text-secondary);">{kpi.sub}</p>
      </div>
    {/each}
  </div>

  <!-- Bookends & Marathon -->
  <div class="surface-card grid grid-cols-1 divide-y lg:grid-cols-3 lg:divide-x lg:divide-y-0" style="border-color: var(--border-hairline);">
    <div class="p-4 sm:p-5" style="border-color: var(--border-hairline);">
      <p class="text-xs font-medium" style="color: var(--text-muted);">First play of period</p>
      <p class="mt-1.5 truncate text-sm font-medium" style="color: var(--text-primary);" title={data.firstEvent.track}>
        {data.firstEvent.track}
      </p>
      <p class="truncate text-xs" style="color: var(--text-secondary);">{data.firstEvent.artist}</p>
      <p class="mono-num mt-2.5 text-[11px]" style="color: var(--text-muted);">{data.firstEvent.label}</p>
    </div>

    <div class="p-4 sm:p-5" style="border-color: var(--border-hairline);">
      <p class="text-xs font-medium" style="color: var(--text-muted);">Last play of period</p>
      <p class="mt-1.5 truncate text-sm font-medium" style="color: var(--text-primary);" title={data.lastEvent.track}>
        {data.lastEvent.track}
      </p>
      <p class="truncate text-xs" style="color: var(--text-secondary);">{data.lastEvent.artist}</p>
      <p class="mono-num mt-2.5 text-[11px]" style="color: var(--text-muted);">{data.lastEvent.label}</p>
    </div>

    <div class="p-4 sm:p-5" style="border-color: var(--border-hairline);">
      <p class="text-xs font-medium" style="color: var(--text-muted);">Longest marathon</p>
      {#if data.marathon}
        <p class="mono-num mt-1.5 text-sm font-medium" style="color: var(--text-primary);">
          {fmtDuration(data.marathon.ms)}
          <span class="font-normal" style="color: var(--text-secondary);">({data.marathon.plays} tracks)</span>
        </p>
        <p class="truncate text-xs" style="color: var(--text-secondary);">
          Led by <span class="font-medium" style="color: var(--text-primary);">{data.marathon.topArtist}</span>
        </p>
        <p class="mono-num mt-2.5 text-[11px]" style="color: var(--text-muted);">{data.marathon.startEvent.dateKey}</p>
      {:else}
        <p class="mt-1.5 text-xs" style="color: var(--text-muted);">No session data</p>
      {/if}
    </div>
  </div>

  <!-- 4 Listening DNA Cards -->
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
    <div class="surface-card p-4">
      <p class="text-xs" style="color: var(--text-muted);">Peak listening hour</p>
      <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">{peakHourLabel}</p>
      <p class="mt-0.5 text-xs" style="color: var(--text-secondary);">{peakArchetype}</p>
    </div>

    {#if topArtist}
      <button
        type="button"
        class="surface-card pressable row-hover group p-4 text-left"
        onclick={() => topArtist && onInspectArtist(topArtist)}
      >
        <div class="flex items-center justify-between gap-2">
          <p class="text-xs" style="color: var(--text-muted);">Top artist</p>
          <ArrowUpRight class="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" style="color: var(--text-muted);" />
        </div>
        <p class="mt-1 truncate text-base font-semibold" style="color: var(--text-primary);" title={topArtist.artist}>
          {topArtist.artist}
        </p>
        <p class="mono-num mt-0.5 text-xs" style="color: var(--text-secondary);">
          {fmtHoursPrecise(topArtist.ms)} / {topArtist.plays.toLocaleString()} plays
        </p>
      </button>
    {/if}

    <div class="surface-card p-4">
      <p class="text-xs" style="color: var(--text-muted);">Playback style</p>
      <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">{shufflePct}% shuffle</p>
      <p class="mt-0.5 text-xs" style="color: var(--text-secondary);">{shuffleArchetype}</p>
    </div>

    <div class="surface-card p-4">
      <p class="text-xs" style="color: var(--text-muted);">Daily pace</p>
      <p class="mono-num mt-1 text-base font-semibold" style="color: var(--text-primary);">
        {fmtDuration(avgDailyMs)} / day
      </p>
      <p class="mt-0.5 text-xs" style="color: var(--text-secondary);">Across {data.activeDays.toLocaleString()} active days</p>
    </div>
  </div>
</section>
