<script lang="ts">
  import { assumptions } from '../lib/store';

  let expanded = false;

  function toggleExpanded() {
    expanded = !expanded;
  }

  function sourceColor(source: string): string {
    switch (source) {
      case 'user':
        return 'bg-blue-100 text-blue-800';
      case 'computed':
        return 'bg-purple-100 text-purple-800';
      case 'derived':
        return 'bg-indigo-100 text-indigo-800';
      case 'default':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-50 text-gray-600';
    }
  }

  function sourceLabel(source: string): string {
    switch (source) {
      case 'user':
        return 'User Input';
      case 'computed':
        return 'Computed';
      case 'derived':
        return 'Derived';
      case 'default':
        return 'Default';
      default:
        return source;
    }
  }
</script>

<div class="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
  <!-- Header / Toggle -->
  <button
    onclick={toggleExpanded}
    class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors border-b border-gray-200"
  >
    <div class="flex items-center gap-3">
      <span class="text-lg font-semibold text-gray-800">Assumptions & Sources</span>
      <span class="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-full">
        {$assumptions.length} items
      </span>
    </div>
    <span class="text-gray-400 text-xl">
      {expanded ? '▼' : '▶'}
    </span>
  </button>

  <!-- Expanded Content -->
  {#if expanded}
    <div class="divide-y divide-gray-200">
      {#each $assumptions as item}
        <div class="px-4 py-3 hover:bg-gray-50 transition-colors">
          <div class="flex items-start justify-between gap-3 mb-1">
            <h4 class="font-medium text-gray-800">{item.label}</h4>
            <span class="text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap {sourceColor(item.source)}">
              {sourceLabel(item.source)}
            </span>
          </div>
          <p class="text-sm text-gray-600 font-mono">
            {item.value}
          </p>
        </div>
      {/each}
    </div>

    <!-- Footer Info -->
    <div class="bg-gray-50 px-4 py-3 text-xs text-gray-500">
      <p>
        <strong>Legend:</strong>
        <span class="inline-block {sourceColor('user')} px-2 py-1 rounded mr-2">User Input</span>
        <span class="inline-block {sourceColor('computed')} px-2 py-1 rounded mr-2">Computed</span>
        <span class="inline-block {sourceColor('derived')} px-2 py-1 rounded mr-2">Derived</span>
        <span class="inline-block {sourceColor('default')} px-2 py-1 rounded">Default</span>
      </p>
    </div>
  {/if}
</div>
