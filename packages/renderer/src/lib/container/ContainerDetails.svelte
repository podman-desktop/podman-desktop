<script lang="ts">
import '@xterm/xterm/css/xterm.css';

import { EmptyScreen, ErrorMessage, Link, Spinner, StatusIcon, Tab } from '@podman-desktop/ui-svelte';
import { ContainerIcon } from '@podman-desktop/ui-svelte/icons';
import { router } from 'tinro';

import DetailsPage from '/@/lib/ui/DetailsPage.svelte';
import StateChange from '/@/lib/ui/StateChange.svelte';
import { getTabUrl, isTabSelected } from '/@/lib/ui/Util';
import Route from '/@/Route.svelte';
import { lastPage } from '/@/stores/breadcrumb';
import { containersInfos } from '/@/stores/containers';
import { replaceCurrentUrl } from '/@/stores/navigation-history.svelte';

import ContainerActions from './ContainerActions.svelte';
import ContainerDetailsInspect from './ContainerDetailsInspect.svelte';
import ContainerDetailsKube from './ContainerDetailsKube.svelte';
import ContainerDetailsLogs from './ContainerDetailsLogs.svelte';
import ContainerDetailsSummary from './ContainerDetailsSummary.svelte';
import ContainerDetailsTerminal from './ContainerDetailsTerminal.svelte';
import ContainerDetailsTtyTerminal from './ContainerDetailsTtyTerminal.svelte';
import { ContainerGroupInfoTypeUI, type ContainerInfoUI } from './ContainerInfoUI';
import ContainerStatistics from './ContainerStatistics.svelte';

interface Props {
  containerID: string;
}

let { containerID }: Props = $props();

// delay before giving up waiting for a container that is not in the store
const CONTAINER_NOT_FOUND_TIMEOUT_MS = 5_000;

let displayTty: boolean = $state(false);
let hadContainer = false;
let notFound = $state(false);

let container: ContainerInfoUI | undefined = $derived($containersInfos.find(c => c.id === containerID));

$effect(() => {
  if (container) {
    hadContainer = true;
    window
      .getContainerInspect(container.engineId, container.id)
      .then(inspect => {
        displayTty = (inspect.Config.Tty ?? false) && (inspect.Config.OpenStdin ?? false);
        // Redirect to appropriate tab if we're at the root path
        const currentRouterPath = $router.path;
        if (currentRouterPath.endsWith('/')) {
          if (displayTty) {
            replaceCurrentUrl(`${currentRouterPath}tty`);
          } else {
            replaceCurrentUrl(`${currentRouterPath}logs`);
          }
        }
      })
      .catch((err: unknown) => console.error(`Error getting container inspect ${container?.id}: ${err}`));
  } else if (hadContainer) {
    router.goto($lastPage.path);
  }
});

// the container may not be in the store yet (e.g. just created), stop waiting after a while
$effect(() => {
  // reading containerID gives each container its own wait when the page is reused
  const id = containerID;
  notFound = false;
  if (!id || container) return;
  const timeout = setTimeout(() => {
    notFound = true;
  }, CONTAINER_NOT_FOUND_TIMEOUT_MS);
  return (): void => clearTimeout(timeout);
});

function goToContainers(): void {
  router.goto('/containers');
}
</script>

{#if container}
  <DetailsPage title={container.name}>
    {#snippet iconSnippet()}
      <StatusIcon icon={ContainerIcon} size={24} status={container.state} />
    {/snippet}
    {#snippet subtitleSnippet()}
      <Link
        aria-label="Image Details"
        on:click={(): void => {
          if (container.imageHref) {
            router.goto(container.imageHref);
          }
        }}>{container.shortImage}</Link>
    {/snippet}
    {#snippet actionsSnippet()}
      <div class="flex items-center w-5">
        {#if container.actionError}
          <ErrorMessage error={container.actionError} icon wrapMessage />
        {:else}
          <div>&nbsp;</div>
        {/if}
      </div>
      <ContainerActions container={container} detailed={true} />
    {/snippet}
    {#snippet detailSnippet()}
      <div class="flex py-2 w-full justify-end text-sm text-[var(--pd-content-text)]">
        <StateChange state={container.state} />
        <ContainerStatistics container={container} />
      </div>
    {/snippet}
    {#snippet tabsSnippet()}
      <Tab title="Summary" selected={isTabSelected($router.path, 'summary')} url={getTabUrl($router.path, 'summary')} />
      <Tab title="Logs" selected={isTabSelected($router.path, 'logs')} url={getTabUrl($router.path, 'logs')} />
      <Tab title="Inspect" selected={isTabSelected($router.path, 'inspect')} url={getTabUrl($router.path, 'inspect')} />

      {#if container.engineType === 'podman' && container.groupInfo.type === ContainerGroupInfoTypeUI.STANDALONE}
        <Tab title="Kube" selected={isTabSelected($router.path, 'kube')} url={getTabUrl($router.path, 'kube')} />
      {/if}
      {#if !container.isInfra}
        <Tab
          title="Terminal"
          selected={isTabSelected($router.path, 'terminal')}
          url={getTabUrl($router.path, 'terminal')} />
        {#if displayTty}
          <Tab title="TTY" selected={isTabSelected($router.path, 'tty')} url={getTabUrl($router.path, 'tty')} />
        {/if}
      {/if}
    {/snippet}
    {#snippet contentSnippet()}
      <Route path="/summary" breadcrumb="Summary" navigationHint="tab">
        <ContainerDetailsSummary container={container} />
      </Route>
      <Route path="/logs" breadcrumb="Logs" navigationHint="tab">
        <ContainerDetailsLogs container={container} />
      </Route>
      <Route path="/inspect" breadcrumb="Inspect" navigationHint="tab">
        <ContainerDetailsInspect container={container} />
      </Route>
      <Route path="/kube" breadcrumb="Kube" navigationHint="tab">
        <ContainerDetailsKube container={container} />
      </Route>
      {#if !container.isInfra}
        <Route path="/terminal" breadcrumb="Terminal" navigationHint="tab">
          <ContainerDetailsTerminal container={container} />
        </Route>
        <Route path="/tty" breadcrumb="TTY" navigationHint="tab">
          <ContainerDetailsTtyTerminal container={container} />
        </Route>
      {/if}
    {/snippet}
  </DetailsPage>
{:else if notFound}
  <DetailsPage title="Container">
    {#snippet contentSnippet()}
      <EmptyScreen
        icon={ContainerIcon}
        title="Container not found"
        message="Container with id '{containerID}' is not available">
        <Link on:click={goToContainers}>Go back to containers</Link>
      </EmptyScreen>
    {/snippet}
  </DetailsPage>
{:else}
  <div class="flex flex-col h-full w-full justify-center items-center gap-2 text-(--pd-content-text)">
    <Spinner label="Loading container" />
    <span aria-hidden="true">Loading container...</span>
  </div>
{/if}
