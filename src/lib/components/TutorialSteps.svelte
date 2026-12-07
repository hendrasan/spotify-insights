<script lang="ts">
  import { ExternalLink } from '@lucide/svelte';

  const steps = [
    {
      title: 'Open Spotify Account Privacy',
      detail: 'Sign in at spotify.com/account/privacy on desktop, or open Settings → Privacy and social on mobile.',
    },
    {
      title: 'Scroll to Download your data',
      detail: 'Find the data archive request controls near the bottom of the page.',
    },
    {
      title: 'Choose Extended streaming history',
      detail: 'Untick "Account data" and tick "Extended streaming history", then submit your request.',
    },
    {
      title: 'Confirm by email',
      detail: 'Open Spotify’s confirmation email and click Confirm. Export preparation only begins after confirmation.',
    },
    {
      title: 'Wait for the archive email',
      detail: 'Spotify usually takes 2–3 weeks (up to 30 days) to prepare the download link.',
    },
    {
      title: 'Unzip and drop here',
      detail: 'Drop the unzipped folder or select your Streaming_History_Audio_*.json files — including split parts like 2021_1.json.',
    },
  ];
</script>

<div class="space-y-4">
  <ol class="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
    {#each steps as step, i}
      <li class="flex items-start gap-3">
        <span
          class="mono-num mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-medium"
          style="background-color: var(--bg-subtle); color: var(--text-secondary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
        >
          {i + 1}
        </span>
        <div class="min-w-0">
          <p class="text-[13px] font-medium leading-snug" style="color: var(--text-primary);">
            {step.title}
          </p>
          <p class="mt-0.5 text-xs leading-relaxed" style="color: var(--text-secondary);">
            {step.detail}
          </p>
        </div>
      </li>
    {/each}
  </ol>

  <div
    class="rounded-xl px-3.5 py-3 text-xs leading-relaxed"
    style="background-color: var(--bg-subtle); box-shadow: inset 0 0 0 1px var(--border-hairline); color: var(--text-secondary);"
  >
    <p>
      <span class="font-medium" style="color: var(--text-primary);">Extended vs. Account data:</span>
      Basic Account data only covers recent months and omits album, shuffle, and skip metadata. Large years in Extended
      history are split across files like
      <code class="mono-num text-[11px]" style="color: var(--text-primary);">2021.json</code>
      and
      <code class="mono-num text-[11px]" style="color: var(--text-primary);">2021_1.json</code>
      — dropping the whole folder merges them automatically.
    </p>
  </div>

  <div class="flex items-center justify-between pt-1">
    <span class="text-xs" style="color: var(--text-muted);">
      Parsed locally in a browser worker. Nothing leaves your device.
    </span>
    <a
      href="https://www.spotify.com/account/privacy/"
      target="_blank"
      rel="noopener noreferrer"
      class="pressable inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
      style="color: var(--accent);"
    >
      Spotify Privacy
      <ExternalLink class="h-3.5 w-3.5" />
    </a>
  </div>
</div>
