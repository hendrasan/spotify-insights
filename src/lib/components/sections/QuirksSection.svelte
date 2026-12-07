<script lang="ts">
  import { CornerDownRight } from '@lucide/svelte';
  import type { ComputedAnalytics } from '../../types';

  interface Props {
    data: ComputedAnalytics;
  }

  let { data }: Props = $props();
</script>

<section id="sec-quirks" class="scroll-mt-32 space-y-5 enter-stagger" style="--enter-delay: 140ms;">
  <div>
    <h2 class="text-lg font-semibold tracking-tight" style="color: var(--text-primary);">
      Session &amp; playback quirks
    </h2>
    <p class="text-[13px]" style="color: var(--text-secondary);">
      Songs that open and close your listening sessions, tracks you never skip, and back-to-back song pairings.
    </p>
  </div>

  <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
    <!-- Openers & Closers -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Session openers &amp; closers</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Songs you most often start or end a sitting with (30+ min gap between sessions)
        </p>
      </div>
      <div class="space-y-5 p-4 text-xs">
        <div>
          <p class="mb-1.5 text-xs font-semibold" style="color: var(--text-primary);">Top openers</p>
          <div class="divide-y" style="border-color: var(--border-hairline);">
            {#each data.openers as item}
              <div
                class="flex items-center justify-between gap-3 py-2"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                </div>
                <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">{item.count}×</span>
              </div>
            {/each}
          </div>
        </div>

        <div>
          <p class="mb-1.5 text-xs font-semibold" style="color: var(--text-primary);">Top closers</p>
          <div class="divide-y" style="border-color: var(--border-hairline);">
            {#each data.closers as item}
              <div
                class="flex items-center justify-between gap-3 py-2"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0">
                  <p class="truncate font-medium" style="color: var(--text-primary);">{item.track}</p>
                  <p class="truncate text-[11px]" style="color: var(--text-muted);">{item.artist}</p>
                </div>
                <span class="mono-num shrink-0 font-medium" style="color: var(--text-primary);">{item.count}×</span>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </div>

    <!-- Never Skipped Hall of Fame -->
    <div class="surface-card flex flex-col overflow-hidden">
      <div class="px-4 py-3.5" style="border-bottom: 1px solid var(--border-hairline);">
        <h3 class="text-sm font-medium" style="color: var(--text-primary);">Tracks you never skip</h3>
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Played 10+ times and let finish at least 95% of the time
        </p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.neverSkipped.length}
          {#each data.neverSkipped as t}
            <div
              class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              style="border-color: var(--border-hairline);"
            >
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
        <p class="mt-0.5 text-xs" style="color: var(--text-muted);">
          Songs you most often listen to right after each other
        </p>
      </div>
      <div class="divide-y" style="border-color: var(--border-hairline);">
        {#if data.pairings.length}
          {#each data.pairings as p}
            <div
              class="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              style="border-color: var(--border-hairline);"
            >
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
</section>
