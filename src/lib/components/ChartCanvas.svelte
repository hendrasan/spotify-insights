<script lang="ts">
  import { Chart, registerables, type ChartConfiguration } from 'chart.js';

  Chart.register(...registerables);

  interface Props {
    config: ChartConfiguration;
    height?: string;
    themeKey?: string;
  }

  let { config, height = 'h-64', themeKey = 'light' }: Props = $props();

  let canvasEl: HTMLCanvasElement | null = $state(null);

  $effect(() => {
    // Subscribe to config and themeKey so theme toggle cleanly repaints chart tokens
    const currentConfig = config;
    void themeKey;
    if (!canvasEl) return;

    const chart = new Chart(canvasEl, currentConfig);
    return () => {
      chart.destroy();
    };
  });
</script>

<div class="relative w-full {height}">
  <canvas bind:this={canvasEl}></canvas>
</div>
