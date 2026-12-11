<script lang="ts">
import { faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { Icon } from '@podman-desktop/ui-svelte/icons';

import type { ExternalLink } from './external-link';

interface Props {
  link: ExternalLink;
}

let { link }: Props = $props();
</script>

{#if link.hostname}
  <p class="pb-2 text-base font-bold wrap-anywhere text-[var(--pd-modal-header-text)]">
    This link goes to {link.hostname}
  </p>
{/if}
{#if link.hasUserInfo}
  <div class="flex items-start gap-2 pb-2">
    <Icon class="h-4 w-4 mt-0.5 shrink-0 text-[var(--pd-state-warning)]" icon={faTriangleExclamation} />
    <p>Warning: this link contains sign-in information before the host name, a common phishing trick.</p>
  </div>
{/if}
