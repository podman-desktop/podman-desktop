<script lang="ts">
/**
 * Storybook stand-in for `ListItemButtonIcon` from `packages/renderer`.
 *
 * The real component evaluates `disabledWhen` against the renderer context store and
 * shows a `LoadingIcon`. Storybook cannot load those, so this helper takes the resolved
 * `enabled` value and renders the same button markup with a plain `Icon`.
 *
 * Class strings are inlined (not imported from `packages/renderer`) so Tailwind scans
 * them: Storybook's content paths do not include the renderer package. Keep them in sync
 * with `packages/renderer/src/lib/ui/ListItemButtonIcon.svelte`.
 */
import type { IconDefinition } from '@fortawesome/fontawesome-common-types';
import { DropdownMenu, tooltip as tooltipAttachment } from '@podman-desktop/ui-svelte';
import { Icon } from '@podman-desktop/ui-svelte/icons';

interface Props {
  title: string;
  icon: IconDefinition;
  enabled?: boolean;
  menu?: boolean;
  detailed?: boolean;
  danger?: boolean;
}

let { title, icon, enabled = true, menu = false, detailed = false, danger = false }: Props = $props();

const buttonDetailedClass =
  'text-[var(--pd-action-button-details-text)] bg-[var(--pd-action-button-details-bg)] hover:text-[var(--pd-action-button-details-hover-text)] font-medium rounded-lg text-sm items-center px-3 py-2 text-center';
const buttonDetailedDangerClass =
  'text-[var(--pd-button-icon-danger-text)] bg-[var(--pd-action-button-details-bg)] font-medium rounded-lg text-sm items-center px-3 py-2 text-center';
const buttonDetailedDisabledClass =
  'text-[var(--pd-action-button-details-disabled-text)] bg-[var(--pd-action-button-details-disabled-bg)] font-medium rounded-lg text-sm  items-center px-3 py-2 text-center';
const buttonClass =
  'text-[var(--pd-action-button-text)] hover:bg-[var(--pd-action-button-hover-bg)] hover:text-[var(--pd-action-button-hover-text)] font-medium rounded-full items-center px-2 py-2 text-center';
const buttonDangerClass =
  'text-[var(--pd-action-button-text)] hover:bg-[var(--pd-action-button-hover-bg)] hover:text-[var(--pd-button-icon-danger-text)] focus-visible:text-[var(--pd-button-icon-danger-text)] font-medium rounded-full items-center px-2 py-2 text-center';
const buttonDisabledClass =
  'text-[var(--pd-action-button-disabled-text)] font-medium rounded-full items-center px-2 py-2 text-center';

function getTooltipText(): string {
  return title;
}

const styleClass = $derived(
  detailed
    ? enabled
      ? danger
        ? buttonDetailedDangerClass
        : buttonDetailedClass
      : buttonDetailedDisabledClass
    : enabled
      ? danger
        ? buttonDangerClass
        : buttonClass
      : buttonDisabledClass,
);
</script>

{#if menu}
  <DropdownMenu.Item title={title} icon={icon} enabled={enabled} danger={danger} />
{:else}
  <button
    aria-label={title}
    class="{styleClass} relative inline-flex"
    disabled={!enabled}
    {@attach tooltipAttachment(getTooltipText, { placement: 'bottom' })}>
    <Icon icon={icon} />
  </button>
{/if}
