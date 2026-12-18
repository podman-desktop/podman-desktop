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

import { NavigationPage, type ProviderInfo } from '@desktop-framework/api';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { ConnectionResourceMetric } from '/@/lib/preferences/connection-resource-metrics';
import { handleNavigation } from '/@/navigation';

import { PopoverUtils } from './popover-utils';

vi.mock(import('/@/navigation'));

const provider = {
  internalId: 'podman-internal',
  name: 'Podman',
  canStart: false,
  containerConnections: [
    { connectionType: 'container', name: 'stopped', status: 'stopped', endpoint: { socketPath: '/stopped.sock' } },
    { connectionType: 'container', name: 'running', status: 'started', endpoint: { socketPath: '/running.sock' } },
    { connectionType: 'container', name: 'broken', status: 'started', error: 'boom', endpoint: { socketPath: '/b' } },
    { connectionType: 'container', name: 'starting', status: 'starting', endpoint: { socketPath: '/s' } },
  ],
  kubernetesConnections: [
    { connectionType: 'kubernetes', name: 'kind', status: 'started', endpoint: { apiURL: 'https://kind' } },
  ],
  vmConnections: [{ connectionType: 'vm', name: 'vm', status: 'stopped' }],
} as unknown as ProviderInfo;

let helper: PopoverUtils;

beforeEach(() => {
  vi.resetAllMocks();
  helper = new PopoverUtils();
});

test('getEntries includes container, kubernetes and vm connections', () => {
  expect(helper.getEntries([provider]).map(e => e.connection.name)).toEqual([
    'stopped',
    'running',
    'broken',
    'starting',
    'kind',
    'vm',
  ]);
});

test('groupEntries orders groups by priority', () => {
  const groups = helper.groupEntries(helper.getEntries([provider]));

  expect(groups.map(g => g.label)).toEqual(['Error', 'Starting', 'Running', 'Stopped']);
  expect(groups.find(g => g.label === 'Running')?.items.map(e => e.connection.name)).toEqual(['running', 'kind']);
});

test('getStartedContainerEntries keeps only started container connections without error', () => {
  const started = helper.getStartedContainerEntries(helper.getEntries([provider]));

  expect(started.map(e => e.connection.name)).toEqual(['running', 'broken']);
});

test.each([
  [
    'stopped',
    NavigationPage.CONTAINER_CONNECTION,
    { provider: 'podman-internal', name: 'stopped', socketPath: '/stopped.sock' },
  ],
  ['kind', NavigationPage.KUBERNETES_CONNECTION, { provider: 'podman-internal', apiURL: 'https://kind' }],
  ['vm', NavigationPage.VM_CONNECTION, { provider: 'podman-internal', name: 'vm' }],
])('navigateToConnection for %s', (name, page, parameters) => {
  const entry = helper.getEntries([provider]).find(e => e.connection.name === name);
  if (!entry) throw new Error('missing entry');

  helper.navigateToConnection(entry.provider, entry.connection);

  expect(handleNavigation).toHaveBeenCalledWith({ page, parameters });
});

test('aggregateMetrics sums totals and used and recomputes the percentage', () => {
  const metric = (total: number, used: number): ConnectionResourceMetric => ({
    total,
    used,
    usagePercent: (used / total) * 100,
  });

  expect(helper.aggregateMetrics([{ cpu: metric(4, 1), memory: metric(8, 8) }, { cpu: metric(4, 3) }, {}])).toEqual({
    cpu: { total: 8, used: 4, usagePercent: 50 },
    memory: { total: 8, used: 8, usagePercent: 100 },
    disk: undefined,
  });
  expect(helper.aggregateMetrics([{}])).toBeUndefined();
});

test('getResourceConfiguration resolves values and returns an empty list on failure', async () => {
  const connection = provider.containerConnections[1];
  vi.mocked(window.getConfigurationValue).mockResolvedValueOnce(4);

  const result = await helper.getResourceConfiguration([{ id: 'cpu' } as never], provider, connection);
  expect(result).toEqual([expect.objectContaining({ id: 'cpu', value: 4, connection: 'running' })]);

  vi.mocked(window.getConfigurationValue).mockRejectedValueOnce(new Error('fail'));
  await expect(helper.getResourceConfiguration([{ id: 'cpu' } as never], provider, connection)).resolves.toEqual([]);
});

describe('getArrowLeft', () => {
  test.each([
    { name: 'points at the reference center', left: 300, expected: 110 },
    { name: 'keeps away from the left corner', left: 195, expected: 20 },
    { name: 'keeps away from the right corner', left: 700, expected: 480 },
  ])('$name', ({ left, expected }) => {
    expect(helper.getArrowLeft(new DOMRect(left, 0, 20, 20), 200, 500)).toBe(expected);
  });
});
