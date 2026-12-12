<script lang="ts">
import '@xterm/xterm/css/xterm.css';

import { EmptyScreen } from '@podman-desktop/ui-svelte';
import type { Terminal } from '@xterm/xterm';
import { mount, onDestroy, onMount } from 'svelte';

import type { LogControls } from '/@/lib/terminal/ghostty-log-controls';
import NoLogIcon from '/@/lib/ui/NoLogIcon.svelte';
import TerminalSearchControls from '/@/lib/ui/TerminalSearchControls.svelte';
import TerminalWindow from '/@/lib/ui/TerminalWindow.svelte';
import { containerLogsClearTimestamps } from '/@/stores/container-logs';

import ContainerDetailsLogsClear from './ContainerDetailsLogsClear.svelte';
import type { ContainerInfoUI } from './ContainerInfoUI';

interface Props {
  container: ContainerInfoUI;
}

const { container }: Props = $props();

// logs has been initialized
let noLogs = $state(true);

// the terminal displaying the logs
let logsTerminal = $state<Terminal>();
let useGhostty = $state(import.meta.env.DEV && import.meta.env['VITE_PODMAN_LOG_ENGINE'] === 'ghostty');
let ghostHost: HTMLDivElement;
let ghostView = $state.raw<LogControls>();
const output = $derived(ghostView ?? logsTerminal);
const lifetime = new AbortController();
let generation = 0;

// save previous container
let refContainer: ContainerInfoUI;

let lastLogTimestamp: string | undefined = $derived($containerLogsClearTimestamps[container.id] ?? undefined);

// need to refresh logs when container is switched or state changes
$effect(() => {
  if (
    refContainer &&
    (refContainer.id !== container.id || (refContainer.state !== container.state && container.state !== 'EXITED'))
  ) {
    if (output) {
      noLogs = true;
      output.clear();
      startLogs();
    }
  }
  refContainer = container;
});

// the div containing the terminal
let terminalParentDiv: HTMLDivElement;

function callback(name: string, data: string): void {
  if (name === 'first-message') {
    noLogs = false;
    // clear on the first message
    output?.clear();
  } else if (name === 'data') {
    noLogs = false;
    output?.write(data + '\r');
  }
  if (!useGhostty && !noLogs) {
    window.dispatchEvent(new Event('resize'));
  }
}

function startLogs(): void {
  if (lifetime.signal.aborted) return;
  const current = ++generation;
  void fetchLogs(current).catch((error: unknown) => console.error('Error fetching container logs', error));
}

async function fetchLogs(current: number): Promise<void> {
  await window.logsContainer({
    engineId: container.engineId,
    containerId: container.id,
    callback: (name: string, data: string) => {
      if (current === generation && !lifetime.signal.aborted) callback(name, data);
    },
    since: lastLogTimestamp,
  });
}

function afterTerminalInit(): void {
  if (lifetime.signal.aborted) return;
  if (!logsTerminal) {
    throw new Error('terminal was not set by TerminalWindow. Should not happen');
  }
  // mount the svelte5 component to the terminal xterm element
  let xtermElement = terminalParentDiv.querySelector('.xterm');
  xtermElement ??= terminalParentDiv;
  // add svelte component using this xterm element
  mount(ContainerDetailsLogsClear, {
    target: xtermElement,
    props: {
      terminal: logsTerminal,
      container: container,
    },
  });
  startLogs();
}

onMount(async () => {
  if (!import.meta.env.DEV || !useGhostty) return;
  try {
    const { openLogView } = await import('/@/lib/terminal/ghostty-log-view');
    if (lifetime.signal.aborted) return;
    const view = await openLogView(ghostHost, lifetime.signal);
    if (!view || lifetime.signal.aborted) return;
    ghostView = view;
    startLogs();
  } catch (error: unknown) {
    if (lifetime.signal.aborted) return;
    console.warn('Ghostty log preview unavailable, using xterm.js', error);
    useGhostty = false;
  }
});

onDestroy(() => {
  lifetime.abort();
});
</script>

<EmptyScreen icon={NoLogIcon} title="No Log" message="Log output of {container.name}" hidden={noLogs === false} />

<div
  class="min-w-full flex flex-col"
  class:invisible={noLogs === true}
  class:h-0={noLogs && !useGhostty}
  class:absolute={noLogs && useGhostty}
  class:inset-0={noLogs && useGhostty}
  class:h-full={noLogs === false}
  bind:this={terminalParentDiv}>
  {#if useGhostty}
    {#if ghostView}
      <TerminalSearchControls search={ghostView} />
    {/if}
    <div class="relative min-h-0 flex-1 bg-[var(--pd-terminal-background)] p-[5px] pr-0">
      <div class="h-full overflow-hidden" role="group" aria-label="Container logs" bind:this={ghostHost}></div>
      {#if ghostView}
        {#key container.id}
          <ContainerDetailsLogsClear terminal={ghostView} {container} />
        {/key}
      {/if}
    </div>
  {:else}
    <TerminalWindow search on:init={afterTerminalInit} class="h-full" bind:terminal={logsTerminal} convertEol disableStdIn />
  {/if}
</div>
