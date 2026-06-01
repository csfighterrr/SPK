<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Chart,
    ScatterController,
    LinearScale,
    PointElement,
    Title,
    Tooltip,
    Legend
  } from 'chart.js';
  import { competitors, pricingModel } from '../lib/store';
  import { formatRp } from '../lib/currency';
  import { computeMarketStats } from '../lib/market';

  Chart.register(ScatterController, LinearScale, PointElement, Title, Tooltip, Legend);

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  $: comps = $competitors;
  $: tiers = $pricingModel?.tiers ?? [];
  $: stats = computeMarketStats(comps);

  const TIER_COLORS = ['rgba(59,130,246,0.15)', 'rgba(16,185,129,0.15)', 'rgba(239,68,68,0.15)'];
  const TIER_BORDERS = ['rgba(59,130,246,0.5)', 'rgba(16,185,129,0.5)', 'rgba(239,68,68,0.5)'];

  function createChart() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    chart = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: []
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Competitor Prices vs Tier Bands' },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const idx = ctx.dataIndex;
                const c = comps[idx];
                if (c) return `${c.name}: ${formatRp(c.price)} (Quality: ${c.qualityEst}/10)`;
                return formatRp(ctx.parsed.x);
              }
            }
          }
        },
        scales: {
          x: {
            type: 'linear',
            position: 'bottom',
            title: { display: true, text: 'Price (Rp)' },
            ticks: { callback: (v: any) => formatRp(v as number) }
          },
          y: {
            display: false,
            min: -0.5,
            max: 2.5
          }
        }
      }
    });
  }

  function updateChart() {
    if (!chart) return;

    const datasets: any[] = [];

    // Add tier bands as colored rectangles (using scatter with large radius)
    tiers.forEach((tier: any, i: number) => {
      if (tier.floor > 0 && tier.ceiling > tier.floor) {
        datasets.push({
          type: 'scatter' as const,
          label: `${tier.tierName} [${formatRp(tier.floor)} – ${formatRp(tier.ceiling)}]`,
          data: [{ x: (tier.floor + tier.ceiling) / 2, y: 1.5 - i * 0.8 }],
          backgroundColor: TIER_COLORS[i % 3],
          borderColor: TIER_BORDERS[i % 3],
          pointRadius: Math.max(10, (tier.ceiling - tier.floor) / 3000),
          pointHoverRadius: Math.max(12, (tier.ceiling - tier.floor) / 2500),
          showLine: false
        });
      }
    });

    // Add competitor points
    if (comps.length > 0) {
      datasets.push({
        type: 'scatter' as const,
        label: 'Competitors',
        data: comps.map((c, i) => ({ x: c.price, y: 0.3 + i * 0.15 })),
        backgroundColor: 'rgba(107,114,128,0.8)',
        borderColor: 'rgb(107,114,128)',
        pointRadius: 6,
        pointHoverRadius: 8,
        showLine: false
      });
    }

    chart.data.datasets = datasets;
    chart.update('none');
  }

  onMount(() => {
    createChart();
    updateChart();
    return () => chart?.destroy();
  });

  $: if (chart && (comps.length > 0 || tiers.length > 0)) updateChart();
</script>

<div>
  <div class="chart-container" style="height: 250px;">
    <canvas bind:this={canvas}></canvas>
  </div>

  {#if stats.max > 0}
    <div class="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3">
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">Min</div>
        <div class="text-sm font-mono">{formatRp(stats.min)}</div>
      </div>
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">P25</div>
        <div class="text-sm font-mono">{formatRp(stats.p25)}</div>
      </div>
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">Median</div>
        <div class="text-sm font-mono">{formatRp(stats.median)}</div>
      </div>
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">Mean</div>
        <div class="text-sm font-mono">{formatRp(stats.mean)}</div>
      </div>
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">P75</div>
        <div class="text-sm font-mono">{formatRp(stats.p75)}</div>
      </div>
      <div class="p-2 bg-gray-50 rounded text-center">
        <div class="text-xs text-gray-500">Max</div>
        <div class="text-sm font-mono">{formatRp(stats.max)}</div>
      </div>
    </div>
  {/if}
</div>
