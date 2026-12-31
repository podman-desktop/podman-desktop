<script lang="ts">
/**
 * Storybook stand-in for `LoadingIconButton` from `packages/renderer`.
 *
 * The real component derives `disabled` from a provider `ILoadingStatus` and shows a
 * `LoadingIcon`. This helper takes the resolved `disabled` value and renders the same
 * button markup with a plain `Icon`.
 *
 * Class strings are inlined (not imported from `packages/renderer`) so Tailwind scans
 * them: Storybook's content paths do not include the renderer package. Keep them in sync
 * with `packages/renderer/src/lib/ui/LoadingIconButton.svelte`.
 */
import type { IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { Tooltip } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';

interface Props {
  action: string;
  icon: IconDefinition;
  color?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}

let { action, icon, color = 'secondary', disabled = false }: Props = $props();

const label = $derived(action.charAt(0).toUpperCase() + action.slice(1));

const style = $derived(
  disabled
    ? 'text-[var(--pd-button-icon-disabled-text)] cursor-not-allowed'
    : color === 'secondary'
      ? 'text-[var(--pd-button-icon-text)] hover:text-[var(--pd-button-icon-hover-text)]'
      : color === 'danger'
        ? 'text-[var(--pd-button-icon-text)] hover:text-[var(--pd-button-icon-danger-text)] focus-visible:text-[var(--pd-button-icon-danger-text)]'
        : 'text-[var(--pd-button-icon-primary-text)] hover:text-[var(--pd-button-icon-primary-hover-text)]',
);
</script>

<Tooltip bottom tip={label}>
  <button aria-label={label} class="px-2.5 py-2 {style}" disabled={disabled}>
    <Icon icon={icon} />
  </button>
</Tooltip>
