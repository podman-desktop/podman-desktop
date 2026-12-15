<script lang="ts">
import { NavigationPage, type ProviderConnectionInfo, type ProviderInfo } from '@desktop-framework/api';
import { autoUpdate, computePosition, offset, shift } from '@floating-ui/dom';
import { faEye } from '@fortawesome/free-solid-svg-icons';
import { Button } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';
import { router } from 'tinro';

import DashboardIcon from '/@/lib/images/DashboardIcon.svelte';
import { handleNavigation } from '/@/navigation';
import { getConnectionDisplayName, getSystemOverviewStatus } from '/@/stores/dashboard/system-overview.svelte';
import { providerInfos } from '/@/stores/providers';

import { PopoverUtils } from './popover-utils';
import PopoverArrow from './PopoverArrow.svelte';
import PopoverMetrics from './PopoverMetrics.svelte';
import PopoverStatusIcon from './PopoverStatusIcon.svelte';

interface Props {
  reference: HTMLElement;
  onclose: () => void;
}

let { reference, onclose }: Props = $props();

const helper = new PopoverUtils();

let popoverElement: HTMLElement | undefined = $state();

let entries = $derived(helper.getEntries($providerInfos));
let groups = $derived(helper.groupEntries(entries));
let startedContainerEntries = $derived(helper.getStartedContainerEntries(entries));
let onDashboard = $derived($router.path === '/');

function view(provider: ProviderInfo, connection: ProviderConnectionInfo): void {
  helper.navigateToConnection(provider, connection);
  onclose();
}

function openDashboard(): void {
  handleNavigation({ page: NavigationPage.DASHBOARD });
  onclose();
}

function onWindowClick(event: MouseEvent): void {
  if (!(event.target instanceof Node)) return;
  if (!reference.contains(event.target) && !popoverElement?.contains(event.target)) {
    onclose();
  }
}

// same floating-ui setup as the tooltip popup, without flip: the arrow always points down
async function updatePosition(): Promise<void> {
  if (!popoverElement) return;

  const { x, y } = await computePosition(reference, popoverElement, {
    strategy: 'fixed',
    placement: 'top',
    middleware: [offset(12), shift({ padding: 5 })],
  });

  // Re-check after async operation - element may have been unmounted
  if (!popoverElement) return;

  popoverElement.style.left = `${Math.round(x)}px`;
  popoverElement.style.top = `${Math.round(y)}px`;
  popoverElement.style.setProperty(
    '--arrow-left',
    `${helper.getArrowLeft(reference.getBoundingClientRect(), x, popoverElement.offsetWidth)}px`,
  );
  popoverElement.style.visibility = 'visible';
}

$effect((): (() => void) | undefined => {
  if (!popoverElement) return undefined;

  return autoUpdate(reference, popoverElement, () => {
    updatePosition().catch((error: unknown) => console.error('Unable to position the status bar popover', error));
  });
});
</script>

<svelte:window onclick={onWindowClick} />

<div
  bind:this={popoverElement}
  use:helper.portal
  class="fixed left-0 top-0 invisible z-[9999]"
  role="dialog"
  aria-label="System overview">
  <div class="relative w-[500px] max-w-[calc(100vw-1rem)] text-xs select-none">
    <!-- separate from the masked box below, a mask would clip its own shadow -->
    <div class="absolute inset-0 rounded-lg shadow-[0_4px_12px_var(--pd-shadow-color)]" aria-hidden="true"></div>
    <!-- the mask cuts the box bottom border where the arrow is drawn, so box and arrow outline connect -->
    <div
      class="relative rounded-lg border border-(--pd-tooltip-outer-border) bg-(--pd-tooltip-bg) bg-clip-padding backdrop-blur-sm [mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000)] [mask-size:23px_2px,100%_100%] [mask-position:calc(var(--arrow-left)-11.5px)_100%,0_0] [mask-repeat:no-repeat] [mask-composite:exclude]">
      <div class="rounded-[7px] border border-(--pd-tooltip-inner-border) text-(--pd-tooltip-text)">
        <div class="max-h-[70vh] overflow-y-auto px-3 py-1.5 flex flex-col gap-3">
          {#each groups as group (group.label)}
            <div class="flex flex-col gap-2" aria-label="{group.label} connections">
              <div class="font-semibold">{group.label}:</div>
              {#each group.items as { connection, provider } (provider.id + ':' + connection.connectionType + ':' + connection.name)}
                {@const status = getSystemOverviewStatus(connection.status, connection.error)}
                <div class="flex items-center gap-3">
                  <div class="flex-shrink-0 w-10 h-10 flex items-center justify-center">
                    {#if provider.images?.icon}
                      <Icon icon={provider.images.icon} title={provider.name} class="max-w-10 max-h-10 object-contain" />
                    {/if}
                  </div>
                  <div class="flex flex-col flex-1 min-w-0">
                    <div class="flex items-baseline gap-3 min-w-0">
                      <span class="font-semibold whitespace-nowrap">{getConnectionDisplayName(connection)}</span>
                      <span class="text-(--pd-content-text-sub) text-[11px] truncate">
                        {provider.name}{provider.version ? ` – v${provider.version}` : ''}
                      </span>
                    </div>
                    <div class="flex items-center gap-1 text-[11px] {PopoverUtils.STATUS_TEXT_CLASS[status.status]}">
                      <PopoverStatusIcon {status} size="12" />
                      <span>{group.label}</span>
                    </div>
                  </div>
                  <Button
                    type="secondary"
                    icon={faEye}
                    aria-label="View {getConnectionDisplayName(connection)}"
                    onclick={view.bind(undefined, provider, connection)}>
                    View
                  </Button>
                </div>
              {/each}
            </div>
          {/each}
        </div>

        {#if startedContainerEntries.length > 0}
          <div class="border-t border-(--pd-statusbar-area-border) px-3 py-1.5">
            <PopoverMetrics entries={startedContainerEntries} />
          </div>
        {/if}

        {#if !onDashboard}
          <div class="border-t border-(--pd-statusbar-area-border) px-3 py-1.5 flex justify-center">
            <button
              class="flex items-center gap-2 text-(--pd-link) hover:underline cursor-pointer"
              onclick={openDashboard}>
              <DashboardIcon size="16" />
              See all details in Dashboard
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>
  <div class="absolute top-full -mt-0.5 -ml-3 left-(--arrow-left)">
    <PopoverArrow />
  </div>
</div>
