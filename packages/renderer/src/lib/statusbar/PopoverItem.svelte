<script lang="ts">
import { type StatusBarEntry, SYSTEM_OVERVIEW_POPOVER } from '@desktop-framework/api';
import { tooltip } from '@podman-desktop/ui-svelte';
import { onDestroy } from 'svelte';

import { systemOverviewInfos } from '/@/stores/dashboard/system-overview.svelte';

import Popover from './Popover.svelte';
import { PopoverUtils } from './popover-utils';
import PopoverStatusIcon from './PopoverStatusIcon.svelte';

interface Props {
  entry: StatusBarEntry;
}

let { entry }: Props = $props();

let open = $state(false);
let button = $state<HTMLButtonElement>();

let status = $derived($systemOverviewInfos.status.status);

function toggle(): void {
  open = !open;
}

function close(): void {
  open = false;
}

const toggleDisposable = window.events?.receive(SYSTEM_OVERVIEW_POPOVER.TOGGLE_EVENT, toggle);
onDestroy(() => toggleDisposable?.dispose());

// an empty tip hides the tooltip while the popover is open
function tooltipText(): string {
  return open ? '' : (entry.tooltip ?? '');
}

function onKeyDown(event: KeyboardEvent): void {
  if (open && event.key === 'Escape') {
    close();
    button?.focus();
  }
}
</script>

<svelte:window onkeydown={onKeyDown} />

<button
  bind:this={button}
  class="px-1 py-px flex flex-row h-full items-center gap-1 min-w-fit hover:bg-(--pd-statusbar-hover-bg) hover:cursor-pointer relative"
  aria-haspopup="dialog"
  aria-expanded={open}
  aria-label="System overview: {$systemOverviewInfos.text}"
  onclick={toggle}
  {@attach tooltip(tooltipText)}>
  <PopoverStatusIcon status={$systemOverviewInfos.status} size="12" />
  <span
    class="whitespace-nowrap h-fit {status === 'progressing' || status === 'critical'
      ? PopoverUtils.STATUS_TEXT_CLASS[status]
      : ''}">
    {$systemOverviewInfos.text}
  </span>
</button>

{#if open && button}
  <Popover reference={button} onclose={close} />
{/if}
