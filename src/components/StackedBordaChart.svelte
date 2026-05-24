<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Chart,
    BarController,
    BarElement,
    CategoryScale,
    LinearScale,
    Title,
    Tooltip,
    Legend
  } from 'chart.js';

  Chart.register(BarController, BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

  export let labels: string[] = [];
  export let datasets: {
    label: string;
    data: number[];
    backgroundColor?: string;
  }[] = [];
  export let title = '';

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  const COLORS = [
    'rgba(59, 130, 246, 0.7)',
    'rgba(16, 185, 129, 0.7)',
    'rgba(239, 68, 68, 0.7)',
    'rgba(245, 158, 11, 0.7)',
    'rgba(139, 92, 246, 0.7)'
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
      type: 'bar',
      data: {
        labels,
        datasets: datasets.map((ds, i) => ({
          label: ds.label,
          data: ds.data,
          backgroundColor: ds.backgroundColor ?? COLORS[i % COLORS.length],
          borderColor: BORDER_COLORS[i % BORDER_COLORS.length],
          borderWidth: 1
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          title: { display: !!title, text: title },
          legend: { position: 'top' },
          tooltip: { mode: 'index' }
        },
        scales: {
          x: {
            stacked: true,
            title: { display: true, text: 'Borda Points' }
          },
          y: {
            stacked: true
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
      borderColor: BORDER_COLORS[i % BORDER_COLORS.length],
      borderWidth: 1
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

<div class="chart-container" style="height: 300px;">
  <canvas bind:this={canvas}></canvas>
</div>
