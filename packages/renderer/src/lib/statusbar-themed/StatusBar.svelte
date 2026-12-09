<script lang="ts">
import { ExperimentalTasksSettings } from '@desktop-framework/api';
import { onMount } from 'svelte';

import { isHighContrast } from '/@/stores/appearance';
import { statusBarEntries } from '/@/stores/statusbar';

import Providers from './Providers.svelte';
import { StatusBarEntries } from './status-bar-entries';
import StatusBarItem from './StatusBarItem.svelte';
import TaskIndicator from './TaskIndicator.svelte';

let experimentalTaskStatusBar: boolean = $state(false);

let entries = $derived(new StatusBarEntries($statusBarEntries));

onMount(async () => {
  experimentalTaskStatusBar = await window.isExperimentalConfigurationEnabled(
    `${ExperimentalTasksSettings.SectionName}.${ExperimentalTasksSettings.StatusBar}`,
  );
});
</script>

<div
  class="flex justify-between px-1 bg-[var(--pd-statusbar-bg)] text-[var(--pd-statusbar-text)] text-sm space-x-2 z-40"
  role="contentinfo"
  aria-label="Status Bar"
  data-pd-force-theme={$isHighContrast ? 'hc-dark' : 'dark'}>
  <div class="flex flex-nowrap gap-x-1.5 h-full text-ellipsis whitespace-nowrap">
    <Providers/>
    {#each entries.left as entry, index (entry.id ?? index)}
      <StatusBarItem entry={entry} />
    {/each}
  </div>
  <div class="flex flex-wrap flex-row-reverse gap-x-1.5 h-full place-self-end">
    {#each entries.right as entry, index (entry.id ?? index)}
      <StatusBarItem entry={entry} />
    {/each}
    {#if experimentalTaskStatusBar}
      <TaskIndicator />
    {/if}
  </div>
</div>
