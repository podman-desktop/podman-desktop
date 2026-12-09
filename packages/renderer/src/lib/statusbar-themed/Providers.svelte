<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';

import { providerInfos } from '/@/stores/providers';

import { ProviderConnections } from './provider';
import ProviderWidget from './ProviderWidget.svelte';

let providers: ProviderInfo[] = $derived(
  $providerInfos.filter(provider => new ProviderConnections(provider).hasConnections()),
);
</script>

{#each providers as entry, index (entry.id)}
  <ProviderWidget entry={entry} tooltipTopRight={index === 0}/>
{/each}
