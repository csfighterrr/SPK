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
  export let values: number[] = [];
  export let title = '';

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  const COLORS = [
    'rgba(59, 130, 246, 0.8)',
    'rgba(16, 185, 129, 0.8)',
    'rgba(245, 158, 11, 0.8)',
    'rgba(239, 68, 68, 0.8)',
    'rgba(139, 92, 246, 0.8)',
    'rgba(236, 72, 153, 0.8)',
    'rgba(14, 165, 233, 0.8)',
    'rgba(168, 85, 247, 0.8)'
  ];

  function getGradient(value: number, max: number): string {
    const ratio = max > 0 ? value / max : 0;
    const r = Math.round(255 * (1 - ratio));
    const g = Math.round(50 + 205 * ratio);
    const b = Math.round(100 * (1 - ratio));
    return `rgba(${r}, ${g}, ${b}, 0.8)`;
  }

  function createChart() {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxVal = Math.max(...values, 1);

    chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Total Borda Score',
            data: values,
            backgroundColor: values.map((v) => getGradient(v, maxVal)),
            borderColor: values.map((v) =>
              getGradient(v, maxVal).replace('0.8', '1')
            ),
            borderWidth: 1,
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          title: { display: !!title, text: title },
          legend: { display: false }
        },
        scales: {
          x: {
            beginAtZero: true,
            title: { display: true, text: 'Borda Points' }
          },
          y: {
            ticks: {
              font: { weight: 'bold' as const }
            }
          }
        }
      }
    });
  }

  function updateChart() {
    if (!chart) return;
    chart.data.labels = labels;
    const maxVal = Math.max(...values, 1);
    chart.data.datasets[0].data = values;
    chart.data.datasets[0].backgroundColor = values.map((v) =>
      getGradient(v, maxVal)
    );
    chart.data.datasets[0].borderColor = values.map((v) =>
      getGradient(v, maxVal).replace('0.8', '1')
    );
    chart.update('none');
  }

  onMount(() => {
    createChart();
    return () => chart?.destroy();
  });

  $: if (chart && labels.length > 0) {
    updateChart();
  }
</script>

<div class="chart-container" style="height: 250px;">
  <canvas bind:this={canvas}></canvas>
</div>
