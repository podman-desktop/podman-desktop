<script lang="ts">
import type { ProviderContainerConnectionInfo, ProviderInfo } from '@desktop-framework/api';
import { ProgressBar } from '@podman-desktop/ui-svelte';
import { filesize } from 'filesize';

import { extractConnectionResourceMetrics } from '/@/lib/preferences/connection-resource-metrics';
import { configurationProperties } from '/@/stores/configurationProperties';

import { PopoverUtils } from './popover-utils';

interface Props {
  entries: Array<{ provider: ProviderInfo; connection: ProviderContainerConnectionInfo }>;
}

const WARNING_PERCENT = 70;

let { entries }: Props = $props();

const helper = new PopoverUtils();

let configurationKeys = $derived(
  $configurationProperties
    .filter(property => property.scope === 'ContainerConnection')
    .toSorted((a, b) => (a?.id ?? '').localeCompare(b?.id ?? '')),
);

let resourceConfigs = $derived(
  await Promise.all(
    entries.map(({ provider, connection }) => helper.getResourceConfiguration(configurationKeys, provider, connection)),
  ),
);

let rows = $derived.by(() => {
  const metrics = helper.aggregateMetrics(
    resourceConfigs.flatMap(config => extractConnectionResourceMetrics(config) ?? []),
  );
  if (!metrics) return undefined;

  const cpuUsed = metrics.cpu && metrics.cpu.used > 0 ? metrics.cpu.used.toFixed(1) : '0';
  return [
    {
      label: 'CPU',
      percent: metrics.cpu?.usagePercent ?? 0,
      value: `${cpuUsed} / ${metrics.cpu?.total ?? 0} cores`,
    },
    {
      label: 'Memory',
      percent: metrics.memory?.usagePercent ?? 0,
      value: `${filesize(metrics.memory?.used ?? 0)} / ${filesize(metrics.memory?.total ?? 0)}`,
    },
    {
      label: 'Disk',
      percent: metrics.disk?.usagePercent ?? 0,
      value: `${filesize(metrics.disk?.used ?? 0)} / ${filesize(metrics.disk?.total ?? 0)}`,
    },
  ];
});
</script>

{#if rows}
  <div class="flex gap-3" aria-label="Resource usage">
    {#each rows as row (row.label)}
      {@const warning = row.percent >= WARNING_PERCENT}
      <div class="flex flex-col gap-1 flex-1 min-w-0">
        <span>{row.label}</span>
        <ProgressBar class="w-full" width="w-full" height="h-1" progress={row.percent} aria-label="{row.label} usage" />
        <span class="text-[11px] {warning ? 'text-(--pd-state-warning)' : 'text-(--pd-content-text-sub)'}">{row.value}</span>
      </div>
    {/each}
  </div>
{/if}
