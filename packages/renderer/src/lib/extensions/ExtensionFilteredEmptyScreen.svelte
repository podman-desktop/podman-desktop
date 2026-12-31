<script lang="ts">
/**********************************************************************
 * Copyright (C) 2026 Red Hat, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 ***********************************************************************/

import { Button, EmptyScreen } from '@podman-desktop/ui-svelte';

import ExtensionIcon from '/@/lib/images/ExtensionIcon.svelte';

interface Props {
  onClearFilters: () => void;
}

let { onClearFilters }: Props = $props();
</script>

<EmptyScreen
  icon={ExtensionIcon}
  title="No extensions match your filters"
  message="Adjust your search or clear your filters to see more extensions.">
  <Button onclick={onClearFilters}>Clear filters</Button>
</EmptyScreen>
