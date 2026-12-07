<script lang="ts">
  import { Check, AlertCircle, X } from '@lucide/svelte';
  import { toast } from '../toast.svelte';
</script>

<div
  class="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-[min(360px,calc(100vw-2.5rem))] pointer-events-none"
  role="region"
  aria-label="Notifications"
  onmouseenter={() => toast.pauseAll()}
  onmouseleave={() => toast.resumeAll()}
>
  {#each toast.items as item (item.id)}
    <div
      class="toast-item pointer-events-auto flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm"
      style="background-color: var(--bg-surface); box-shadow: var(--shadow-popover);"
    >
      <div class="mt-0.5 shrink-0">
        {#if item.tone === 'success'}
          <span
            class="flex h-4 w-4 items-center justify-center rounded-full"
            style="background-color: var(--accent-soft); color: var(--accent);"
          >
            <Check class="h-3 w-3" strokeWidth={2.5} />
          </span>
        {:else if item.tone === 'error'}
          <span
            class="flex h-4 w-4 items-center justify-center rounded-full"
            style="background-color: var(--danger-bg); color: var(--danger-ink);"
          >
            <AlertCircle class="h-3 w-3" strokeWidth={2.2} />
          </span>
        {/if}
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-[13px] font-medium leading-snug" style="color: var(--text-primary);">
          {item.title}
        </p>
        {#if item.description}
          <p class="mt-0.5 text-xs leading-relaxed" style="color: var(--text-secondary);">
            {item.description}
          </p>
        {/if}
      </div>
      <button
        type="button"
        class="pressable -mr-1 -mt-0.5 rounded-md p-1"
        style="color: var(--text-muted);"
        aria-label="Dismiss notification"
        onclick={() => toast.dismiss(item.id)}
      >
        <X class="h-3.5 w-3.5" />
      </button>
    </div>
  {/each}
</div>

<style>
  .toast-item {
    opacity: 1;
    transform: translateY(0) scale(1);
    transition:
      transform 240ms var(--ease-out),
      opacity 200ms var(--ease-out);

    @starting-style {
      opacity: 0;
      transform: translateY(100%) scale(0.96);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast-item {
      @starting-style {
        opacity: 0;
        transform: none;
      }
    }
  }
</style>
