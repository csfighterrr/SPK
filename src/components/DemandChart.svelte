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
  import type { TierDemand, TierBoundary } from '../lib/types';
  import { demandData, costData } from '../lib/store';
  import { formatRp } from '../lib/currency';
  import { estimateVolume, computeRevenue } from '../lib/demand';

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

  export let tierDemands: TierDemand[] = [];
  export let tiers: TierBoundary[] = [];

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  $: dd = $demandData;
  $: cd = $costData;

  function generateCurve() {
    if (tiers.length === 0) return { prices: [], revenues: [], grossProfits: [] };
    const min = Math.max(0, tiers[0].floor * 0.5);
    const max = tiers[tiers.length - 1].ceiling * 1.2;
    const step = Math.max(1000, Math.round((max - min) / 80));

    const prices: number[] = [];
    const revenues: number[] = [];
    const grossProfits: number[] = [];

    for (let p = min; p <= max; p += step) {
      const vol = estimateVolume(dd.referencePrice, dd.referenceVolume, dd.elasticity, p);
      const rev = computeRevenue(p, vol);
      const gp = (p - cd.unitCost) * vol - cd.fixedCostMonthly;

      prices.push(p);
      revenues.push(rev);
      grossProfits.push(gp);
    }

    return { prices, revenues, grossProfits };
  }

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
          title: { display: true, text: 'Revenue & Profit vs Price' },
          tooltip: {
            callbacks: {
              label: (ctx: any) => `${ctx.dataset.label}: ${formatRp(ctx.parsed.y)}`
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
    if (!chart) return;
    const { prices, revenues, grossProfits } = generateCurve();

    chart.data.labels = prices.map((p) => formatRp(p));

    chart.data.datasets = [
      {
        label: 'Estimated Revenue',
        data: revenues,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 0
      },
      {
        label: 'Estimated Gross Profit',
        data: grossProfits,
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 0
      }
    ];

    chart.update('none');
  }

  onMount(() => {
    createChart();
    updateChart();
    return () => chart?.destroy();
  });

  $: if (chart && tiers.length > 0) updateChart();
</script>

<div class="chart-container" style="height: 350px;">
  <canvas bind:this={canvas}></canvas>
</div>
