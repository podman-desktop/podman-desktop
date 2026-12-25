<script lang="ts">
import type { ReleaseNotes } from '@desktop-framework/api';
import { faCircleArrowUp } from '@fortawesome/free-solid-svg-icons';
import { Button, ButtonRow, CloseButton, Link } from '@podman-desktop/ui-svelte';

import Markdown from '/@/lib/markdown/Markdown.svelte';
import { updateAvailable } from '/@/stores/update-store';

interface Props {
  notesInfo?: ReleaseNotes;
  notesURL?: string;
  currentVersion?: string;
  // set on the enhanced dashboard
  enhanced?: boolean;
  onClose: () => Promise<void>;
}

let { notesInfo, notesURL, currentVersion, enhanced = false, onClose }: Props = $props();

let imageError: boolean = $state(false);
// the enhanced dashboard uses larger corners; the legacy layout keeps rounded-md
const rounded = $derived(enhanced ? 'rounded-lg' : 'rounded-md');

async function openReleaseNotes(): Promise<void> {
  if (!notesURL) return;
  await window.openExternal(notesURL);
}

async function updatePodmanDesktop(): Promise<void> {
  await window.updatePodmanDesktop();
}

function onImageError(): void {
  imageError = true;
}
</script>

{#if notesInfo}
  <div class="flex bg-[var(--pd-content-card-bg)] {rounded} gap-3 flex-row flex-nowrap h-[200px] items-center overflow-hidden">
    {#if notesInfo?.image && !imageError}
      <img
        src={notesInfo.image}
        onerror={onImageError}
        class="h-full max-w-[20%] object-cover"
        alt={`Podman Desktop ${currentVersion} release image`} />
    {/if}
    <div class="flex flex-col flex-1 h-100% self-start p-5">
      <div class="flex flex-row items-center justify-between">
        <p class="text-[var(--pd-content-card-header-text)] font-bold text-xl ml-2">
          {notesInfo?.title ?? ''}
        </p>
        <CloseButton onclick={onClose} />
      </div>
      {#if notesInfo?.summary}
        <div
          class="text-[var(--pd-content-card-text)] truncate text-ellipsis overflow-hidden whitespace-pre-line line-clamp-6">
          <Markdown markdown={notesInfo?.summary}/>
        </div>
      {/if}
      <ButtonRow class="mt-2">
        <Button type="secondary" on:click={onClose}>Dismiss</Button>
        <Link on:click={openReleaseNotes}>Learn more</Link>
        <Button on:click={updatePodmanDesktop} hidden={!$updateAvailable} icon={faCircleArrowUp}>Update</Button>
      </ButtonRow>
    </div>
  </div>
{:else if notesURL}
  <div class="flex bg-[var(--pd-content-card-bg)] {rounded} p-5 flex-col flex-nowrap h-auto items-center">
    <div class="flex flex-row items-center justify-between w-full">
      <p class="text-[var(--pd-content-card-header-text)] font-bold text-lg w-full items-center">
        Release notes are currently unavailable, please check again later
        {#if notesURL}
          or try this <Link on:click={openReleaseNotes}>link</Link>
        {/if}
      </p>
      <CloseButton onclick={onClose} />
    </div>
  </div>
{/if}
