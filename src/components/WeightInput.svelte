<script lang="ts">
  import type { Criterion } from '../lib/types';
  import { weights } from '../lib/store';

  export let criterion: Criterion;
  export let index: number;
  export let value: number = 0;
  export let dmId: string;

  function updateValue(newVal: number) {
    weights.update((wts) => {
      const updated = [...(wts[dmId] ?? [])];
      updated[index] = newVal;
      return { ...wts, [dmId]: updated };
    });
  }

  function handleSlider(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    updateValue(Math.round(val * 1000) / 1000);
  }

  function handleInput(e: Event) {
    const val = parseFloat((e.target as HTMLInputElement).value);
    if (!isNaN(val) && val >= 0 && val <= 1) {
      updateValue(Math.round(val * 1000) / 1000);
    }
  }
</script>

<div class="flex items-center gap-4 py-1">
  <div class="w-48 text-sm text-gray-700 flex items-center gap-1">
    <span
      class="text-xs px-1.5 py-0.5 rounded font-semibold
        {criterion.type === 'benefit'
          ? 'bg-green-100 text-green-700'
          : 'bg-red-100 text-red-700'}"
    >
      {criterion.type === 'benefit' ? 'B' : 'C'}
    </span>
    {criterion.name}
  </div>
  <input
    type="range"
    min="0"
    max="1"
    step="0.01"
    value={value}
    oninput={handleSlider}
    class="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer
      accent-blue-600"
  />
  <input
    type="number"
    min="0"
    max="1"
    step="0.01"
    value={value}
    oninput={handleInput}
    class="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-center
      focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
  />
</div>
