<script lang="ts">
import { faChevronDown, faTimes } from '@fortawesome/free-solid-svg-icons';
import { Expandable } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';
import type { Snippet } from 'svelte';
import { fade, slide } from 'svelte/transition';

import { ExpandableState } from '/@/lib/ui/expandable-state.svelte';

interface Props {
  title: string;
  // configuration key persisting the expanded state; read once on creation, so later changes are ignored
  expandedKey: string;
  // set by DashboardPage on the enhanced dashboard
  enhanced?: boolean;
  // hides the section (same as unchecking it in the dashboard layout menu); no hide button without it
  onHide?: () => void;
  // trailing header content, receives the expanded state
  status?: Snippet<[boolean]>;
  children: Snippet;
}

let { title: sectionTitle, expandedKey, enhanced = false, onHide, status, children }: Props = $props();

const expandableState = new ExpandableState(expandedKey);

function toggle(): void {
  expandableState.expanded = !expandableState.expanded;
  expandableState.toggle(expandableState.expanded).catch((error: unknown) => {
    console.error(`Failed to persist ${expandedKey}: ${error}`);
  });
}
</script>

{#if enhanced}
  <div class="group flex flex-col gap-1.5" data-dashboard-section>
    <div class="flex flex-row items-center gap-6">
      <!-- disabled until the saved state loads, so an early click is not overwritten by the read -->
      <button
        type="button"
        class="flex items-center gap-2 cursor-pointer"
        data-section-title
        aria-expanded={expandableState.expanded}
        disabled={!expandableState.initialized}
        onclick={toggle}>
        <span class="font-medium text-lg text-(--pd-content-header) select-none">{sectionTitle}</span>
        <Icon
          icon={faChevronDown}
          class="size-4! transition-transform duration-200 motion-reduce:transition-none {expandableState.expanded ? 'rotate-0' : '-rotate-90'}" />
      </button>
      {#if status}
        <div class="flex items-center self-stretch text-sm">
          {@render status(expandableState.expanded)}
        </div>
      {/if}
      {#if onHide}
        <button
          type="button"
          class="size-6 flex items-center justify-center ml-auto opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 motion-reduce:transition-none outline-transparent focus:outline-(--pd-button-focus-ring)"
          aria-label="Hide {sectionTitle}"
          title="Hide {sectionTitle}"
          onclick={onHide}>
          <Icon icon={faTimes} class="w-4 h-4" />
        </button>
      {/if}
    </div>
    {#if expandableState.initialized && expandableState.expanded}
      <div role="region" aria-label={sectionTitle} transition:slide={{ duration: 250 }}>
        <div transition:fade={{ duration: 250 }}>
          {@render children()}
        </div>
      </div>
    {/if}
  </div>
{:else}
  <div class="flex flex-1 flex-col bg-(--pd-content-card-bg) p-5 rounded-lg">
    <Expandable
      bind:initialized={expandableState.initialized}
      bind:expanded={expandableState.expanded}
      onclick={expandableState.toggle.bind(expandableState)}>
      {#snippet title()}
        <div class="flex items-center gap-2">
          <span class="text-lg font-semibold text-(--pd-content-card-header-text)">{sectionTitle}</span>
          {@render status?.(expandableState.expanded)}
        </div>
      {/snippet}
      <div class="pt-2">
        {@render children()}
      </div>
    </Expandable>
  </div>
{/if}
