<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';
import { Spinner } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';

import { ProviderStatus } from './provider';
import arrowUp from './status-icons/arrow-up.svg';

interface Props {
  provider: ProviderInfo;
  onclick: () => void;
}

let { provider, onclick }: Props = $props();

let providerStatus: string = $derived(new ProviderStatus(provider).resolve());

let classes = $derived(`grayscale ${providerStatus === 'stopped' ? 'brightness-50' : ''}`);
</script>

<button
  onclick={onclick}
  class="px-3 flex flex-row h-full items-center gap-2 min-w-fit relative cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--pd-button-focus-ring)"
  aria-label={provider.name}>
  {#if provider.images.icon}
    <div class="relative flex items-center">
    {#if typeof provider.images.icon !== 'string' && provider.images.icon.fontId}
      <span role="img" aria-label={provider.name} class="w-4 h-4 text-lg leading-none inline-flex items-center justify-center podman-desktop-icon-{provider.images.icon.fontId} {classes}"></span>
    {:else if provider.images.icon}
      <span class="w-4 h-4 text-lg leading-none inline-flex items-center justify-center">
        <Icon icon={provider.images.icon} class="{classes} w-4 h-4" title={provider.name} />
      </span>
    {/if}
    {#if providerStatus === 'starting' || providerStatus === 'stopping'}
      <Spinner size="12px" />
    {:else if providerStatus === 'ready' || providerStatus === 'started'}
      <div aria-label="Connection Status Icon" class="h-[7px] w-[7px] absolute top-[0px] right-[-2px] rounded-full bg-(--pd-status-contrast) border-1 border-(--pd-statusbar-area-bg)"></div>
    {:else if providerStatus === 'error'}
      <div aria-label="Connection Status Icon" class="h-[7px] w-[7px] absolute top-[0px] right-[-2px] rounded-full bg-(--pd-state-error) border-1 border-(--pd-statusbar-area-bg)"></div>
    {:else if providerStatus === 'Update available'}
      <Icon icon={arrowUp} title="Connection Status Icon" class="h-[12px] w-auto absolute top-0 right-[-30%]" />
    {/if}
    </div>
  {/if}
  {#if provider.name}
    <span class="whitespace-nowrap h-fit">{provider.name}</span>
  {/if}
</button>
