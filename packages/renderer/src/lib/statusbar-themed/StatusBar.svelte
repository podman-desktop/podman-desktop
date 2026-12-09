<script lang="ts">
import { ExperimentalTasksSettings } from '@desktop-framework/api';
import { onMount } from 'svelte';

import { statusBarEntries } from '/@/stores/statusbar';

import Providers from './Providers.svelte';
import { StatusBarEntries } from './status-bar-entries';
import StatusBarItem from './StatusBarItem.svelte';
import StatusBarSeparator from './StatusBarSeparator.svelte';
import TaskIndicator from './TaskIndicator.svelte';

let experimentalTaskStatusBar: boolean = $state(false);

let entries = $derived(new StatusBarEntries($statusBarEntries));
let startEntries = $derived(entries.left);
let endEntries = $derived(entries.right.toReversed());

onMount(async () => {
  experimentalTaskStatusBar = await window.isExperimentalConfigurationEnabled(
    `${ExperimentalTasksSettings.SectionName}.${ExperimentalTasksSettings.StatusBar}`,
  );
});
</script>

<div
  class="flex justify-between h-[30px] items-center select-none bg-(--pd-statusbar-area-bg) text-(--pd-statusbar-label) font-sans font-normal text-base leading-normal tracking-normal border-t border-(--pd-statusbar-area-border)"
  role="contentinfo"
  aria-label="Status Bar">
  <div class="flex h-full items-center">
    <!-- a block that can render nothing owns the separator that follows it -->
    <Providers trailingSeparator={startEntries.length > 0} />
    {#each startEntries as entry, index (entry.id ?? index)}
      {#if index > 0}
        <StatusBarSeparator />
      {/if}
      <StatusBarItem entry={entry} />
    {/each}
  </div>

  <div class="flex h-full items-center">
    {#if experimentalTaskStatusBar}
      <TaskIndicator trailingSeparator={endEntries.length > 0} />
    {/if}
    {#each endEntries as entry, index (entry.id ?? index)}
      {#if index > 0}
        <StatusBarSeparator />
      {/if}
      <StatusBarItem entry={entry} />
    {/each}
  </div>
</div>
