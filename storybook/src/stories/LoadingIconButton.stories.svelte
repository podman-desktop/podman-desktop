<script context="module" lang="ts">
import { faPlay, faRotateRight, faStop, faTrash } from '@fortawesome/free-solid-svg-icons';
import { type Args, defineMeta, type StoryContext } from '@storybook/addon-svelte-csf';

import MockLoadingIconButton from './helpers/MockLoadingIconButton.svelte';

/**
 * Stories for the `LoadingIconButton` component from `packages/renderer`.
 *
 * Icon-only lifecycle action (start, stop, restart, delete) used on preferences and
 * extension cards. These stories use a presentation helper, as the real component
 * derives its disabled state from a provider status.
 *
 * **Danger**: `color="danger"` marks a destructive action, see "Destructive actions" in
 * DESIGN-GUIDELINES.md. The icon keeps the neutral color at rest and shows
 * `--pd-button-icon-danger-text` on hover and keyboard focus.
 */
const { Story } = defineMeta({
  render: template,
  title: 'LoadingIconButton',
  tags: ['autodocs'],
  argTypes: {
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'danger'],
      description: 'Visual style',
    },
    disabled: {
      control: 'boolean',
      description: 'Disables the action',
    },
  },
  args: {
    color: 'danger',
    disabled: false,
  },
});
</script>

{#snippet template({ _children, ...args }: Args<typeof Story>, _context: StoryContext<typeof Story>)}
  <div class="flex p-4">
    <MockLoadingIconButton action="delete" icon={faTrash} color={args.color} disabled={args.disabled} />
  </div>
{/snippet}

{#snippet rowTemplate(_args: Args<typeof Story>, _context: StoryContext<typeof Story>)}
  <div class="flex items-center p-4">
    <MockLoadingIconButton action="start" icon={faPlay} color="primary" />
    <MockLoadingIconButton action="stop" icon={faStop} disabled />
    <MockLoadingIconButton action="restart" icon={faRotateRight} disabled />
    <MockLoadingIconButton action="delete" icon={faTrash} color="danger" />
  </div>
{/snippet}

<Story name="Danger" />

<!-- Card actions: the delete icon is neutral at rest and turns danger on hover and keyboard focus -->
<Story name="Danger in a row" template={rowTemplate} />

<Story name="Disabled danger" args={{ disabled: true }} />
