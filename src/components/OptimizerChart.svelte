<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Chart,
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Title,
    Tooltip,
    Legend,
    Filler
  } from 'chart.js';
  import type { SweepResult } from '../lib/types';
  import { formatRp } from '../lib/currency';

  Chart.register(
    LineController,
    LineElement,
    PointElement,
    LinearScale,
    CategoryScale,
    Title,
    Tooltip,
    Legend,
    Filler
  );

  export let sweepResult: SweepResult;

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  function createChart() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    chart = new Chart(ctx, {
      type: 'line',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          title: { display: true, text: 'Optimizer: Profit & Revenue within Tier' },
          tooltip: {
            callbacks: {
              label: (ctx: any) => `${ctx.dataset.label}: ${formatRp(ctx.parsed.y)}`,
              afterLabel: (ctx: any) => {
                const point = sweepResult.points[ctx.dataIndex];
                if (point) return `Volume: ${point.volume.toLocaleString('id-ID')} units`;
                return '';
              }
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'Price (Rp)' },
            ticks: { callback: (v: any) => formatRp(v as number) }
          },
          y: {
            title: { display: true, text: 'Rp' },
            ticks: { callback: (v: any) => formatRp(v as number) }
          }
        }
      }
    });
  }

  function updateChart() {
    if (!chart || !sweepResult) return;

    const prices = sweepResult.points.map((p) => p.price);
    const revenues = sweepResult.points.map((p) => p.revenue);
    const grossProfits = sweepResult.points.map((p) => p.grossProfit);

    chart.data.labels = prices.map((p) => formatRp(p));

    // Color the optimal point differently
    const optimalIdx = sweepResult.points.findIndex((p) => p.price === sweepResult.optimal.price);

    chart.data.datasets = [
      {
        label: 'Estimated Revenue',
        data: revenues,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: (ctx: any) => (ctx.dataIndex === optimalIdx ? 6 : 0),
        pointBackgroundColor: (ctx: any) => (ctx.dataIndex === optimalIdx ? 'rgb(59, 130, 246)' : 'transparent'),
        pointBorderColor: (ctx: any) => (ctx.dataIndex === optimalIdx ? 'rgb(30, 90, 200)' : 'transparent'),
        pointBorderWidth: 2
      },
      {
        label: 'Estimated Gross Profit',
        data: grossProfits,
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: (ctx: any) => (ctx.dataIndex === optimalIdx ? 6 : 0),
        pointBackgroundColor: (ctx: any) => (ctx.dataIndex === optimalIdx ? 'rgb(16, 185, 129)' : 'transparent'),
        pointBorderColor: (ctx: any) => (ctx.dataIndex === optimalIdx ? 'rgb(5, 150, 100)' : 'transparent'),
        pointBorderWidth: 2
      }
    ];

    chart.update('none');
  }

  onMount(() => {
    createChart();
    updateChart();
    return () => chart?.destroy();
  });

  $: if (chart && sweepResult) updateChart();
</script>

<div class="chart-container" style="height: 350px;">
  <canvas bind:this={canvas}></canvas>
</div>

<style>
  :global(.chart-container) {
    position: relative;
    width: 100%;
  }
</style>
