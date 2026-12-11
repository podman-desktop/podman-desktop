<script lang="ts">
import { Spinner } from '@podman-desktop/ui-svelte';

interface Props {
  status?: string;
  class?: string;
}

let { status, class: className = '' }: Props = $props();

const faRegularIconStatus: string[] = ['ready', 'started', 'stopped', 'error', 'unknown', 'Update available'];

let statusName = $derived.by((): string => {
  switch (status) {
    case 'ready':
    case 'started':
      return 'Running';
    case 'stopped':
    case 'configured':
      return 'Off';
    case 'error':
      return 'Error';
    case 'starting':
      return 'Starting';
    case 'stopping':
      return 'Stopping';
    case 'not-installed':
      return 'Not installed';
    case 'installed':
      return 'Installed but not ready';
    case 'configuring':
      return 'Configuring';
    default:
      return 'Unknown';
  }
});
</script>

{#if status}
  {#if status === 'starting' || status === 'stopping'}
    <Spinner size="12px" label="Connection Status Icon" class={className} />
  {:else}
    <div aria-label="Connection Status Icon" class="fa-w-[12px] {className}"
      class:fa-regular={faRegularIconStatus.includes(status)}
      class:fa={status === 'not-installed'}
      class:fa-circle-check={status === 'ready' || status === 'started'}
      class:fa-circle-dot={status === 'stopped'}
      class:fa-circle-xmark={status === 'error'}
      class:fa-exclamation-triangle={status === 'not-installed'}
      class:fa-circle-question={status === 'unknown'}
      class:fa-circle-up={status === 'Update available'}
      >
    </div>
  {/if}
  <span
    aria-label="Connection Status Name"
    class:text-(--pd-status-running)={statusName === 'Running'}
    class:text-(--pd-status-stopped)={statusName === 'Off'}
    class:text-(--pd-status-terminated)={statusName === 'Error' || statusName === 'Stopping'}
    class:text-(--pd-status-starting)={statusName === 'Starting'}
    class:text-(--pd-status-not-running)={statusName === 'Not installed' || statusName === 'Installed but not ready' || statusName === 'Configuring'}
    class:text-(--pd-status-unknown)={statusName === 'Unknown'}>
    {statusName}
  </span>
{/if}
