<script lang="ts">
import { ListOrganizer, type ListOrganizerItem, NavPage, tablePersistence } from '@podman-desktop/ui-svelte';
import { onMount } from 'svelte';
import { SvelteMap, SvelteSet } from 'svelte/reactivity';

import {
  convertFromListOrganizerItems,
  dashboardPageRegistry,
  type DashboardPageRegistryEntry,
  defaultSection,
  isEnhancedDashboard,
  setupDashboardPageRegistry,
} from '/@/stores/dashboard/dashboard-page-registry.svelte';

import DashboardHeader from './DashboardHeader.svelte';
import NotificationsBox from './NotificationsBox.svelte';

// Dashboard section configuration managed by dashboard page registry
let dashboardSections = $state<ListOrganizerItem[]>([]);
let dashboardOrdering = new SvelteMap<string, number>();

// the page waits for the first settings read (not the saved layout), so the legacy layout is not shown first and then replaced
let initialized = $state(false);

let orderedSections = $derived(getOrderedDashboardSections());
let updatedEntries = $derived(convertFromListOrganizerItems(orderedSections, dashboardPageRegistry.entries));

// Filter and sort dashboard registry items based on LayoutEditor configuration
let sortedDashboardRegistry = $derived(
  orderedSections
    .filter(section => section.enabled)
    .map(section => dashboardPageRegistry.entries.find(item => item.id === section.id))
    .filter((item): item is DashboardPageRegistryEntry => item?.component !== undefined),
);

// Initialize default dashboard configuration
function getDefaultDashboardItems(): ListOrganizerItem[] {
  return dashboardPageRegistry.entries.map(entry => ({
    id: entry.id,
    label: entry.id,
    enabled: true,
    originalOrder: entry.originalOrder,
  }));
}

// Initialize dashboard configuration
async function initializeDashboard(): Promise<void> {
  try {
    await setupDashboardPageRegistry();
    // render as soon as the setting is known; the saved layout fills in when it arrives
    initialized = true;
    if (dashboardPageRegistry.entries.length > 0) {
      dashboardSections = await loadDashboardConfiguration();
    }
  } catch (error: unknown) {
    console.error(`Failed to load dashboard configuration: ${error}`);
    // Fallback to default configuration
    dashboardSections = getDefaultDashboardItems();
    initialized = true;
  }
}

function filterListOrganizerItems(items: ListOrganizerItem[]): ListOrganizerItem[] {
  const registryIds = new SvelteSet(dashboardPageRegistry.entries.map(entry => entry.id));
  return items.filter((item: ListOrganizerItem) => registryIds.has(item.id));
}

// Load configuration from settings
async function loadDashboardConfiguration(): Promise<ListOrganizerItem[]> {
  if (!tablePersistence.storage) return getDefaultDashboardItems();
  const loadedItems = filterListOrganizerItems(
    await tablePersistence.storage.load('dashboard', $state.snapshot(defaultSection.names)),
  );

  if (loadedItems.length > 0) {
    // Ensure loaded items have proper originalOrder from defaults if missing
    const defaultItems = getDefaultDashboardItems();
    const items = loadedItems.map((item: ListOrganizerItem) => ({
      ...item,
      originalOrder: item.originalOrder ?? defaultItems.find(d => d.id === item.id)?.originalOrder ?? 0,
    }));
    // Build ordering map from loaded items
    // Check if items are in a different order than their original order
    const isReordered = items.some((item: ListOrganizerItem, index: number) => item.originalOrder !== index);
    dashboardOrdering.clear();
    if (isReordered) {
      items.forEach((item, index) => {
        dashboardOrdering.set(item.id, index);
      });
    }
    return items;
  }
  return getDefaultDashboardItems();
}

// Get ordered dashboard sections based on current ordering
function getOrderedDashboardSections(): ListOrganizerItem[] {
  if (dashboardOrdering.size === 0) {
    return dashboardSections;
  }
  return dashboardSections.toSorted((a, b) => {
    const aOrder = dashboardOrdering.get(a.id) ?? a.originalOrder;
    const bOrder = dashboardOrdering.get(b.id) ?? b.originalOrder;
    return aOrder - bOrder;
  });
}

// Save configuration
async function saveDashboardConfiguration(): Promise<void> {
  if (!tablePersistence.storage) return;

  const orderedItems = getOrderedDashboardSections();
  const serializableItems = orderedItems.map(item => ({
    id: item.id,
    label: item.label,
    enabled: item.enabled,
    originalOrder: item.originalOrder,
  }));

  await tablePersistence.storage.save('dashboard', serializableItems);
  dashboardPageRegistry.entries = updatedEntries;
}

