<script lang="ts">
  import { AlertTriangle, Plus, FolderOpen, Trash2, CheckCircle2, Film } from '@lucide/svelte';
  import Modal from './Modal.svelte';
  import { fmtBytes } from '../format';
  import type { ParsedFileSummary, SplitFileHint } from '../types';

  interface Props {
    open: boolean;
    files: ParsedFileSummary[];
    hints: SplitFileHint[];
    totalRawEvents: number;
    duplicatesRemoved: number;
    onclose: () => void;
    onAddFiles: () => void;
    onAddFolder: () => void;
    onClearAll: () => void;
  }

  let {
    open,
    files,
    hints,
    totalRawEvents,
    duplicatesRemoved,
    onclose,
    onAddFiles,
    onAddFolder,
    onClearAll,
  }: Props = $props();

  let includedFiles = $derived(files.filter((f) => f.included));
  let skippedVideoFiles = $derived(files.filter((f) => !f.included && f.kind === 'video'));

  // Group included files by yearLabel for clean split-part visibility
  let groupedYears = $derived.by(() => {
    const map = new Map<string, ParsedFileSummary[]>();
    for (const f of includedFiles) {
      const key = f.yearLabel ?? 'Other';
      const arr = map.get(key) ?? [];
      arr.push(f);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  });
</script>

<Modal
  {open}
  title="Loaded archive files"
  subtitle="{includedFiles.length} audio file{includedFiles.length === 1 ? '' : 's'} · {totalRawEvents.toLocaleString()} music streams{duplicatesRemoved > 0 ? ` · ${duplicatesRemoved.toLocaleString()} duplicates merged` : ''}"
  maxWidth="max-w-2xl"
  {onclose}
>
  <div class="space-y-4">
    {#if hints.length > 0}
      <div class="space-y-2">
        {#each hints as hint (hint.id)}
          <div
            class="flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-xs leading-relaxed"
            style="background-color: var(--warning-bg); box-shadow: inset 0 0 0 1px var(--warning-border); color: var(--warning-ink);"
          >
            <AlertTriangle class="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{hint.message}</span>
          </div>
        {/each}
      </div>
    {/if}

    <div class="space-y-3">
      {#each groupedYears as [year, yearFiles] (year)}
        <div class="overflow-hidden rounded-xl" style="box-shadow: inset 0 0 0 1px var(--border-hairline);">
          <div
            class="flex items-center justify-between px-3.5 py-2 text-xs"
            style="background-color: var(--bg-subtle); border-bottom: 1px solid var(--border-hairline);"
          >
            <span class="font-medium" style="color: var(--text-primary);">{year}</span>
            <span class="mono-num" style="color: var(--text-muted);">
              {yearFiles.length > 1 ? `${yearFiles.length} split parts merged` : '1 file'}
            </span>
          </div>
          <div class="divide-y" style="border-color: var(--border-hairline);">
            {#each yearFiles as file (file.id)}
              <div
                class="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                style="border-color: var(--border-hairline);"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <CheckCircle2 class="h-3.5 w-3.5 shrink-0" style="color: var(--accent);" />
                    <span class="mono-num truncate font-medium" style="color: var(--text-primary);">
                      {file.name}
                    </span>
                  </div>
                  {#if file.firstDate && file.lastDate}
                    <p class="mono-num mt-0.5 pl-5 text-[11px]" style="color: var(--text-muted);">
                      {file.firstDate} to {file.lastDate}
                    </p>
                  {/if}
                </div>
                <div class="mono-num shrink-0 text-right">
                  <p style="color: var(--text-primary);">{file.validMusicRows.toLocaleString()} plays</p>
                  <p class="text-[11px]" style="color: var(--text-muted);">{fmtBytes(file.sizeBytes)}</p>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>

    {#if skippedVideoFiles.length > 0}
      <div
        class="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs"
        style="background-color: var(--bg-subtle); color: var(--text-secondary);"
      >
        <Film class="h-3.5 w-3.5 shrink-0" style="color: var(--text-muted);" />
        <span>
          Skipped {skippedVideoFiles.length} video history file{skippedVideoFiles.length === 1 ? '' : 's'}
          (<code class="mono-num text-[11px]">Streaming_History_Video_*.json</code>).
        </span>
      </div>
    {/if}
  </div>

  {#snippet footer()}
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
        style="background-color: var(--text-primary); color: var(--bg-page);"
        onclick={() => {
          onclose();
          onAddFiles();
        }}
      >
        <Plus class="h-3.5 w-3.5" />
        Add files
      </button>
      <button
        type="button"
        class="pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium row-hover"
        style="background-color: var(--bg-surface); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        onclick={() => {
          onclose();
          onAddFolder();
        }}
      >
        <FolderOpen class="h-3.5 w-3.5" />
        Add folder
      </button>
    </div>

    <button
      type="button"
      class="pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
      style="color: var(--danger-ink);"
      onclick={() => {
        onclose();
        onClearAll();
      }}
    >
      <Trash2 class="h-3.5 w-3.5" />
      Clear archive
    </button>
  {/snippet}
</Modal>
