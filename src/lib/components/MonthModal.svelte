<script lang="ts">
  import { ArrowUpRight, ChevronLeft, ChevronRight } from '@lucide/svelte';
  import Modal from './Modal.svelte';
  import SegmentedControl from './SegmentedControl.svelte';
  import { fmtDuration, MONTH_NAMES } from '../format';
  import type { ArtistStat, ComputedAnalytics, MonthStat, TrackStat } from '../types';

  interface Props {
    month: MonthStat | null;
    initialMode: 'artists' | 'tracks';
    data: ComputedAnalytics;
    onclose: () => void;
    onSelectMonth: (month: MonthStat) => void;
    onInspectArtist: (artist: ArtistStat) => void;
    onInspectTrack: (track: TrackStat) => void;
  }

  let {
    month,
    initialMode,
    data,
    onclose,
    onSelectMonth,
    onInspectArtist,
    onInspectTrack,
  }: Props = $props();

  const modeOptions: readonly { value: 'tracks' | 'artists'; label: string }[] = [
    { value: 'tracks', label: 'Top 10 tracks' },
    { value: 'artists', label: 'Top 10 artists' },
  ];

  let viewMode = $state<'tracks' | 'artists'>('tracks');
  let wasOpen = false;

  // Sync viewMode only when opening from closed state, so flipping months preserves user's tab
  $effect(() => {
    const isOpen = month !== null;
    if (isOpen && !wasOpen) {
      viewMode = initialMode;
    }
    wasOpen = isOpen;
  });

  let monthIndex = $derived(
    month ? data.months.findIndex((m) => m.monthKey === month.monthKey) : -1,
  );
  let prevMonth = $derived(monthIndex > 0 ? data.months[monthIndex - 1] : null);
  let nextMonth = $derived(
    monthIndex >= 0 && monthIndex < data.months.length - 1 ? data.months[monthIndex + 1] : null,
  );

  let topTracks = $derived.by(() => {
    if (!month) return [];
    return Array.from(month.tracks.entries())
      .map(([trackKey, stat]) => {
        const [trackName, artistName] = trackKey.split('|||');
        return {
          trackKey,
          track: trackName ?? trackKey,
          artist: artistName ?? '',
          ms: stat.ms,
          plays: stat.plays,
          trackObj: data.tracksMap.get(trackKey) ?? null,
        };
      })
      .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
      .slice(0, 10);
  });

  let topArtists = $derived.by(() => {
    if (!month) return [];
    const totalPlays = Math.max(1, month.plays);
    return Array.from(month.artists.entries())
      .map(([artist, stat]) => ({
        artist,
        ms: stat.ms,
        plays: stat.plays,
        sharePct: Math.round((stat.plays / totalPlays) * 100),
        artistObj: data.artistsMap.get(artist) ?? null,
      }))
      .sort((a, b) => b.plays - a.plays || b.ms - a.ms)
      .slice(0, 10);
  });

  let maxTrackPlays = $derived(Math.max(1, topTracks[0]?.plays ?? 1));
  let maxArtistPlays = $derived(Math.max(1, topArtists[0]?.plays ?? 1));
</script>

<Modal
  open={month !== null}
  title={month ? `${MONTH_NAMES[month.m]} ${month.y}` : ''}
  subtitle={month ? `${fmtDuration(month.ms)} listened, ${month.plays.toLocaleString()} plays` : ''}
  maxWidth="max-w-xl"
  {onclose}
