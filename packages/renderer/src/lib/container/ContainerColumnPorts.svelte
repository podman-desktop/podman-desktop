<script lang="ts">
import { faExternalLink } from '@fortawesome/free-solid-svg-icons';
import { Link, Tooltip } from '@podman-desktop/ui-svelte';
import Fa from 'svelte-fa';

import { formatContainerPort, formatPort, getPortKey, isPortPublished } from './container-ports';
import type { ContainerGroupInfoUI, ContainerInfoUI } from './ContainerInfoUI';

interface Props {
  object: ContainerInfoUI | ContainerGroupInfoUI;
}

let { object }: Props = $props();

let container = $derived('ports' in object ? object : undefined);
let isRunning = $derived(container?.state === 'RUNNING');

// Collapse duplicate bindings (e.g. the same port published on IPv4 and IPv6).
let ports = $derived(
  (container?.ports ?? [])
    .map((port, index) => ({
      port,
      key: getPortKey(port, index),
      containerPort: formatContainerPort(port),
      label: formatPort(port),
    }))
    .filter(entry => entry.label !== '')
    .filter((entry, index, entries) => entries.findIndex(other => other.label === entry.label) === index),
);

function portUrl(port: number): string {
  return `http://localhost:${port}`;
}

function openPort(port: number): void {
  window.openExternal(portUrl(port)).catch((err: unknown) => console.error(`Error opening port ${port}`, err));
}
</script>

{#if container && ports.length > 0}
  <div class="flex flex-col gap-y-0.5 text-sm text-[var(--pd-table-body-text)]">
    {#each ports as { port, key, containerPort } (key)}
      {#if isPortPublished(port)}
        <span class="inline-flex items-center gap-x-1">
          {#if isRunning}
            <Tooltip tip={portUrl(port.PublicPort)} bottom>
              <Link onclick={openPort.bind(undefined, port.PublicPort)} aria-label={portUrl(port.PublicPort)}>
                <span class="inline-flex items-center">{port.PublicPort}<Fa icon={faExternalLink} class="ml-1" size="0.7x" /></span>
              </Link>
            </Tooltip>
          {:else}
            <span>{port.PublicPort}</span>
          {/if}
          {#if containerPort}
            <span class="text-[var(--pd-content-text-sub)]">-> {containerPort}</span>
          {/if}
        </span>
      {:else if containerPort}
        <span class="text-[var(--pd-content-text-sub)]">{containerPort}</span>
      {/if}
    {/each}
  </div>
{/if}
