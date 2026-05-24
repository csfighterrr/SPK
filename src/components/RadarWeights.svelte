<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Chart,
    RadarController,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Title,
    Tooltip,
    Legend
  } from 'chart.js';

  Chart.register(
    RadarController,
    RadialLinearScale,
    PointElement,
    LineElement,
    Filler,
    Title,
    Tooltip,
    Legend
  );

  export let labels: string[] = [];
  export let datasets: {
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
  }[] = [];
  export let title = '';

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  const COLORS = [
    'rgba(59, 130, 246, 0.2)',
    'rgba(16, 185, 129, 0.2)',
    'rgba(239, 68, 68, 0.2)',
    'rgba(245, 158, 11, 0.2)',
    'rgba(139, 92, 246, 0.2)'
  ];

  const BORDER_COLORS = [
    'rgb(59, 130, 246)',
    'rgb(16, 185, 129)',
    'rgb(239, 68, 68)',
    'rgb(245, 158, 11)',
    'rgb(139, 92, 246)'
  ];

  function createChart() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    chart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels,
        datasets: datasets.map((ds, i) => ({
          label: ds.label,
          data: ds.data,
          backgroundColor: ds.backgroundColor ?? COLORS[i % COLORS.length],
          borderColor: ds.borderColor ?? BORDER_COLORS[i % BORDER_COLORS.length],
          borderWidth: 2,
          pointBackgroundColor: BORDER_COLORS[i % BORDER_COLORS.length],
          pointRadius: 4
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: !!title, text: title }
        },
        scales: {
          r: {
            beginAtZero: true,
            max: 1,
            ticks: { stepSize: 0.2 }
          }
        }
      }
    });
  }

  function updateChart() {
    if (!chart) return;
    chart.data.labels = labels;
    chart.data.datasets = datasets.map((ds, i) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: ds.backgroundColor ?? COLORS[i % COLORS.length],
      borderColor: ds.borderColor ?? BORDER_COLORS[i % BORDER_COLORS.length],
      borderWidth: 2,
      pointBackgroundColor: BORDER_COLORS[i % BORDER_COLORS.length],
      pointRadius: 4
    }));
    chart.update('none');
  }

  onMount(() => {
    createChart();
    return () => chart?.destroy();
  });

  $: if (chart && (labels.length > 0 || datasets.length > 0)) {
    updateChart();
  }
</script>

<div class="chart-container" style="height: 400px;">
  <canvas bind:this={canvas}></canvas>
</div>