>
  {#if month}
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          options={modeOptions}
          value={viewMode}
          onchange={(v) => (viewMode = v)}
          ariaLabel="Month top 10 category"
        />
        <span class="mono-num text-xs" style="color: var(--text-muted);">
          {#if viewMode === 'tracks'}
            {month.tracks.size.toLocaleString()} unique track{month.tracks.size === 1 ? '' : 's'}
          {:else}
            {month.artists.size.toLocaleString()} unique artist{month.artists.size === 1 ? '' : 's'}
          {/if}
        </span>
      </div>

      <div class="-mx-2 divide-y" style="border-color: var(--border-hairline);">
        {#if viewMode === 'tracks'}
          {#each topTracks as item, i (item.trackKey)}
            {@const pct = (item.plays / maxTrackPlays) * 100}
            <button
              type="button"
              class="row-interactive block w-full cursor-pointer rounded-lg px-2 py-2.5 text-left text-xs"
              style="border-color: var(--border-hairline);"
              onclick={() => item.trackObj && onInspectTrack(item.trackObj)}
              disabled={!item.trackObj}
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-2.5">
                  <span class="mono-num w-4 shrink-0 pt-0.5 text-right" style="color: var(--text-muted);">
                    {i + 1}
                  </span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="row-label truncate font-medium" style="color: var(--text-primary);">
                        {item.track}
                      </span>
                      <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
                        <ArrowUpRight class="h-3 w-3" />
                      </span>
                    </div>
                    <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                  </div>
                </div>
                <div class="mono-num shrink-0 text-right">
                  <p class="font-medium" style="color: var(--text-primary);">
                    {item.plays.toLocaleString()} play{item.plays === 1 ? '' : 's'}
                  </p>
                  <p class="text-[11px]" style="color: var(--text-muted);">
                    {fmtDuration(item.ms)}
                  </p>
                </div>
              </div>
              <div class="mt-2 ml-6.5 h-1 overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
                <div
                  class="row-bar h-full rounded-full"
                  style="width: {pct.toFixed(1)}%; background-color: var(--accent);"
                ></div>
              </div>
            </button>
          {/each}
        {:else}
          {#each topArtists as item, i (item.artist)}
            {@const pct = (item.plays / maxArtistPlays) * 100}
            <button
              type="button"
              class="row-interactive block w-full cursor-pointer rounded-lg px-2 py-2.5 text-left text-xs"
              style="border-color: var(--border-hairline);"
              onclick={() => item.artistObj && onInspectArtist(item.artistObj)}
              disabled={!item.artistObj}
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-start gap-2.5">
                  <span class="mono-num w-4 shrink-0 pt-0.5 text-right" style="color: var(--text-muted);">
                    {i + 1}
                  </span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="row-label truncate font-medium" style="color: var(--text-primary);">
                        {item.artist}
                      </span>
                      <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
                        <ArrowUpRight class="h-3 w-3" />
                      </span>
                    </div>
                    <p class="mono-num text-[11px]" style="color: var(--text-muted);">
                      {item.sharePct}% of monthly plays
                    </p>
                  </div>
                </div>
                <div class="mono-num shrink-0 text-right">
                  <p class="font-medium" style="color: var(--text-primary);">
                    {item.plays.toLocaleString()} play{item.plays === 1 ? '' : 's'}
                  </p>
                  <p class="text-[11px]" style="color: var(--text-muted);">
                    {fmtDuration(item.ms)}
                  </p>
                </div>
              </div>
              <div class="mt-2 ml-6.5 h-1 overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
                <div
                  class="row-bar h-full rounded-full"
                  style="width: {pct.toFixed(1)}%; background-color: var(--accent);"
                ></div>
              </div>
            </button>
          {/each}
        {/if}
      </div>
    </div>
  {/if}

  {#snippet footer()}
    <div class="flex w-full items-center justify-between gap-2">
      <button
        type="button"
        class="pressable row-hover inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:cursor-default disabled:opacity-40"
        style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        disabled={!prevMonth}
        onclick={() => prevMonth && onSelectMonth(prevMonth)}
      >
        <ChevronLeft class="h-3.5 w-3.5" />
        <span>{prevMonth ? `${MONTH_NAMES[prevMonth.m]} ${prevMonth.y}` : 'Earlier'}</span>
      </button>

      <button
        type="button"
        class="pressable row-hover inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:cursor-default disabled:opacity-40"
        style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        disabled={!nextMonth}
        onclick={() => nextMonth && onSelectMonth(nextMonth)}
      >
        <span>{nextMonth ? `${MONTH_NAMES[nextMonth.m]} ${nextMonth.y}` : 'Later'}</span>
        <ChevronRight class="h-3.5 w-3.5" />
      </button>
    </div>
  {/snippet}
</Modal>
