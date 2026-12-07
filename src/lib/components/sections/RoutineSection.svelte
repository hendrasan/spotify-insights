<script lang="ts">
  import { DAY_NAMES, fmtDuration, fmtMetric, topFromMap } from '../../format';
  import type { ArtistStat, ComputedAnalytics, MetricMode } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    onInspectArtist: (artist: ArtistStat) => void;
  }

  let { data, metric, onInspectArtist }: Props = $props();

  let hoveredSlot = $state<{ d: number; h: number } | null>(null);

  let maxCell = $derived.by(() => {
    let best = 1;
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        const v = metric === 'time' ? data.rhythm[d][h].ms : data.rhythm[d][h].plays;
        if (v > best) best = v;
      }
    }
    return best;
  });

  function cellLevel(d: number, h: number): 0 | 1 | 2 | 3 | 4 {
    const cell = data.rhythm[d][h];
    const v = metric === 'time' ? cell.ms : cell.plays;
    if (v === 0) return 0;
    const ratio = v / maxCell;
    if (ratio < 0.25) return 1;
    if (ratio < 0.5) return 2;
    if (ratio < 0.75) return 3;
    return 4;
  }

  let wkStats = $derived.by(() => {
    const wd = data.wkSplit.weekday;
    const we = data.wkSplit.weekend;
    const wdAvg = wd.ms / Math.max(1, wd.days.size);
    const weAvg = we.ms / Math.max(1, we.days.size);
    const total = (metric === 'time' ? wd.ms + we.ms : wd.plays + we.plays) || 1;
    const wdPct = Math.round(((metric === 'time' ? wd.ms : wd.plays) / total) * 100);
    return {
      wd,
      we,
      wdAvg,
      weAvg,
      wdPct,
      wePct: 100 - wdPct,
      wdArtist: topFromMap(wd.artists).key,
      weArtist: topFromMap(we.artists).key,
    };
  });
</script>

