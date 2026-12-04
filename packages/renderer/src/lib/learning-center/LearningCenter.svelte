<script lang="ts">
import type { Guide } from '@desktop-framework/api/learning-center';
import { Carousel } from '@podman-desktop/ui-svelte';
import { onMount } from 'svelte';

import DashboardSection from '/@/lib/dashboard/DashboardSection.svelte';

import GuideCard from './GuideCard.svelte';

interface Props {
  enhanced?: boolean;
  onHide?: () => void;
}

let { enhanced = false, onHide }: Props = $props();

let guides: Guide[] = $state([]);

onMount(async () => {
  guides = await window.listGuides();
});
</script>

{#snippet card(guide: Guide)}
  <GuideCard guide={guide} {enhanced} />
{/snippet}

<DashboardSection title="Learning Center" {enhanced} {onHide} expandedKey="learningCenter.expanded">
  <Carousel cards={guides} {card} bleed={enhanced} />
</DashboardSection>
