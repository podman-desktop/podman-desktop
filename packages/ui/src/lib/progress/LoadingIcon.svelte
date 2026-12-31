<!--
  Copyright (C) 2026 Red Hat, Inc.
  SPDX-License-Identifier: Apache-2.0
-->
<script lang="ts">
import type { IconSize } from 'svelte-fa';

import type { IconType } from '../icons/Icon';
import Icon from '../icons/Icon.svelte';
import Spinner from './Spinner.svelte';

interface Props {
  icon: IconType;
  iconSize?: IconSize;
  loading?: boolean;
}

let { icon, iconSize, loading = false }: Props = $props();
</script>

<span class="relative inline-flex items-center justify-center">
  <Icon {icon} size={iconSize} />
  <span class="sr-only" aria-live="polite" aria-atomic="true">{loading ? 'Loading' : ''}</span>
  {#if loading}
    <span aria-hidden="true" class="contents">
      <Spinner
        variant="icon-surround"
        size="100%"
        class="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[max(2.25em,175%)] -translate-1/2 text-(--pd-button-spinner)" />
    </span>
  {/if}
</span>
