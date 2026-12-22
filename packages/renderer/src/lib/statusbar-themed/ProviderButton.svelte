<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';
import { Spinner } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';
import type { Snippet } from 'svelte';

import { ConnectionStatusDisplay } from './connection-status';
import { ProviderDisplayStatus } from './provider-status';
import arrowUp from './status-icons/arrow-up.svg';

interface Props {
  provider: ProviderInfo;
  onclick: () => void;
  class?: string;
  left?: Snippet<[]>;
}

let { provider, onclick, left, class: className }: Props = $props();

let providerStatus = $derived(new ProviderDisplayStatus(provider).value);
let display = $derived(ConnectionStatusDisplay.of(providerStatus));

let classes = $derived(`max-h-[15px] grayscale ${providerStatus === 'stopped' ? 'brightness-50' : ''}`);
</script>

<button
  onclick={onclick}
  class="px-1 py-px flex flex-row h-full items-center gap-1 min-w-fit hover:bg-[var(--pd-statusbar-hover-bg)] hover:cursor-pointer relative {className}"
  aria-label={provider.name}>
  {@render left?.()}
  {#if provider.images.icon}
    <div class="relative flex h-full items-center">
    {#if typeof provider.images.icon !== 'string' && provider.images.icon.fontId}
      <span role="img" aria-label={provider.name} class="podman-desktop-icon-{provider.images.icon.fontId} {classes}"></span>
    {:else if provider.images.icon}
      <Icon icon={provider.images.icon} class={classes} title={provider.name} />
    {/if}
    {#if display.spinner}
      <Spinner size="12px" />
    {:else if providerStatus === 'ready' || providerStatus === 'started' || providerStatus === 'error'}
      <div aria-label="Connection Status Icon"
        class="h-[7px] w-[7px] absolute top-[0px] right-[-2px] rounded-full border-1 border-[var(--pd-statusbar-bg)] {providerStatus === 'error' ? 'bg-[var(--pd-state-error)]' : 'bg-[var(--pd-status-contrast)]'}"></div>
    {:else if providerStatus === 'Update available'}
      <Icon icon={arrowUp} title="Connection Status Icon" class="h-[12px] w-auto absolute top-0 right-[-30%]" />
    {/if}
    </div>
  {/if}
  {#if provider.name}
    <span class="whitespace-nowrap h-fit">{provider.name}</span>
  {/if}
</button>
