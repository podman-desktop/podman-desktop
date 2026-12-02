<script lang="ts">
import { faExternalLinkSquareAlt } from '@fortawesome/free-solid-svg-icons';
import { DropdownMenu } from '@podman-desktop/ui-svelte';

import ListItemButtonIcon from '/@/lib/ui/ListItemButtonIcon.svelte';

import type { ContainerInfoUI } from './ContainerInfoUI';

interface Props {
  container: ContainerInfoUI;
  // true when rendered as items of the kebab menu of a containers list row
  dropdownMenu: boolean;
  // true when rendered as a button of the container details page header
  detailed: boolean;
}

let { container, dropdownMenu, detailed }: Props = $props();

let openingUrls = $derived(container.openingUrls ?? []);

function openUrl(url: string | undefined): void {
  if (!url) {
    return;
  }
  window.openExternal(url).catch((err: unknown) => console.error(`Error opening URL ${url}`, err));
}
</script>

{#if container.state === 'RUNNING' && openingUrls.length > 1}
  <!-- several published ports: let the user pick the one to open -->
  {#if dropdownMenu}
    <DropdownMenu.Separator />
    <DropdownMenu.Group label="Open Browser">
      {#each openingUrls as url (url)}
        <DropdownMenu.Item title={url} icon={faExternalLinkSquareAlt} onClick={(): void => openUrl(url)} />
      {/each}
    </DropdownMenu.Group>
    <DropdownMenu.Separator />
  {:else}
    <DropdownMenu title="Open Browser" icon={faExternalLinkSquareAlt} shownAsMenuActionItem={detailed}>
      <DropdownMenu.Group label="Open Browser">
        {#each openingUrls as url (url)}
          <DropdownMenu.Item title={url} icon={faExternalLinkSquareAlt} onClick={(): void => openUrl(url)} />
        {/each}
      </DropdownMenu.Group>
    </DropdownMenu>
  {/if}
{:else}
  <ListItemButtonIcon
    title="Open Browser"
    onClick={(): void => openUrl(openingUrls[0])}
    menu={dropdownMenu}
    enabled={container.state === 'RUNNING' && container.hasPublicPort}
    hidden={dropdownMenu && container.state !== 'RUNNING'}
    detailed={detailed}
    icon={faExternalLinkSquareAlt} />
{/if}
