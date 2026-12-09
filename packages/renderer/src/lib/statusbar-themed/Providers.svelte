<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';

import { providerInfos } from '/@/stores/providers';

import { ProviderConnections } from './provider';
import ProviderWidget from './ProviderWidget.svelte';
import StatusBarSeparator from './StatusBarSeparator.svelte';

interface Props {
  // draw a separator after the last provider, when something follows this block
  trailingSeparator?: boolean;
}

let { trailingSeparator = false }: Props = $props();

let providers: ProviderInfo[] = $derived(
  $providerInfos.filter(provider => new ProviderConnections(provider).hasConnections()),
);
</script>

{#each providers as entry, index (entry.id)}
  {#if index > 0}
    <StatusBarSeparator />
  {/if}
  <ProviderWidget entry={entry} tooltipTopRight={index === 0}/>
{/each}

{#if trailingSeparator && providers.length > 0}
  <StatusBarSeparator />
{/if}
