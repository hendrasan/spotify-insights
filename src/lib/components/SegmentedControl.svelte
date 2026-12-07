<script lang="ts" generics="T extends string">
  interface Option<V extends string> {
    value: V;
    label: string;
  }

  interface Props {
    options: readonly Option<T>[];
    value: T;
    onchange: (val: T) => void;
    ariaLabel?: string;
    size?: 'sm' | 'md';
  }

  let { options, value, onchange, ariaLabel = 'Switch option', size = 'sm' }: Props = $props();

  let activeIndex = $derived(Math.max(0, options.findIndex((o) => o.value === value)));
  let itemRefs: (HTMLButtonElement | null)[] = $state([]);
  let thumbStyle = $state('');

  $effect(() => {
    const el = itemRefs[activeIndex];
    if (!el) return;
    thumbStyle = `width: ${el.offsetWidth}px; transform: translateX(${el.offsetLeft - 2}px);`;
  });
</script>

<div
  class="relative inline-flex items-center rounded-lg p-0.5 select-none"
  style="background-color: var(--bg-subtle); box-shadow: inset 0 0 0 1px var(--border-hairline);"
  role="tablist"
  aria-label={ariaLabel}
>
  {#if thumbStyle}
    <span
      class="seg-thumb pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 rounded-[6px]"
      style="background-color: var(--bg-surface); box-shadow: 0 1px 2px rgba(0,0,0,0.08), 0 0 0 1px var(--border-hairline); {thumbStyle}"
      aria-hidden="true"
    ></span>
  {/if}

  {#each options as opt, i (opt.value)}
    <button
      bind:this={itemRefs[i]}
      type="button"
      role="tab"
      aria-selected={opt.value === value}
      class="pressable relative z-10 rounded-[6px] font-medium whitespace-nowrap {size === 'sm'
        ? 'px-2.5 py-1 text-xs'
        : 'px-3 py-1.5 text-[13px]'}"
      style="color: {opt.value === value ? 'var(--text-primary)' : 'var(--text-secondary)'};"
      onclick={() => onchange(opt.value)}
    >
      {opt.label}
    </button>
  {/each}
</div>

<style>
  .seg-thumb {
    transition:
      transform 200ms var(--ease-out),
      width 200ms var(--ease-out);
  }

  @media (prefers-reduced-motion: reduce) {
    .seg-thumb {
      transition-duration: 0ms;
    }
  }
</style>
