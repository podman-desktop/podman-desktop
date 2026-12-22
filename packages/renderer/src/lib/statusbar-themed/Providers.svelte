<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';

import ProviderWidget from '/@/lib/statusbar-themed/ProviderWidget.svelte';
import { providerInfos } from '/@/stores/providers';

import { ProviderConnections } from './provider-connections';

let providers: ProviderInfo[] = $derived(
  $providerInfos.filter(provider => new ProviderConnections(provider).hasConnections()),
);
</script>

{#each providers as entry, i (entry.id)}
  <ProviderWidget entry={entry} tooltipTopRight={i === 0}/>
{/each}
