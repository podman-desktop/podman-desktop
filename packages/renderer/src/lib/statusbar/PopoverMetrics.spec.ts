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

import '@testing-library/jest-dom/vitest';

import type { ProviderContainerConnectionInfo, ProviderInfo } from '@desktop-framework/api';
import { render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import { configurationProperties } from '/@/stores/configurationProperties';

import PopoverMetrics from './PopoverMetrics.svelte';

const provider = { internalId: 'podman-internal' } as unknown as ProviderInfo;
const connection = {
  connectionType: 'container',
  name: 'machine',
  displayName: 'Machine',
  status: 'started',
} as unknown as ProviderContainerConnectionInfo;

const values: Record<string, number> = {
  'podman.machine.cpus': 4,
  'podman.machine.cpusUsage': 50,
  'podman.machine.memory': 8_000_000_000,
  'podman.machine.memoryUsage': 25,
  'podman.machine.diskSize': 100_000_000_000,
  'podman.machine.diskSizeUsage': 40,
};

beforeEach(() => {
  vi.resetAllMocks();
  values['podman.machine.memoryUsage'] = 25;
  vi.mocked(window.getConfigurationValue).mockImplementation(async key => values[key]);
  configurationProperties.set(
    [
      ['podman.machine.cpus', 'cpu'],
      ['podman.machine.cpusUsage', 'cpuUsage'],
      ['podman.machine.memory', 'memory'],
      ['podman.machine.memoryUsage', 'memoryUsage'],
      ['podman.machine.diskSize', 'diskSize'],
      ['podman.machine.diskSizeUsage', 'diskSizeUsage'],
    ].map(([id, format]) => ({ id, format, scope: 'ContainerConnection' })) as never,
  );
});

test('renders CPU, memory and disk usage', async () => {
  render(PopoverMetrics, { entries: [{ provider, connection }] });

  const bars = await screen.findAllByRole('progressbar');
  expect(bars.map(bar => bar.getAttribute('aria-valuenow'))).toEqual(['50', '25', '40']);
  screen.getByText('2.0 / 4 cores');
});

test('aggregates usage of all connections', async () => {
  render(PopoverMetrics, {
    entries: [
      { provider, connection },
      { provider, connection },
    ],
  });

  const bars = await screen.findAllByRole('progressbar');
  expect(bars.map(bar => bar.getAttribute('aria-valuenow'))).toEqual(['50', '25', '40']);
  screen.getByText('4.0 / 8 cores');
});

test('usage at or above 70% uses the warning color', async () => {
  values['podman.machine.memoryUsage'] = 70;
  render(PopoverMetrics, { entries: [{ provider, connection }] });

  expect(await screen.findByText(/^5\.6 GB/)).toHaveClass('text-(--pd-state-warning)');
  expect(screen.getByText('2.0 / 4 cores')).not.toHaveClass('text-(--pd-state-warning)');
});

test('renders nothing without resource configuration', async () => {
  configurationProperties.set([]);
  render(PopoverMetrics, { entries: [{ provider, connection }] });

  await vi.waitFor(() => expect(screen.queryByLabelText('CPU usage')).not.toBeInTheDocument());
});
