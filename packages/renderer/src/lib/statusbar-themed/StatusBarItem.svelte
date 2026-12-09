<script lang="ts">
import type { StatusBarEntry } from '@desktop-framework/api';

import { StatusBarEntryViewModel } from './status-bar-entry';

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
  class="{viewModel.enabledOpacity()} {viewModel.cursorClass()} px-3 flex h-full items-center relative focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--pd-button-focus-ring)"
  aria-label={viewModel.accessibleName()}
  title={tooltipText}>
  {#if iconClass}
    <span class="{iconClass} w-4 h-4 text-lg leading-none inline-flex items-center justify-center" aria-hidden="true" data-task-button="{tooltipText}"></span>
  {/if}
  {#if entry.text}
    <span class="ml-1">{entry.text}</span>
  {/if}
  {#if entry.highlight}
    <span role="status" class="absolute bg-(--pd-notification-dot) rounded-full p-1 top-[3px] right-[3px]"></span>
  {/if}
</button>
