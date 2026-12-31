<script context="module" lang="ts">
import { faPlay, faStop, faTerminal, faTrash } from '@fortawesome/free-solid-svg-icons';
import { DropdownMenu } from '@podman-desktop/ui-svelte';
import { type Args, defineMeta, type StoryContext } from '@storybook/addon-svelte-csf';

import MockListItemButtonIcon from './helpers/MockListItemButtonIcon.svelte';

/**
 * Stories for the `ListItemButtonIcon` component from `packages/renderer`.
 *
 * Icon-only action used in list rows, details page headers (`detailed`) and kebab
 * menus (`menu`). These stories use a presentation helper, as the real component
 * depends on renderer stores.
 *
 * **Danger**: `danger` marks a destructive action, see "Destructive actions" in
 * DESIGN-GUIDELINES.md. In a row, the icon keeps the neutral color at rest and shows
 * `--pd-button-icon-danger-text` on hover and keyboard focus. A `detailed` button shows
 * it at rest, and a `menu` item uses the `DropdownMenu.Item` danger style.
 */
const { Story } = defineMeta({
  render: template,
  title: 'ListItemButtonIcon',
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'Accessible name and tooltip',
    },
    danger: {
      control: 'boolean',
      description: 'Destructive action style',
    },
    detailed: {
      control: 'boolean',
      description: 'Details page header variant',
    },
    enabled: {
      control: 'boolean',
      description: 'Enables the action',
    },
  },
  args: {
    title: 'Delete Container',
    danger: true,
    detailed: false,
    enabled: true,
  },
});
</script>

{#snippet template({ _children, ...args }: Args<typeof Story>, _context: StoryContext<typeof Story>)}
  <div class="flex p-4">
    <MockListItemButtonIcon
      title={args.title}
      icon={faTrash}
      danger={args.danger}
      detailed={args.detailed}
      enabled={args.enabled} />
  </div>
{/snippet}

{#snippet rowTemplate(_args: Args<typeof Story>, _context: StoryContext<typeof Story>)}
  <div class="flex items-center gap-1 p-4">
    <MockListItemButtonIcon title="Start Container" icon={faPlay} />
    <MockListItemButtonIcon title="Stop Container" icon={faStop} enabled={false} />
    <MockListItemButtonIcon title="Open Terminal" icon={faTerminal} />
    <MockListItemButtonIcon title="Delete Container" icon={faTrash} danger />
  </div>
{/snippet}

{#snippet menuTemplate(_args: Args<typeof Story>, _context: StoryContext<typeof Story>)}
  <div class="flex min-h-52 justify-center p-10">
    <DropdownMenu>
      <MockListItemButtonIcon title="Open Terminal" icon={faTerminal} menu />
      <MockListItemButtonIcon title="Delete Container" icon={faTrash} menu danger />
    </DropdownMenu>
  </div>
{/snippet}

<Story name="Danger" />

<!-- Row actions: the delete icon is neutral at rest and turns danger on hover and keyboard focus -->
<Story name="Danger in a row" template={rowTemplate} />

<Story name="Detailed danger" args={{ detailed: true }} />

<Story name="Danger menu item" template={menuTemplate} />
