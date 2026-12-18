<script lang="ts">
import { faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import { Tooltip } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';

import type { CombinedExtensionInfoUI } from '/@/stores/all-installed-extensions';

interface Props {
  extension: Pick<CombinedExtensionInfoUI, 'type' | 'devMode' | 'bundled'>;
}

let { extension }: Props = $props();
</script>

{#if extension.type === 'pd' && !extension.devMode && extension.bundled}
  <Tooltip top tip="Bundled with the application" containerClass="relative inline-flex shrink-0">
    <span
      role="img"
      aria-label="Built-in extension"
      class="inline-flex items-center text-sm text-(--pd-badge-sky)">
      <span aria-hidden="true" class="inline-flex">
        <Icon icon={faShieldHalved} ariaHidden />
      </span>
    </span>
  </Tooltip>
{/if}
