<script lang="ts">
import { type ReleaseNotes, ReleaseNotesBannerSettings } from '@desktop-framework/api';
import { onDestroy, onMount } from 'svelte';

import DashboardSection from '/@/lib/dashboard/DashboardSection.svelte';
import { onDidChangeConfiguration } from '/@/stores/configurationProperties';

import ReleaseNotesCard from './ReleaseNotesCard.svelte';

let showBanner = $state(false);
let notesAvailable = $state(false);
let notesURL: string | undefined = $state();
let currentVersion: string | undefined = $state();
let notesInfo: ReleaseNotes | undefined = $state();

interface Props {
  // set by DashboardPage on the enhanced dashboard
  enhanced?: boolean;
  onHide?: () => void;
}

let { enhanced = false, onHide }: Props = $props();

function onDidChangeConfigurationCallback(e: Event): void {
  if (!('detail' in e) || !e.detail || typeof e.detail !== 'object') {
    return;
  }
  if ('key' in e.detail && 'value' in e.detail) {
    const detail = e.detail as { key: string; value: string };
    if ('releaseNotesBanner.show' === detail.key) {
      showBanner = detail.value !== currentVersion ? true : false;
    }
  }
}

async function getInfoFromNotes(): Promise<void> {
  const releaseNotes = await window.podmanDesktopGetReleaseNotes();
  notesInfo = releaseNotes.notes;
  notesAvailable = notesInfo !== undefined;
  notesURL = releaseNotes.notesURL;
}

async function onClose(): Promise<void> {
  await window.updateConfigurationValue(`releaseNotesBanner.show`, currentVersion);
  showBanner = false;
}

onMount(async () => {
  onDidChangeConfiguration.addEventListener('releaseNotesBanner.show', onDidChangeConfigurationCallback);
  currentVersion = await window.getPodmanDesktopVersion();
  showBanner = (await window.getConfigurationValue(`releaseNotesBanner.show`)) !== currentVersion ? true : false;
  await getInfoFromNotes();
});

onDestroy(async () => {
  onDidChangeConfiguration.removeEventListener('releaseNotesBanner.show', onDidChangeConfigurationCallback);
});
</script>

{#if showBanner && (notesAvailable || notesURL)}
  {#if enhanced}
    <DashboardSection title="Release Notes" expandedKey="{ReleaseNotesBannerSettings.SectionName}.{ReleaseNotesBannerSettings.Expanded}" enhanced {onHide}>
      <ReleaseNotesCard {notesInfo} {notesURL} {currentVersion} {onClose} enhanced />
    </DashboardSection>
  {:else}
    <ReleaseNotesCard {notesInfo} {notesURL} {currentVersion} {onClose} />
  {/if}
{/if}
