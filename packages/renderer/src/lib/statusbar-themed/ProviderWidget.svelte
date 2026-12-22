<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';
import { Tooltip } from '@podman-desktop/ui-svelte';
import { router } from 'tinro';

import ProviderButton from '/@/lib/statusbar-themed/ProviderButton.svelte';

import ProviderConnectionStatus from './ProviderConnectionStatus.svelte';

interface Props {
  entry: ProviderInfo;
  tooltipTopRight?: boolean;
}

let { entry, tooltipTopRight = false }: Props = $props();

let connections = $derived.by(() => {
  if (entry.containerConnections.length > 0) {
    return entry.containerConnections;
  } else if (entry.kubernetesConnections.length > 0) {
    return entry.kubernetesConnections;
  } else if (entry.vmConnections.length > 0) {
    return entry.vmConnections;
  } else {
    return [entry];
  }
});

function openResources(): void {
  router.goto(`/preferences/resources?focus=${entry.id}`);
}
</script>

<Tooltip top={!tooltipTopRight} topRight={tooltipTopRight}>
  {#snippet tipSnippet()}
    <div class="flex flex-col">
      {#if entry.updateInfo?.version}
        <div class="flex flex-row h-fit pb-1">
          Update available
        </div>
      {/if}
      {#each connections as connection (connection.name)}
        <div class="flex flex-row items-center h-fit">
          <ProviderConnectionStatus status={connection.status} class="mr-1"/>
          : {connection.name}
        </div>
      {/each}
    </div>
  {/snippet}
  <ProviderButton provider={entry} onclick={openResources} />
</Tooltip>
