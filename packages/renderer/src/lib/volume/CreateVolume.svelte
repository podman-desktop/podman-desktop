<script lang="ts">
/* eslint-disable import/no-duplicates */
// https://github.com/import-js/eslint-plugin-import/issues/1479
/* eslint-enable import/no-duplicates */
import type { ProviderContainerConnectionInfo } from '@desktop-framework/api';
import { faPlusCircle } from '@fortawesome/free-solid-svg-icons';
import { Button, Input } from '@podman-desktop/ui-svelte';
import { onMount } from 'svelte';

import Dialog from '/@/lib/dialogs/Dialog.svelte';
import { providerInfos } from '/@/stores/providers';
import { volumeListInfos } from '/@/stores/volumes';

interface Props {
  closeCallback: () => void;
  volumeName?: string;
}
const { closeCallback, volumeName: initialVolumeName = '' }: Props = $props();

interface ConnectionWithEngine {
  connection: ProviderContainerConnectionInfo;
  engineId: string;
}

let volumeName = $state(initialVolumeName);
let selectedIndex = $state(-1);
let createVolumeInProgress = $state(false);
let createError: string | undefined = $state(undefined);
let volumeNameInput: HTMLInputElement | undefined = $state(undefined);

let connectionsWithEngine: ConnectionWithEngine[] = $derived(
  $providerInfos.flatMap(provider =>
    provider.containerConnections
      .filter(c => c.status === 'started')
      .map(c => ({ connection: c, engineId: `${provider.id}.${c.name}` })),
  ),
);

let providerConnections = $derived(connectionsWithEngine.map(x => x.connection));
let selectedProvider = $derived(providerConnections[selectedIndex]);
let selectedEngineId = $derived(connectionsWithEngine[selectedIndex]?.engineId);

$effect(() => {
  if (connectionsWithEngine.length === 0) {
    selectedIndex = -1;
  } else if (selectedIndex < 0 || selectedIndex >= connectionsWithEngine.length) {
    selectedIndex = 0;
  }
});

let invalidName = $derived.by(() => {
  if (!volumeName || !selectedEngineId) return false;
  return $volumeListInfos
    .filter(volume => volume.engineId === selectedEngineId)
    .some(volume => volume.name === volumeName);
});

// creation errors are shown next to the name field so the user can fix the name and retry
let volumeNameError: string | undefined = $derived(
  invalidName ? `The name "${volumeName}" already exists. Please choose a different name.` : createError,
);

onMount(() => {
  volumeNameInput?.focus();
});

async function createVolume(): Promise<void> {
  if (!selectedProvider) return;
  createError = undefined;
  createVolumeInProgress = true;
  try {
    await window.createVolume(selectedProvider, { Name: volumeName });
    closeCallback();
  } catch (error: unknown) {
    createError = error instanceof Error ? error.message : String(error);
  } finally {
    createVolumeInProgress = false;
  }
}
</script>

<Dialog
  title="Create volume"
  onclose={closeCallback}>
  {#snippet content()}
  <div class="flex flex-col space-y-5">
    <div>
      <label for="volumeName" class="block pb-2 text-[var(--pd-modal-text)]">Volume name:</label>
      <Input
        id="volumeName"
        clearable
        aria-label="Volume Name"
        bind:element={volumeNameInput}
        bind:value={volumeName}
        error={volumeNameError}
        required />
    </div>
    <div class:hidden={providerConnections.length < 2}>
      {#if providerConnections.length > 1}
        <label for="providerChoice" class="block pb-2 text-[var(--pd-modal-text)]"
          >Container Engine
          <select
            class="w-full p-2 outline-hidden bg-[var(--pd-select-bg)] rounded-xs text-[var(--pd-content-card-text)]"
            aria-label="Provider Choice"
            bind:value={selectedIndex}>
            {#each providerConnections as providerConnection, index (index)}
              <option value={index}>{providerConnection.name}</option>
            {/each}
          </select>
        </label>
      {/if}
    </div>
    {#if providerConnections.length === 1 && providerConnections[0]}
      <input type="hidden" aria-label="Provider Choice" readonly value={selectedIndex} />
    {/if}
  </div>
  {/snippet}
  {#snippet buttons()}
    <Button type="link" onclick={closeCallback}>Cancel</Button>
    <Button
      type="primary"
      data-default
      onclick={createVolume}
      disabled={!selectedProvider || invalidName}
      inProgress={createVolumeInProgress}
      icon={faPlusCircle}>
      Create
    </Button>
  {/snippet}
</Dialog>
