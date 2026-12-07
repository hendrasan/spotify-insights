<script lang="ts">
  import { FolderOpen, FileJson, ChevronDown, Sun, Moon, ShieldCheck, CircleHelp, Eye, ArrowRight } from '@lucide/svelte';
  import { extractFilesFromDataTransfer } from '../file-utils';
  import TutorialSteps from './TutorialSteps.svelte';

  interface Props {
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    onFilesSelected: (files: File[]) => void;
    onOpenFilePicker: () => void;
    onOpenFolderPicker: () => void;
    onLoadSample: () => void;
  }

  let { theme, onToggleTheme, onFilesSelected, onOpenFilePicker, onOpenFolderPicker, onLoadSample }: Props = $props();

  let dragging = $state(false);
  let dragDepth = 0;
  let tutorialOpen = $state(false);

  function handleDragEnter(e: DragEvent) {
    e.preventDefault();
    dragDepth++;
    dragging = true;
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dragging = false;
  }

  async function handleDrop(e: DragEvent) {
    e.preventDefault();
    dragDepth = 0;
    dragging = false;
    if (!e.dataTransfer) return;
    const files = await extractFilesFromDataTransfer(e.dataTransfer);
    if (files.length) onFilesSelected(files);
  }
</script>

<div class="min-h-screen flex flex-col">
  <!-- Minimal Top Bar -->
  <header class="mx-auto flex w-full max-w-3xl items-center justify-between px-5 pt-7 pb-4">
    <div class="flex items-center gap-2">
      <span
        class="flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold"
        style="background-color: var(--text-primary); color: var(--bg-page);"
      >
        S
      </span>
      <span class="text-sm font-semibold tracking-tight" style="color: var(--text-primary);">
        Spotify Insights
      </span>
    </div>

    <button
      type="button"
      class="pressable flex h-8 w-8 items-center justify-center rounded-lg row-hover"
      style="color: var(--text-secondary);"
      aria-label="Toggle color theme"
      onclick={onToggleTheme}
    >
      {#if theme === 'dark'}
        <Sun class="h-4 w-4" />
      {:else}
        <Moon class="h-4 w-4" />
      {/if}
    </button>
  </header>

  <!-- Main Stage (top-anchored so expanding the guide never shifts elements above) -->
  <main class="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-10 pb-16 sm:pt-20">
    <div class="space-y-8">
      <div class="max-w-xl space-y-2.5">
        <h1
          class="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          style="color: var(--text-primary);"
        >
          Your Spotify Insights, Unwrapped.
        </h1>
        <p class="text-[15px] leading-relaxed" style="color: var(--text-secondary);">
          Upload your Spotify Extended Streaming History to see your streaks, monthly favorites, listening habits, and
          top tracks, for one year or all time.
        </p>
      </div>

      <!-- Dropzone -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="dropzone surface-card relative overflow-hidden p-7 sm:p-10"
        class:is-dragging={dragging}
        ondragenter={handleDragEnter}
        ondragover={handleDragOver}
        ondragleave={handleDragLeave}
        ondrop={handleDrop}
      >
        <div class="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div class="space-y-1.5">
            <div class="flex items-center gap-2">
              <FileJson class="h-4 w-4" style="color: var(--accent);" />
              <h2 class="text-[15px] font-medium" style="color: var(--text-primary);">
                {dragging ? 'Release to inspect archive' : 'Drop JSON files or your unzipped folder'}
              </h2>
            </div>
            <p class="max-w-md text-[13px] leading-relaxed" style="color: var(--text-secondary);">
              Merges multi-year exports and split files like
              <code class="mono-num text-xs" style="color: var(--text-primary);">2026.json</code> +
              <code class="mono-num text-xs" style="color: var(--text-primary);">2026_1.json</code>
              automatically.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              class="pressable inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-medium"
              style="background-color: var(--text-primary); color: var(--bg-page);"
              onclick={onOpenFilePicker}
            >
              Select files
            </button>
            <button
              type="button"
              class="pressable inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium row-hover"
              style="background-color: var(--bg-subtle); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
              onclick={onOpenFolderPicker}
            >
              <FolderOpen class="h-3.5 w-3.5" />
              Select folder
            </button>
          </div>
        </div>

        <div
          class="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 pt-4 text-xs"
          style="border-top: 1px solid var(--border-hairline); color: var(--text-muted);"
        >
          <span class="inline-flex items-center gap-1.5">
            <ShieldCheck class="h-3.5 w-3.5 shrink-0" style="color: var(--accent);" />
            Parsed locally in your browser. Nothing leaves your device.
          </span>

          <button
            type="button"
            class="pressable group inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 font-medium row-hover"
            style="color: var(--text-primary);"
            onclick={onLoadSample}
          >
            <Eye class="h-3.5 w-3.5" style="color: var(--accent);" />
            <span>Preview sample report</span>
            <ArrowRight
              class="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              style="color: var(--text-muted);"
            />
          </button>
        </div>
      </div>

      <!-- Collapsible Guide -->
      <div class="surface-card overflow-hidden">
        <button
          type="button"
          class="row-interactive flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
          aria-expanded={tutorialOpen}
          onclick={() => (tutorialOpen = !tutorialOpen)}
        >
          <div class="flex items-start gap-3.5 min-w-0">
            <span
              class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style="background-color: var(--accent-soft); color: var(--accent);"
            >
              <CircleHelp class="h-4 w-4" />
            </span>
            <div class="min-w-0">
              <p class="text-[15px] font-semibold tracking-tight" style="color: var(--text-primary);">
                How to get your Spotify Extended Streaming History
              </p>
              <p class="mt-0.5 text-[13px]" style="color: var(--text-secondary);">
                Don’t have your files yet? Follow these 6 steps to download your archive from Spotify.
              </p>
            </div>
          </div>

          <span
            class="chevron inline-flex shrink-0"
            style="color: var(--text-muted); transform: rotate({tutorialOpen ? 180 : 0}deg);"
          >
            <ChevronDown class="h-4 w-4" />
          </span>
        </button>

        <div
          class="accordion-grid"
          class:is-open={tutorialOpen}
          aria-hidden={!tutorialOpen}
          inert={!tutorialOpen}
        >
          <div class="accordion-inner">
            <div class="px-5 pt-4 pb-5 sm:px-6" style="border-top: 1px solid var(--border-hairline);">
              <TutorialSteps />
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>

<style>
  .dropzone {
    border: 1px dashed var(--border-strong);
    box-shadow: none;
    transition:
      border-color 180ms var(--ease-out),
      background-color 180ms var(--ease-out),
      transform 180ms var(--ease-out);
  }

  .dropzone.is-dragging {
    border-color: var(--accent);
    background-color: var(--accent-soft);
    transform: scale(1.005);
  }

  .chevron {
    transition: transform 220ms var(--ease-out);
  }

  .accordion-grid {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition:
      grid-template-rows 240ms var(--ease-out),
      opacity 180ms var(--ease-out);
  }

  .accordion-grid.is-open {
    grid-template-rows: 1fr;
    opacity: 1;
  }

  .accordion-inner {
    overflow: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    .chevron,
    .accordion-grid {
      transition-duration: 0ms;
    }
  }
</style>