<section id="sec-routine" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 70ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Routine &amp; time patterns
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      Hourly rhythm across the week, time-of-day soundtracks, and weekday versus weekend split.
    </p>
  </div>

  <!-- Day x 24h Heatmap -->
  <div class="surface-card p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Day of week × 24-hour rhythm</h3>
      <div class="h-4 text-xs" style="color: var(--text-secondary);">
        {#if hoveredSlot}
          {@const cell = data.rhythm[hoveredSlot.d][hoveredSlot.h]}
          <span class="mono-num font-medium" style="color: var(--text-primary);">
            {DAY_NAMES[hoveredSlot.d]} {String(hoveredSlot.h).padStart(2, '0')}:00
          </span>
          <span class="mx-1.5" style="color: var(--border-strong);">—</span>
          <span class="mono-num">{fmtDuration(cell.ms)} ({cell.plays.toLocaleString()} plays)</span>
        {:else}
          <span style="color: var(--text-muted);">Hover any hour cell to inspect</span>
        {/if}
      </div>
    </div>

    <div class="overflow-x-auto">
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="min-w-[620px] space-y-1" onmouseleave={() => (hoveredSlot = null)}>
        <div class="grid grid-cols-[40px_repeat(24,minmax(0,1fr))] items-center gap-1 pb-1">
          <div></div>
          {#each Array.from({ length: 24 }, (_, h) => h) as h}
            <div class="mono-num text-center text-[10px]" style="color: var(--text-muted);">
              {h % 3 === 0 ? h : ''}
            </div>
          {/each}
        </div>

        {#each DAY_NAMES as dayName, d}
          <div class="grid grid-cols-[40px_repeat(24,minmax(0,1fr))] items-center gap-1">
            <div class="text-xs font-medium" style="color: var(--text-secondary);">{dayName}</div>
            {#each Array.from({ length: 24 }, (_, h) => h) as h}
              {@const lvl = cellLevel(d, h)}
              <div
                class="h-6 rounded-[4px] transition-transform duration-100 hover:scale-[1.08]"
                style="background-color: var(--cal-{lvl});"
                onmouseenter={() => (hoveredSlot = { d, h })}
              ></div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </div>

  <!-- 4 Time-of-Day Soundtracks -->
  <div class="surface-card grid grid-cols-1 divide-y sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0" style="border-color: var(--border-hairline);">
    {#each data.todBuckets as bucket}
      {@const topA = topFromMap(bucket.artists).key}
      {@const topT = topFromMap(bucket.tracks).key.split('|||')[0]}
      {@const artistObj = data.artistsMap.get(topA)}
      <div class="p-4 sm:p-5" style="border-color: var(--border-hairline);">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-sm font-medium" style="color: var(--text-primary);">{bucket.name}</span>
          <span class="mono-num text-[11px]" style="color: var(--text-muted);">{bucket.sub}</span>
        </div>
        <p class="mono-num mt-1 text-xs font-medium" style="color: var(--accent);">
          {fmtMetric(bucket.ms, bucket.plays, metric)}
        </p>
        <div class="mt-3.5 space-y-1 pt-3 text-xs" style="border-top: 1px solid var(--border-hairline);">
          <div class="flex items-baseline gap-1.5 truncate">
            <span class="shrink-0" style="color: var(--text-muted);">Artist</span>
            {#if artistObj}
              <button
                type="button"
                class="pressable truncate font-medium hover:underline"
                style="color: var(--text-primary);"
                onclick={() => onInspectArtist(artistObj)}
              >
                {topA}
              </button>
            {:else}
              <span class="truncate font-medium" style="color: var(--text-primary);">{topA}</span>
            {/if}
          </div>
          <div class="flex items-baseline gap-1.5 truncate">
            <span class="shrink-0" style="color: var(--text-muted);">Track</span>
            <span class="truncate" style="color: var(--text-secondary);" title={topT}>{topT}</span>
          </div>
        </div>
      </div>
    {/each}
  </div>

  <!-- Weekday vs Weekend Split -->
  <div class="surface-card p-5">
    <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Weekday vs. weekend split</h3>
      <p class="mono-num text-xs" style="color: var(--text-secondary);">
        Avg/day: <span class="font-medium" style="color: var(--text-primary);">{fmtDuration(wkStats.wdAvg)}</span> weekday
        <span class="mx-1.5" style="color: var(--border-strong);">/</span>
        <span class="font-medium" style="color: var(--accent);">{fmtDuration(wkStats.weAvg)}</span> weekend
      </p>
    </div>

    <div class="mb-4 flex h-2 w-full overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
      <div
        class="h-full"
        style="width: {wkStats.wdPct}%; background-color: var(--text-primary); transition: width 260ms var(--ease-out);"
      ></div>
      <div
        class="h-full"
        style="width: {wkStats.wePct}%; background-color: var(--accent); transition: width 260ms var(--ease-out);"
      ></div>
    </div>

    <div class="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
      <div class="flex items-baseline justify-between gap-3">
        <div class="min-w-0">
          <p class="font-medium" style="color: var(--text-primary);">
            Weekdays (Mon–Fri) <span class="mono-num ml-1" style="color: var(--text-muted);">{wkStats.wdPct}%</span>
          </p>
          <p class="mt-0.5 truncate" style="color: var(--text-secondary);">
            Top artist: <span style="color: var(--text-primary);">{wkStats.wdArtist}</span>
          </p>
        </div>
        <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
          {fmtMetric(wkStats.wd.ms, wkStats.wd.plays, metric)}
        </span>
      </div>

      <div class="flex items-baseline justify-between gap-3">
        <div class="min-w-0">
          <p class="font-medium" style="color: var(--accent);">
            Weekends (Sat–Sun) <span class="mono-num ml-1" style="color: var(--text-muted);">{wkStats.wePct}%</span>
          </p>
          <p class="mt-0.5 truncate" style="color: var(--text-secondary);">
            Top artist: <span style="color: var(--text-primary);">{wkStats.weArtist}</span>
          </p>
        </div>
        <span class="mono-num shrink-0 font-medium" style="color: var(--accent);">
          {fmtMetric(wkStats.we.ms, wkStats.we.plays, metric)}
        </span>
      </div>
    </div>
  </div>
</section>
