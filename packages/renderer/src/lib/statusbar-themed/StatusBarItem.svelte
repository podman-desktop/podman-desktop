<script lang="ts">
import type { StatusBarEntry } from '@desktop-framework/api';
import { tooltip as tooltipAttachment } from '@podman-desktop/ui-svelte';

import { StatusBarEntryViewModel } from './status-bar-entry-view-model';

interface Props {
  entry: StatusBarEntry;
}

let { entry }: Props = $props();

let viewModel: StatusBarEntryViewModel = $derived(new StatusBarEntryViewModel(entry));

let iconClass: string | undefined = $derived(viewModel.iconClass());
let tooltipText: string = $derived(viewModel.tooltipText());
</script>

<button
  onclick={async (): Promise<void> => {
    await viewModel.executeCommand();
  }}
  class="{viewModel.enabledOpacity()} px-1 py-px flex h-full items-center {viewModel.hoverClasses()} relative inline-block"
  aria-label={viewModel.accessibleName()}
  {@attach tooltipAttachment(() => tooltipText)}>
  {#if iconClass}
    <span class={iconClass} aria-hidden="true" data-task-button="{tooltipText}"></span>
  {/if}
  {#if entry.text}
    <span class="ml-1">{entry.text}</span>
  {/if}
  {#if entry.highlight}
    <span role="status" class="absolute bg-[var(--pd-notification-dot)] rounded-full p-1 top-[1px] right-[-1px]"></span>
  {/if}
</button>
