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

import { NavigationPage, type ProviderInfo } from '@desktop-framework/api';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { router } from 'tinro';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { handleNavigation } from '/@/navigation';
import { providerInfos } from '/@/stores/providers';

import Popover from './Popover.svelte';

vi.mock(import('/@/navigation'));
vi.mock(import('./PopoverMetrics.svelte'));

const provider = {
  internalId: 'podman-internal',
  name: 'Podman',
  version: '5.0.0',
  containerConnections: [
    {
      connectionType: 'container',
      name: 'machine',
      displayName: 'Machine',
      status: 'started',
      endpoint: { socketPath: '/run/machine.sock' },
    },
    {
      connectionType: 'container',
      name: 'stopped-machine',
      displayName: 'Stopped machine',
      status: 'stopped',
      endpoint: { socketPath: '/run/other.sock' },
    },
    {
      connectionType: 'container',
      name: 'broken-machine',
      displayName: 'Broken machine',
      status: 'started',
      error: 'boom',
      endpoint: { socketPath: '/run/broken.sock' },
    },
  ],
  kubernetesConnections: [],
  vmConnections: [],
} as unknown as ProviderInfo;

let reference: HTMLButtonElement;

beforeEach(() => {
  vi.resetAllMocks();
  reference = document.createElement('button');
  document.body.append(reference);
  providerInfos.set([provider]);
  router.goto('/containers');
});

test('groups connections by status, errors first', () => {
  render(Popover, { reference, onclose: vi.fn() });

  const groups = screen.getAllByLabelText(/ connections$/).map(group => group.getAttribute('aria-label'));
  expect(groups).toEqual(['Error connections', 'Running connections', 'Stopped connections']);
  expect(screen.getAllByText('Podman – v5.0.0', { exact: false })).toHaveLength(3);
});

test('View navigates to the connection and closes the popover', async () => {
  const onclose = vi.fn();
  render(Popover, { reference, onclose });

  await fireEvent.click(screen.getByRole('button', { name: 'View Machine' }));

  expect(handleNavigation).toHaveBeenCalledWith(expect.objectContaining({ page: NavigationPage.CONTAINER_CONNECTION }));
  expect(onclose).toHaveBeenCalled();
});

test('shows the dashboard link outside of the dashboard', async () => {
  const onclose = vi.fn();
  render(Popover, { reference, onclose });

  await fireEvent.click(screen.getByRole('button', { name: /See all details in Dashboard/ }));

  expect(handleNavigation).toHaveBeenCalledWith({ page: NavigationPage.DASHBOARD });
  expect(onclose).toHaveBeenCalled();
});

test('hides the dashboard link on the dashboard', async () => {
  router.goto('/');
  render(Popover, { reference, onclose: vi.fn() });

  await vi.waitFor(() =>
    expect(screen.queryByRole('button', { name: /See all details in Dashboard/ })).not.toBeInTheDocument(),
  );
});

test('is positioned above the reference and sets the arrow offset', async () => {
  render(Popover, { reference, onclose: vi.fn() });
  const dialog = screen.getByRole('dialog', { name: 'System overview' });

  await vi.waitFor(() => expect(dialog.style.visibility).toBe('visible'));
  expect(dialog.style.getPropertyValue('--arrow-left')).not.toBe('');
});

describe('click', () => {
  test('outside closes the popover', async () => {
    const onclose = vi.fn();
    render(Popover, { reference, onclose });

    await fireEvent.click(document.body);

    expect(onclose).toHaveBeenCalled();
  });

  test('on the reference or inside the popover keeps it open', async () => {
    const onclose = vi.fn();
    render(Popover, { reference, onclose });

    await fireEvent.click(reference);
    await fireEvent.click(screen.getByText('Error:'));

    expect(onclose).not.toHaveBeenCalled();
  });
});
