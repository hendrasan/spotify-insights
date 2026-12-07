<script lang="ts">
  import { Search, ArrowUpRight } from '@lucide/svelte';
  import SegmentedControl from '../SegmentedControl.svelte';
  import { fmtDuration, fmtMetric } from '../../format';
  import type {
    ArtistStat,
    ComputedAnalytics,
    LeaderboardSort,
    LeaderboardTab,
    MetricMode,
    TrackStat,
  } from '../../types';

  interface Props {
    data: ComputedAnalytics;
    metric: MetricMode;
    onInspectArtist: (artist: ArtistStat) => void;
    onInspectTrack: (track: TrackStat) => void;
  }

  let { data, metric, onInspectArtist, onInspectTrack }: Props = $props();

  const lbTabs: readonly { value: LeaderboardTab; label: string }[] = [
    { value: 'tracks', label: 'Tracks' },
    { value: 'artists', label: 'Artists' },
    { value: 'albums', label: 'Albums' },
  ];

  let activeLb = $state<LeaderboardTab>('tracks');
  let search = $state('');
  let sortBy = $state<LeaderboardSort>('metric');
  let visibleLimit = $state(50);

  // Reset pagination when tab or search changes
  $effect(() => {
    void activeLb;
    void search;
    visibleLimit = 50;
  });

  let top10Artists = $derived.by(() => {
    return Array.from(data.artistsMap.values())
      .sort((a, b) => (metric === 'time' ? b.ms - a.ms : b.plays - a.plays))
      .slice(0, 10);
  });

  let maxArtistVal = $derived.by(() => {
    const first = top10Artists[0];
    if (!first) return 1;
    return Math.max(1, metric === 'time' ? first.ms : first.plays);
  });

  let filteredRows = $derived.by(() => {
    const q = search.toLowerCase().trim();

    if (activeLb === 'tracks') {
      const list = Array.from(data.tracksMap.values()).filter(
        (t) =>
          !q ||
          t.track.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q),
      );
      list.sort((a, b) => {
        if (sortBy === 'name') return a.track.localeCompare(b.track);
        if (sortBy === 'ms' || (sortBy === 'metric' && metric === 'time')) return b.ms - a.ms;
        return b.plays - a.plays;
      });
      return { kind: 'tracks' as const, items: list };
    }

    if (activeLb === 'artists') {
      const list = Array.from(data.artistsMap.values()).filter(
        (a) => !q || a.artist.toLowerCase().includes(q),
      );
      list.sort((a, b) => {
        if (sortBy === 'name') return a.artist.localeCompare(b.artist);
        if (sortBy === 'ms' || (sortBy === 'metric' && metric === 'time')) return b.ms - a.ms;
        return b.plays - a.plays;
      });
      return { kind: 'artists' as const, items: list };
    }

    const list = Array.from(data.albumsMap.values()).filter(
      (a) => !q || a.album.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q),
    );
    list.sort((a, b) => {
      if (sortBy === 'name') return a.album.localeCompare(b.album);
      if (sortBy === 'ms' || (sortBy === 'metric' && metric === 'time')) return b.ms - a.ms;
      return b.plays - a.plays;
    });
    return { kind: 'albums' as const, items: list };
  });
</script>