// Initialize dashboard on mount
onMount(async () => {
  await initializeDashboard();
});

// Reset function for dashboard layout
async function resetDashboardLayout(): Promise<void> {
  if (!tablePersistence.storage) return;
  try {
    // Reset using the persistence callbacks (clears saved config)
    dashboardSections = filterListOrganizerItems(
      await tablePersistence.storage.reset('dashboard', $state.snapshot(defaultSection.names)),
    );
    dashboardOrdering.clear();

    // Reset the registry to default state
    await setupDashboardPageRegistry();

    // Ensure the registry reflects the reset state
    if (dashboardPageRegistry.entries.length > 0) {
      dashboardPageRegistry.entries = convertFromListOrganizerItems(dashboardSections, dashboardPageRegistry.entries);
    }
  } catch (error: unknown) {
    console.error(`Failed to reset dashboard layout: ${error}`);
  }
}

// Handle dashboard order changes from ListOrganizer
function handleDashboardOrderChange(newOrdering: SvelteMap<string, number>): void {
  dashboardOrdering.clear();
  newOrdering.entries().forEach(([id, order]) => {
    dashboardOrdering.set(id, order);
  });

  // Save configuration immediately when order changes
  saveDashboardConfiguration().catch((error: unknown) => {
    console.error(`Failed to save dashboard configuration after order change: ${error}`);
  });
}

let column = $state<HTMLDivElement>();

// hiding a section removes its focused hide button: move focus to the next section title, else the previous one,
// else the layout menu, so keyboard users stay on the dashboard
function hideSection(itemId: string): void {
  const section = document.activeElement?.closest('[data-dashboard-section]');
  if (section && column?.contains(section)) {
    const titles = [...column.querySelectorAll<HTMLElement>('[data-section-title]')].filter(t => !section.contains(t));
    const next = titles.find(t => section.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING);
    (next ?? titles.at(-1) ?? column.querySelector<HTMLElement>('[aria-label="additionalActions"] button'))?.focus();
  }
  handleDashboardToggle(itemId, false);
}

// Handle dashboard section toggle changes from LayoutEditor
function handleDashboardToggle(itemId: string, enabled: boolean): void {
  dashboardSections = dashboardSections.map(item => (item.id === itemId ? { ...item, enabled } : item));

  // Save configuration immediately when toggle changes
  saveDashboardConfiguration().catch((error: unknown) => {
    console.error(`Failed to save dashboard configuration after toggle change: ${error}`);
  });
}
</script>

{#snippet layoutMenu()}
  <ListOrganizer
    items={dashboardSections}
    ordering={dashboardOrdering}
    title="Configure Dashboard Sections"
    enableReorder={true}
    enableToggle={true}
    onOrderChange={handleDashboardOrderChange}
    onToggle={handleDashboardToggle}
    onReset={resetDashboardLayout}
    resetButtonLabel="Reset Layout"
  />
{/snippet}

{#if initialized}
  {#if isEnhancedDashboard()}
    <div class="flex flex-col w-full h-full" role="region" aria-label="Dashboard">
      <div
        class="flex flex-col w-full h-full overflow-auto @container bg-(--pd-content-bg)"
        role="region"
        aria-label="content">
        <div
          bind:this={column}
          class="mx-auto flex flex-col pb-10 @max-[940px]:pb-5 [--dash-pad:2.5rem] @max-[940px]:[--dash-pad:1.25rem] w-[min(900px,100cqw-2*var(--dash-pad))] [--carousel-bleed:calc((100cqw-min(900px,100cqw-2*var(--dash-pad)))/2)]">
          <DashboardHeader title="Dashboard" actions={layoutMenu} />
          <NotificationsBox />
          <div class="flex flex-col gap-10 @max-[940px]:gap-5">
            {#each sortedDashboardRegistry as dashboardRegistryItem (dashboardRegistryItem.id)}
              {@const Component = dashboardRegistryItem.component}
              <Component enhanced onHide={(): void => hideSection(dashboardRegistryItem.id)} />
            {/each}
          </div>
        </div>
      </div>
    </div>
  {:else}
    <NavPage searchEnabled={false} title="Dashboard" additionalActions={layoutMenu}>
      {#snippet content()}
      <div class="flex flex-col min-w-full grow bg-[var(--pd-content-bg)] py-5">
        <div class="min-w-full flex-1">
          <NotificationsBox />
          <div class="px-5 space-y-5 h-full">
            {#each sortedDashboardRegistry as dashboardRegistryItem (dashboardRegistryItem.id)}
              {@const Component = dashboardRegistryItem.component}
              <Component />
            {/each}
          </div>
        </div>
      </div>
      {/snippet}
    </NavPage>
  {/if}
{/if}
