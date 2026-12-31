<script lang="ts">
import { ExtensionLoaderSettings } from '@desktop-framework/api';
import { faCloudDownload } from '@fortawesome/free-solid-svg-icons';
import { Button, Dropdown, FilteredEmptyScreen, NavPage, SearchInput } from '@podman-desktop/ui-svelte';

import type { ExtensionListScreen } from '/@/lib/extensions/extension-list';
import InstalledExtensionList from '/@/lib/extensions/InstalledExtensionList.svelte';
import ExtensionIcon from '/@/lib/images/ExtensionIcon.svelte';
import { SearchTermParser } from '/@/lib/search/search-term-parser';
import { type CombinedExtensionInfoUI, combinedInstalledExtensions } from '/@/stores/all-installed-extensions';
import { catalogExtensionInfos } from '/@/stores/catalog-extensions';
import { extensionDevelopmentFolders } from '/@/stores/extensionDevelopmentFolders';
import { extensionInfos } from '/@/stores/extensions';
import { featuredExtensionInfos } from '/@/stores/featuredExtensions';

import { CatalogCategoryFilter } from './catalog-category-filter';
import type { CatalogExtensionInfoUI } from './catalog-extension-info-ui';
import { CatalogInstallStatusFilter } from './catalog-install-status-filter';
import CatalogExtensionList from './CatalogExtensionList.svelte';
import type { SelectableExtensionDevelopmentFolderInfoUI } from './dev-mode/development-folder-info-ui';
import DevelopmentExtensionList from './dev-mode/DevelopmentExtensionList.svelte';
import { ExtensionsUtils } from './extensions-utils';
import InstallManuallyExtensionModal from './InstallManuallyExtensionModal.svelte';

interface Props {
  searchTerm?: string;
  screen?: ExtensionListScreen;
}

let { searchTerm = '', screen = 'installed' }: Props = $props();

const extensionsUtils = new ExtensionsUtils();

let enableCustomExtensions = $derived(
  (await window.getConfigurationValue('extensions.customExtensions.enabled')) ?? true,
);

const localExtensionConfiguration = $derived(
  await Promise.all([
    window.getConfigurationValue<boolean>('extensions.localExtensions.enabled'),
    window.getConfigurationValue<boolean>(
      `${ExtensionLoaderSettings.SectionName}.${ExtensionLoaderSettings.DevelopmentMode}`,
    ),
  ]),
);

let enableLocalExtensions: boolean = $derived(localExtensionConfiguration[0] ?? true);
const isDevelopmentModeEnabled: boolean = $derived(localExtensionConfiguration[1] ?? false);

let enableCatalog: boolean = $derived((await window.getConfigurationValue('extensions.catalog.enabled')) ?? true);

let searchContainer = $state<HTMLDivElement>();

const filteredInstalledExtensions: CombinedExtensionInfoUI[] = $derived(
  extensionsUtils.filterInstalledExtensions($combinedInstalledExtensions, searchTerm),
);

let filteredInstalledItems: number = $derived($combinedInstalledExtensions.length - filteredInstalledExtensions.length);
// combine data from featured extensions and catalog extension
// need to add in the catalog extension a flag to know if extension is featured or not
// and featured extensions need to be displayed first
const enhancedCatalogExtensions: CatalogExtensionInfoUI[] = $derived(
  extensionsUtils.extractCatalogExtensions(
    $catalogExtensionInfos,
    $featuredExtensionInfos,
    $combinedInstalledExtensions,
  ),
);

const filteredCatalogExtensions: CatalogExtensionInfoUI[] = $derived(
  extensionsUtils.filterCatalogExtensions(enhancedCatalogExtensions, searchTerm),
);

let filteredCatalogItems: number = $derived(enhancedCatalogExtensions.length - filteredCatalogExtensions.length);

const developmentFolders: SelectableExtensionDevelopmentFolderInfoUI[] = $derived(
  screen === 'development'
    ? extensionsUtils.extractDevelopmentFolders($extensionDevelopmentFolders, $extensionInfos)
    : [],
);

const filteredDevelopmentFolders: SelectableExtensionDevelopmentFolderInfoUI[] = $derived(
  extensionsUtils.filterDevelopmentFolders(developmentFolders, searchTerm),
);

const filterSummary = $derived.by(() => {
  switch (screen) {
    case 'installed':
      return { filtered: filteredInstalledItems, total: $combinedInstalledExtensions.length };
    case 'catalog':
      return { filtered: filteredCatalogItems, total: enhancedCatalogExtensions.length };
    case 'development':
      if (!isDevelopmentModeEnabled) {
        return { filtered: 0, total: 0 };
      }
      return {
        filtered: developmentFolders.length - filteredDevelopmentFolders.length,
        total: developmentFolders.length,
      };
  }
});

const installStatusFilter = $derived(new CatalogInstallStatusFilter(searchTerm));

function getInstallStatus(): string {
  return installStatusFilter.value;
}

function changeInstallStatus(status: string): void {
  searchTerm = installStatusFilter.withStatus(status);
}

function focusLocalSearch(): void {
  searchContainer?.querySelector('input')?.focus();
}

