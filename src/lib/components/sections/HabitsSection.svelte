<script lang="ts">
  import SegmentedControl from '../SegmentedControl.svelte';
  import { fmtDuration, fmtMonthKey, MONTH_NAMES } from '../../format';
  import type { ComputedAnalytics, HabitTab } from '../../types';

  interface Props {
    data: ComputedAnalytics;
  }

  let { data }: Props = $props();

  const tabs: readonly { value: HabitTab; label: string }[] = [
    { value: 'streaks', label: 'Day streaks' },
    { value: 'staples', label: 'Year-round staples' },
    { value: 'binges', label: 'Single-day binges' },
    { value: 'flash', label: 'Flash obsessions' },
    { value: 'gotos', label: 'Go-tos & replays' },
    { value: 'comebacks', label: 'Comebacks' },
  ];

  let activeTab = $state<HabitTab>('streaks');
  let streakMin = $state<number>(2);

  let filteredStreaks = $derived(data.trackStreaks.filter((x) => x.streak >= streakMin).slice(0, 14));
</script>

<section id="sec-habits" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 130ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Deep listening habits &amp; obsessions
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      Consecutive-day runs, year-round constants, single-day binges, flash phases, manual go-tos, and dormant comebacks.
    </p>
  </div>

  <div class="surface-card overflow-hidden">
    <div
      class="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar px-4 py-3"
      style="border-bottom: 1px solid var(--border-hairline);"
    >
      <SegmentedControl
        options={tabs}
        value={activeTab}
        onchange={(v) => (activeTab = v)}
        ariaLabel="Listening habits view"
      />
    </div>

    <div class="p-5">
      {#if activeTab === 'streaks'}
        <p class="mb-3.5 text-xs" style="color: var(--text-muted);">
          Songs you played on consecutive calendar days without breaking the chain.
        </p>
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-1.5">
            <span style="color: var(--text-muted);">Minimum streak:</span>
            {#each [2, 3, 5] as n}
              <button
                type="button"
                class="pressable mono-num rounded-md px-2.5 py-1 font-medium"
                style={streakMin === n
                  ? 'background-color: var(--text-primary); color: var(--bg-page);'
                  : 'background-color: var(--bg-subtle); color: var(--text-secondary);'}
                onclick={() => (streakMin = n)}
              >
                {n}+ days
              </button>
            {/each}
          </div>

          {#if data.topArtistStreak}
            <div
              class="rounded-md px-2.5 py-1 text-xs"
              style="background-color: var(--accent-soft); color: var(--accent);"
            >
              Longest artist streak: <span class="font-medium">{data.topArtistStreak.artist}</span>
              <span class="mono-num ml-1">({data.topArtistStreak.streak}d)</span>
            </div>
          {/if}
        </div>

        {#if filteredStreaks.length}
          <div class="grid grid-cols-1 gap-x-6 divide-y md:grid-cols-2" style="border-color: var(--border-hairline);">
            {#each filteredStreaks as item}
              <div
                class="flex items-center justify-between gap-3 py-2.5 text-xs"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">
                    {item.artist} · <span class="mono-num">{item.start} to {item.end}</span>
                  </p>
                </div>
                <span
                  class="mono-num shrink-0 rounded-md px-2 py-0.5 font-medium"
                  style="background-color: var(--accent-soft); color: var(--accent);"
                >
                  {item.streak}d
                </span>
              </div>
            {/each}
          </div>
        {:else}
          <p class="py-4 text-xs" style="color: var(--text-muted);">
            No tracks played {streakMin}+ consecutive days in this range.
          </p>
        {/if}
      {:else if activeTab === 'staples'}
        <p class="mb-4 text-xs" style="color: var(--text-muted);">
          Songs that stayed in your rotation across the most calendar months (hover a month for play count).
        </p>
        <div class="divide-y" style="border-color: var(--border-hairline);">
          {#each data.staples as item}
            <div
              class="flex flex-col justify-between gap-2.5 py-2.5 text-xs sm:flex-row sm:items-center"
              style="border-color: var(--border-hairline);"
            >
              <div class="min-w-0">
                <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                <p class="truncate text-[11px]" style="color: var(--text-muted);">
                  {item.artist} · <span class="mono-num">{item.monthsCount}/12 months ({item.plays} plays)</span>
                </p>
              </div>
              <div class="grid shrink-0 grid-cols-12 gap-1">
                {#each MONTH_NAMES as mn, idx}
                  {@const cnt = item.monthMap.get(idx) ?? 0}
                  <div
                    class="mono-num flex h-6 w-6 items-center justify-center rounded-[4px] text-[10px] font-medium"
                    style={cnt > 0
                      ? 'background-color: var(--accent); color: var(--accent-ink);'
                      : 'background-color: var(--bg-subtle); color: var(--text-muted);'}
                    title="{mn}: {cnt} play{cnt === 1 ? '' : 's'}"
                  >
                    {mn[0]}
                  </div>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      {:else if activeTab === 'binges'}
        <p class="mb-4 text-xs" style="color: var(--text-muted);">
          The most times you played a single song within one calendar day.
        </p>
        {#if data.binges.length}
          <div class="grid grid-cols-1 gap-x-6 divide-y md:grid-cols-2" style="border-color: var(--border-hairline);">
            {#each data.binges as item}
              <div
                class="flex items-center justify-between gap-3 py-2.5 text-xs"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">
                    {item.artist} · <span class="mono-num">{item.dateKey}</span>
                  </p>
                </div>
                <div class="mono-num shrink-0 text-right">
                  <p class="font-medium" style="color: var(--text-primary);">{item.plays} plays</p>
                  <p class="text-[11px]" style="color: var(--text-muted);">{fmtDuration(item.ms)}</p>
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <p class="py-4 text-xs" style="color: var(--text-muted);">No single-day binges found.</p>
        {/if}
      {:else if activeTab === 'flash'}
        <p class="mb-4 text-xs" style="color: var(--text-muted);">
          Short-lived favorites — songs with at least 5 plays where 70% or more happened in a single month.
        </p>
        {#if data.flashObsessions.length}
          <div class="grid grid-cols-1 gap-x-6 divide-y md:grid-cols-2" style="border-color: var(--border-hairline);">
            {#each data.flashObsessions as item}
              <div
                class="flex items-center justify-between gap-3 py-2.5 text-xs"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                </div>
                <div class="shrink-0 text-right text-[11px]" style="color: var(--text-secondary);">
                  <span class="mono-num font-medium" style="color: var(--text-primary);">
                    {item.peakPlays}/{item.totalPlays}
                  </span>
                  <span class="mono-num" style="color: var(--text-muted);">
                    ({Math.round(item.share * 100)}%)
                  </span>
                  <span class="ml-1">played in</span>
                  <span class="ml-0.5 font-semibold" style="color: var(--accent);">
                    {fmtMonthKey(item.peakMonth)}
                  </span>
                </div>
              </div>
            {/each}
          </div>
        {:else}
          <p class="py-4 text-xs" style="color: var(--text-muted);">No flash obsessions found.</p>
        {/if}
      {:else if activeTab === 'gotos'}
        <p class="mb-4 text-xs" style="color: var(--text-muted);">
          Songs you intentionally picked to play, alongside tracks you immediately looped back-to-back.
        </p>
        <div class="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <h4 class="mb-2.5 text-xs font-medium" style="color: var(--text-secondary);">
              Manually sought out (clickrow / playbtn)
            </h4>
            {#if data.goTos.length}
              <div class="divide-y" style="border-color: var(--border-hairline);">
                {#each data.goTos as item}
                  <div
                    class="flex items-center justify-between gap-3 py-2 text-xs"
                    style="border-color: var(--border-hairline);"
                  >
                    <div class="min-w-0">
                      <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                      <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                    </div>
                    <span class="mono-num shrink-0 font-medium" style="color: var(--accent);">{item.count}×</span>
                  </div>
                {/each}
              </div>
            {:else}
              <p class="py-3 text-xs" style="color: var(--text-muted);">No manual start data found.</p>
            {/if}
          </div>

          <div>
            <h4 class="mb-2.5 text-xs font-medium" style="color: var(--text-secondary);">
              Instant back-to-back replay loops
            </h4>
            {#if data.instantReplays.length}
              <div class="divide-y" style="border-color: var(--border-hairline);">
                {#each data.instantReplays as item}
                  <div
                    class="flex items-center justify-between gap-3 py-2 text-xs"
                    style="border-color: var(--border-hairline);"
                  >
                    <div class="min-w-0">
                      <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                      <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                    </div>
                    <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
                      {item.count} loops
                    </span>
                  </div>
                {/each}
              </div>
            {:else}
              <p class="py-3 text-xs" style="color: var(--text-muted);">No instant replays found.</p>
            {/if}
          </div>
        </div>
      {:else if activeTab === 'comebacks'}
        <p class="mb-4 text-xs" style="color: var(--text-muted);">
          Songs you returned to after the longest break without playing them (at least 14 days apart).
        </p>
        {#if data.comebacks.length}
          <div class="grid grid-cols-1 gap-x-6 divide-y md:grid-cols-2" style="border-color: var(--border-hairline);">
            {#each data.comebacks as item}
              <div
                class="flex items-center justify-between gap-3 py-2.5 text-xs"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">
                    {item.artist} · <span class="mono-num">{item.fromD} to {item.toD}</span>
                  </p>
                </div>
                <span
                  class="mono-num shrink-0 rounded-md px-2 py-0.5 font-medium"
                  style="background-color: var(--bg-subtle); color: var(--text-primary);"
                >
                  {item.gap}d gap
                </span>
              </div>
            {/each}
          </div>
        {:else}
          <p class="py-4 text-xs" style="color: var(--text-muted);">
            No dormant comebacks (14+ day gap) found in this period.
          </p>
        {/if}
      {/if}
    </div>
  </div>
</section>
