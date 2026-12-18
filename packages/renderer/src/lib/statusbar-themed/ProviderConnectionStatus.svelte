<script lang="ts">
import type { ProviderStatus } from '@desktop-framework/extension-api';
import { Spinner } from '@podman-desktop/ui-svelte';

import { ConnectionStatusDisplay } from './connection-status';

interface Props {
  status: ProviderStatus;
  class?: string;
}

let { status, class: className = '' }: Props = $props();

let display = $derived(ConnectionStatusDisplay.of(status));
</script>

{#if display.spinner}
  <Spinner size="12px" label="Connection Status Icon" class={className} />
{:else}
  <div aria-label="Connection Status Icon" class="fa-w-[12px] {display.icon ?? ''} {className}"></div>
{/if}
<span aria-label="Connection Status Name" class={display.color}>{display.name}</span>