const categoryFilter = $derived(new CatalogCategoryFilter(searchTerm, enhancedCatalogExtensions));

function getCategory(): string {
  return categoryFilter.value;
}

function changeCategory(category: string): void {
  searchTerm = categoryFilter.withCategory(category);
}

function closeModal(): void {
  installManualImageModal = false;
}

let installManualImageModal: boolean = $state(false);

function changeScreen(newScreen: 'installed' | 'catalog' | 'development'): void {
  if (screen === newScreen) {
    return;
  }
  if (screen === 'catalog' || newScreen === 'catalog') {
    searchTerm = new SearchTermParser(searchTerm, ExtensionsUtils.CATALOG_FILTERS).terms.join(' ');
  }
  screen = newScreen;
}
</script>

<NavPage searchEnabled={false} title="extensions">
  {#snippet additionalActions()}
    {#if enableCustomExtensions}
      <Button
        on:click={(): void => {
          installManualImageModal = true;
        }}
        icon={faCloudDownload}
        title="Install manually an extension"
        aria-label="Install custom">Install custom...</Button>
    {/if}
  {/snippet}

  {#snippet tabs()}
    <Button
      type="tab"
      on:click={(): void => {
        changeScreen('installed');
      }}
      selected={screen === 'installed'}>Installed</Button>
    {#if enableCatalog}
      <Button
        type="tab"
        on:click={(): void => {
          changeScreen('catalog');
        }}
        selected={screen === 'catalog'}>Catalog</Button>
    {/if}
    {#if enableLocalExtensions}
      <Button
        type="tab"
        on:click={(): void => {
          changeScreen('development');
        }}
        selected={screen === 'development'}>Local extensions</Button>
    {/if}
 {/snippet}

  {#snippet content()}
  {#if screen === 'installed' || (screen === 'catalog' && enableCatalog) || (screen === 'development' && enableLocalExtensions)}
    <div
      class="sticky top-0 z-10 flex shrink-0 flex-row bg-(--pd-content-bg) pb-4"
      class:flex-wrap={screen === 'catalog'}
      class:items-center={screen === 'catalog'}
      class:gap-y-2={screen === 'catalog'}
      role="region"
      aria-label="search">
      <div
        class="pl-7 w-72"
        class:grow={screen === 'catalog'}
        class:basis-40={screen === 'catalog'}
        class:min-w-40={screen === 'catalog'}
        class:max-w-72={screen === 'catalog'}
        bind:this={searchContainer}>
        <SearchInput bind:searchTerm={searchTerm} title="extensions" />
      </div>
      {#if screen === 'catalog'}
        <div
          class="flex min-w-0 max-w-full items-center gap-2 px-5"
          role="group"
          aria-label="Catalog filters">
          <Dropdown
            class="w-40 grow-0"
            bind:value={getInstallStatus, changeInstallStatus}
            options={CatalogInstallStatusFilter.OPTIONS}>
            {#snippet left()}
              <span class="sr-only">Install status </span>
            {/snippet}
          </Dropdown>
          <Dropdown
            truncate
            class="w-48 grow-0"
            bind:value={getCategory, changeCategory}
            options={categoryFilter.options}>
            {#snippet left()}
              <span class="sr-only">Category </span>
            {/snippet}
          </Dropdown>
        </div>
      {/if}
      <div
        class="flex items-center text-sm text-(--pd-content-text)"
        class:px-5={screen !== 'catalog' || filteredCatalogItems > 0}
        class:flex-1={screen !== 'catalog'}
        class:whitespace-nowrap={screen === 'catalog'}
        role="status">
        {#if filterSummary.filtered > 0}
          Filtered out {filterSummary.filtered} items of {filterSummary.total}
        {/if}
      </div>
    </div>
  {/if}
  <div class="flex min-w-full grow">
    {#if screen === 'installed'}
      {#if searchTerm && filteredInstalledExtensions.length === 0}
        <FilteredEmptyScreen
          icon={ExtensionIcon}
          kind="extensions"
          searchTerm={searchTerm}
          on:resetFilter={(): string => (searchTerm = '')} />
      {/if}
      <InstalledExtensionList extensionInfos={filteredInstalledExtensions} />
    {:else if screen === 'catalog' && enableCatalog}
      {#if searchTerm && filteredCatalogExtensions.length === 0}
        <FilteredEmptyScreen
          icon={ExtensionIcon}
          kind="extensions"
          searchTerm={searchTerm}
          on:resetFilter={(): string => (searchTerm = '')} />
      {/if}
      <CatalogExtensionList showEmptyScreen={!searchTerm} catalogExtensions={filteredCatalogExtensions} />
    {:else if screen === 'development' && enableLocalExtensions}
      <DevelopmentExtensionList
        {isDevelopmentModeEnabled}
        extensionFolders={filteredDevelopmentFolders}
        bind:searchTerm={searchTerm}
        onResetFilter={focusLocalSearch} />
    {/if}
  </div>
  {/snippet}
</NavPage>

{#if installManualImageModal}
  <InstallManuallyExtensionModal
    closeCallback={closeModal} />
{/if}
