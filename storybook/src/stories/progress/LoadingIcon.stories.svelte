<!--
  Copyright (C) 2026 Red Hat, Inc.
  SPDX-License-Identifier: Apache-2.0
-->
<script module lang="ts">
import { faPlay } from '@fortawesome/free-solid-svg-icons';
import { LoadingIcon } from '@podman-desktop/ui-svelte';
import { defineMeta } from '@storybook/addon-svelte-csf';
import type { ComponentProps } from 'svelte';

const { Story } = defineMeta({
  title: 'Progress/LoadingIcon',
  component: LoadingIcon,
  tags: ['autodocs'],
  render: template,
  args: { icon: faPlay, loading: false },
  argTypes: {
    icon: { control: false },
    loading: { control: 'boolean' },
  },
});
</script>

{#snippet template(args: ComponentProps<typeof LoadingIcon>)}
  <button
    type="button"
    aria-label="Start"
    disabled={args.loading}
    class="px-2.5 py-2 text-(--pd-button-icon-text) disabled:text-(--pd-button-icon-disabled-text)">
    <LoadingIcon {...args} />
  </button>
{/snippet}

<Story name="Idle" />
<Story name="Loading" args={{ loading: true }} />
