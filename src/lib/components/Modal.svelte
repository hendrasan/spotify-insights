<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';

  interface Props {
    open: boolean;
    title: string;
    subtitle?: string;
    maxWidth?: string;
    onclose: () => void;
    children: Snippet;
    footer?: Snippet;
  }

  let { open, title, subtitle, maxWidth = 'max-w-2xl', onclose, children, footer }: Props = $props();

  $effect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onclose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
    onclick={(e) => {
      if (e.target === e.currentTarget) onclose();
    }}
  >
    <div
      class="modal-panel flex w-full {maxWidth} max-h-[88vh] flex-col overflow-hidden rounded-2xl"
      style="background-color: var(--bg-surface); box-shadow: var(--shadow-modal);"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        class="flex items-start justify-between gap-4 px-5 py-4"
        style="border-bottom: 1px solid var(--border-hairline);"
      >
        <div class="min-w-0">
          <h3 class="truncate text-base font-semibold tracking-tight" style="color: var(--text-primary);">
            {title}
          </h3>
          {#if subtitle}
            <p class="mt-0.5 truncate text-xs" style="color: var(--text-secondary);">
              {subtitle}
            </p>
          {/if}
        </div>
        <button
          type="button"
          class="pressable -mr-1.5 -mt-0.5 rounded-lg p-1.5 row-hover"
          style="color: var(--text-muted);"
          aria-label="Close"
          onclick={onclose}
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto px-5 py-4">
        {@render children()}
      </div>

      {#if footer}
        <div
          class="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
          style="border-top: 1px solid var(--border-hairline); background-color: var(--bg-subtle);"
        >
          {@render footer()}
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .modal-backdrop {
    background-color: rgba(0, 0, 0, 0.42);
    backdrop-filter: blur(3px);
    opacity: 1;
    transition: opacity 180ms var(--ease-out);

    @starting-style {
      opacity: 0;
    }
  }

  .modal-panel {
    transform-origin: center;
    opacity: 1;
    transform: scale(1) translateY(0);
    transition:
      transform 220ms var(--ease-out),
      opacity 180ms var(--ease-out);

    @starting-style {
      opacity: 0;
      transform: scale(0.96) translateY(4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .modal-panel {
      @starting-style {
        opacity: 0;
        transform: none;
      }
    }
  }
</style>
