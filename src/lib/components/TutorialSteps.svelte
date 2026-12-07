<script lang="ts">
  const steps = [
    {
      title: 'Open Spotify Account Privacy in a browser',
      isPrivacyStep: true,
      detail: '',
    },
    {
      title: 'Scroll to Download your data',
      isPrivacyStep: false,
      detail: 'Find the data download section near the bottom of your Account Privacy page.',
    },
    {
      title: 'Choose Extended streaming history',
      isPrivacyStep: false,
      detail: 'Untick "Account data" and tick "Extended streaming history", then submit your request.',
    },
    {
      title: 'Confirm by email',
      isPrivacyStep: false,
      detail: 'Open Spotify’s confirmation email and click Confirm — export preparation only begins after confirmation.',
    },
    {
      title: 'Wait for the archive email',
      isPrivacyStep: false,
      detail: 'Spotify usually takes 2–3 weeks (up to 30 days) to prepare the download link.',
    },
    {
      title: 'Unzip and upload here',
      isPrivacyStep: false,
      detail: 'Drop the unzipped folder or select your Streaming_History_Audio_*.json files — including split parts like 2026_1.json.',
    },
  ];
</script>

<ol class="space-y-0">
  {#each steps as step, i}
    {@const isLast = i === steps.length - 1}
    <li class="relative flex items-start gap-3.5 {isLast ? '' : 'pb-4'}">
      {#if !isLast}
        <span
          class="absolute top-6 bottom-0 left-[11px] w-px"
          style="background-color: var(--border-hairline);"
          aria-hidden="true"
        ></span>
      {/if}

      <span
        class="mono-num relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-medium"
        style="background-color: var(--bg-subtle); color: var(--text-primary); box-shadow: inset 0 0 0 1px var(--border-hairline);"
      >
        {i + 1}
      </span>

      <div class="min-w-0 pt-0.5">
        <p class="text-[13px] font-medium leading-snug" style="color: var(--text-primary);">
          {step.title}
        </p>
        <p class="mt-0.5 text-xs leading-relaxed" style="color: var(--text-secondary);">
          {#if step.isPrivacyStep}
            Visit
            <a
              href="https://www.spotify.com/account/privacy/"
              target="_blank"
              rel="noopener noreferrer"
              class="font-medium underline underline-offset-2"
              style="color: var(--accent);"
            >
              spotify.com/account/privacy
            </a>
            and sign in. Data requests are only available on the web, not inside the Spotify mobile app.
          {:else}
            {step.detail}
          {/if}
        </p>
      </div>
    </li>
  {/each}
</ol>
