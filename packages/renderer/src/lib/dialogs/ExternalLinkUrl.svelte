<script lang="ts">
import type { ExternalLink } from './external-link';

interface Props {
  link: ExternalLink;
}

let { link }: Props = $props();
</script>

<div class="mt-4 p-2 rounded-md border border-[var(--pd-modal-border)]">
  <!-- focusable so that keyboard users can scroll a long URL -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <section class="max-h-20 overflow-y-auto font-mono text-sm leading-5 wrap-anywhere select-text" aria-label="Full link" tabindex="0">
    {#if link.hostname}
      <span class="opacity-80">{link.beforeHost}</span><span class="font-bold text-[var(--pd-modal-header-text)]">{link.hostname}</span><span class="opacity-80">{link.afterHost}</span>
    {:else}
      {link.beforeHost}
    {/if}
  </section>
</div>