<section id="sec-leaderboards" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 190ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Top artists &amp; leaderboards
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      Select any artist to inspect their monthly curve and top tracks, or search across your entire catalog.
    </p>
  </div>

  <!-- Tactile Native Top 10 Artist Bar List -->
  <div class="surface-card overflow-hidden">
    <div
      class="flex items-baseline justify-between gap-2 px-5 py-3.5"
      style="border-bottom: 1px solid var(--border-hairline);"
    >
      <h3 class="text-sm font-medium" style="color: var(--text-primary);">Top 10 artists</h3>
      <span class="text-xs" style="color: var(--text-muted);">Click a row to inspect</span>
    </div>

    <div class="divide-y" style="border-color: var(--border-hairline);">
      {#each top10Artists as artist, i (artist.artist)}
        {@const pct = ((metric === 'time' ? artist.ms : artist.plays) / maxArtistVal) * 100}
        <button
          type="button"
          class="row-interactive relative flex w-full cursor-pointer items-center gap-4 px-5 py-3 text-left text-xs"
          style="border-color: var(--border-hairline);"
          onclick={() => onInspectArtist(artist)}
        >
          <span class="mono-num w-5 shrink-0 text-right" style="color: var(--text-muted);">{i + 1}</span>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-3">
              <span class="row-label truncate text-[13px] font-medium" style="color: var(--text-primary);">
                {artist.artist}
              </span>
              <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">
                {fmtMetric(artist.ms, artist.plays, metric)}
              </span>
            </div>
            <div class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full" style="background-color: var(--bg-subtle);">
              <div
                class="row-bar h-full rounded-full"
                style="width: {pct.toFixed(1)}%; background-color: var(--accent);"
              ></div>
            </div>
          </div>
          <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
            <ArrowUpRight class="h-3.5 w-3.5" />
          </span>
        </button>
      {/each}
    </div>
  </div>

  <!-- Searchable / Sortable Full Leaderboard -->
  <div class="surface-card overflow-hidden">
    <div
      class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      style="border-bottom: 1px solid var(--border-hairline);"
    >
      <SegmentedControl
        options={lbTabs}
        value={activeLb}
        onchange={(v) => (activeLb = v)}
        ariaLabel="Leaderboard category"
      />

      <div class="flex w-full items-center gap-2 sm:w-auto">
        <div class="relative flex-1 sm:w-60">
          <Search
            class="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style="color: var(--text-muted);"
          />
          <input
            type="text"
            bind:value={search}
            placeholder="Filter catalog..."
            class="w-full rounded-lg py-1.5 pr-3 pl-8 text-xs"
            style="background-color: var(--bg-subtle); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
          />
        </div>

        <select
          bind:value={sortBy}
          aria-label="Sort leaderboard"
          class="rounded-lg px-2.5 py-1.5 text-xs font-medium"
          style="background-color: var(--bg-subtle); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        >
          <option value="metric">Active metric</option>
          <option value="ms">Time listened</option>
          <option value="plays">Play count</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-xs">
        <thead
          style="background-color: var(--bg-subtle); color: var(--text-muted); border-bottom: 1px solid var(--border-hairline);"
        >
          {#if filteredRows.kind === 'tracks'}
            <tr>
              <th class="w-12 px-4 py-2.5 font-medium">#</th>
              <th class="px-4 py-2.5 font-medium">Track</th>
              <th class="px-4 py-2.5 font-medium">Artist</th>
              <th class="px-4 py-2.5 text-right font-medium">Plays</th>
              <th class="px-4 py-2.5 text-right font-medium">Time</th>
            </tr>
          {:else if filteredRows.kind === 'artists'}
            <tr>
              <th class="w-12 px-4 py-2.5 font-medium">#</th>
              <th class="px-4 py-2.5 font-medium">Artist</th>
              <th class="px-4 py-2.5 text-right font-medium">Unique tracks</th>
              <th class="px-4 py-2.5 text-right font-medium">Plays</th>
              <th class="px-4 py-2.5 text-right font-medium">Time</th>
            </tr>
          {:else}
            <tr>
              <th class="w-12 px-4 py-2.5 font-medium">#</th>
              <th class="px-4 py-2.5 font-medium">Album</th>
              <th class="px-4 py-2.5 font-medium">Artist</th>
              <th class="px-4 py-2.5 text-right font-medium">Plays</th>
              <th class="px-4 py-2.5 text-right font-medium">Time</th>
            </tr>
          {/if}
        </thead>

        <tbody class="divide-y" style="border-color: var(--border-hairline);">
          {#if filteredRows.items.length === 0}
            <tr>
              <td colspan="5" class="px-4 py-8 text-center" style="color: var(--text-muted);">
                No matching entries.
              </td>
            </tr>
          {:else if filteredRows.kind === 'tracks'}
            {#each filteredRows.items.slice(0, visibleLimit) as row, i (row.trackKey)}
              <tr
                class="row-interactive cursor-pointer"
                style="border-color: var(--border-hairline);"
                onclick={() => onInspectTrack(row)}
              >
                <td class="mono-num px-4 py-2.5" style="color: var(--text-muted);">{i + 1}</td>
                <td class="max-w-xs px-4 py-2.5 font-medium" style="color: var(--text-primary);">
                  <span class="flex items-center gap-1.5">
                    <span class="row-label truncate">{row.track}</span>
                    <span class="row-arrow inline-flex shrink-0" style="color: var(--text-muted);">
                      <ArrowUpRight class="h-3 w-3" />
                    </span>
                  </span>
                </td>
                <td class="max-w-xs truncate px-4 py-2.5" style="color: var(--text-secondary);">
                  {row.artist}
                </td>
                <td class="mono-num px-4 py-2.5 text-right" style="color: var(--text-secondary);">
                  {row.plays.toLocaleString()}
                </td>
                <td class="mono-num px-4 py-2.5 text-right font-medium" style="color: var(--text-primary);">
                  {fmtDuration(row.ms)}
                </td>
              </tr>
            {/each}
          {:else if filteredRows.kind === 'artists'}
            {#each filteredRows.items.slice(0, visibleLimit) as row, i (row.artist)}
              <tr
                class="row-interactive cursor-pointer"
                style="border-color: var(--border-hairline);"
                onclick={() => onInspectArtist(row)}
              >
                <td class="mono-num px-4 py-2.5" style="color: var(--text-muted);">{i + 1}</td>
                <td class="px-4 py-2.5 font-medium" style="color: var(--text-primary);">
                  <span class="inline-flex items-center gap-1.5">
                    <span class="row-label inline-block">{row.artist}</span>
                    <span class="row-arrow inline-flex" style="color: var(--text-muted);">
                      <ArrowUpRight class="h-3 w-3" />
                    </span>
                  </span>
                </td>
                <td class="mono-num px-4 py-2.5 text-right" style="color: var(--text-secondary);">
                  {row.tracks.size.toLocaleString()}
                </td>
                <td class="mono-num px-4 py-2.5 text-right" style="color: var(--text-secondary);">
                  {row.plays.toLocaleString()}
                </td>
                <td class="mono-num px-4 py-2.5 text-right font-medium" style="color: var(--text-primary);">
                  {fmtDuration(row.ms)}
                </td>
              </tr>
            {/each}
          {:else}
            {#each filteredRows.items.slice(0, visibleLimit) as row, i (row.albumKey)}
              <tr class="row-hover" style="border-color: var(--border-hairline);">
                <td class="mono-num px-4 py-2.5" style="color: var(--text-muted);">{i + 1}</td>
                <td class="max-w-xs truncate px-4 py-2.5 font-medium" style="color: var(--text-primary);">
                  {row.album}
                </td>
                <td class="max-w-xs truncate px-4 py-2.5" style="color: var(--text-secondary);">
                  {row.artist}
                </td>
                <td class="mono-num px-4 py-2.5 text-right" style="color: var(--text-secondary);">
                  {row.plays.toLocaleString()}
                </td>
                <td class="mono-num px-4 py-2.5 text-right font-medium" style="color: var(--text-primary);">
                  {fmtDuration(row.ms)}
                </td>
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>

    {#if filteredRows.items.length > visibleLimit}
      <div
        class="flex items-center justify-between px-4 py-3 text-xs"
        style="border-top: 1px solid var(--border-hairline);"
      >
        <span class="mono-num" style="color: var(--text-muted);">
          Showing {visibleLimit.toLocaleString()} of {filteredRows.items.length.toLocaleString()}
        </span>
        <button
          type="button"
          class="pressable rounded-md px-3 py-1 font-medium row-hover"
          style="color: var(--accent);"
          onclick={() => (visibleLimit += 50)}
        >
          Show 50 more
        </button>
      </div>
    {/if}
  </div>
</section>
