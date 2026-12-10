<script lang="ts">
import type { ProviderInfo } from '@desktop-framework/api';
import type { ProviderStatus } from '@desktop-framework/extension-api';
import { onDestroy, onMount } from 'svelte';
import type { Unsubscriber } from 'svelte/store';
import { router } from 'tinro';

import NewContentBadge from '/@/lib/ui/NewContentBadge.svelte';
import { isEnhancedDashboard } from '/@/stores/dashboard/dashboard-page-registry.svelte';
import { notificationQueue } from '/@/stores/notifications';
import { providerInfos } from '/@/stores/providers';

// statuses for which the dashboard displays a provider card (see ProvidersSection)
const CARD_STATUSES: ProviderStatus[] = [
  'not-installed',
  'installed',
  'configuring',
  'configured',
  'ready',
  'started',
  'starting',
  'stopped',
];
// statuses for which the enhanced dashboard asks to set up a container provider (see SystemOverviewContent)
const SETUP_STATUSES: ProviderStatus[] = ['not-installed', 'installed', 'configured'];

// providers are identified by extension and id, and notifications by extension and title, as ids change
// each time a provider registers (ProviderRegistry.createProvider) or a notification is posted again
// (NotificationRegistry.addNotification, which also keeps a single notification per extension and title)
let providers: ProviderInfo[] = $state.raw([]);
let notificationsId: string[] = $state([]);
// content as it was the last time the user visited the dashboard
let seenProviders: ProviderInfo[] = $state.raw([]);
let seenNotificationsId: string[] = $state([]);
// computed against the content seen, so the dot disappears if the new content is removed
let hasNewProviders = $derived(hasNewId(getDisplayedProvidersId(seenProviders), getDisplayedProvidersId(providers)));
let hasNewNotifications = $derived(hasNewId(seenNotificationsId, notificationsId));
let hasNew = $derived(hasNewProviders || hasNewNotifications);

let providersUnsubscribe: Unsubscriber;
let notificationsUnsubscribe: Unsubscriber;

onMount(() => {
  providersUnsubscribe = providerInfos.subscribe(updatedProviders => {
    providers = updatedProviders;
    // content arriving while the user is on the dashboard is already seen
    if (isOnDashboard()) {
      seenProviders = providers;
    }
  });

  notificationsUnsubscribe = notificationQueue.subscribe(notifications => {
    notificationsId = notifications.map(notification => `${notification.extensionId}:${notification.title}`);
    // content arriving while the user is on the dashboard is already seen
    if (isOnDashboard()) {
      seenNotificationsId = notificationsId;
    }
  });
});

onDestroy(() => {
  providersUnsubscribe?.();
  notificationsUnsubscribe?.();
});

// true when the dashboard page is displayed
function isOnDashboard(): boolean {
  return $router.path === '/';
}

// providers without any content on the dashboard (CLI tools for example) must not trigger the dot
function isDisplayedOnDashboard(provider: ProviderInfo): boolean {
  if (!isEnhancedDashboard()) {
    return CARD_STATUSES.includes(provider.status);
  }

  const hasConnections =
    provider.containerConnections.length > 0 ||
    provider.kubernetesConnections.length > 0 ||
    provider.vmConnections.length > 0;
  const isContainerProvider =
    provider.containerProviderConnectionCreation || provider.containerProviderConnectionInitialization;
  return hasConnections || (isContainerProvider && SETUP_STATUSES.includes(provider.status));
}

function getDisplayedProvidersId(allProviders: ProviderInfo[]): string[] {
  return allProviders.filter(isDisplayedOnDashboard).map(prov => `${prov.extensionId}:${prov.id}`);
}

function hasNewId(oldIds: string[], newIds: string[]): boolean {
  const seenIds = new Set(oldIds);
  return newIds.some(id => !seenIds.has(id));
}

function onHide(): void {
  seenProviders = providers;
  seenNotificationsId = notificationsId;
}
</script>

<div class="absolute top-0 right-[-9px]">
  <NewContentBadge pagePath="/" show={hasNew} onHide={onHide} />
</div>
