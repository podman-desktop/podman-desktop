/**********************************************************************
 * Copyright (C) 2024 Red Hat, Inc.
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

import { faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { assert, beforeAll, expect, test, vi } from 'vitest';

import type { CombinedExtensionInfoUI } from '/@/stores/all-installed-extensions';

import InstalledExtensionCardLeft from './InstalledExtensionCardLeft.svelte';

beforeAll(() => {
  Object.defineProperty(window, 'getConfigurationValue', { value: vi.fn() });
  Object.defineProperty(window, 'ddExtensionDelete', { value: vi.fn() });
  Object.defineProperty(window, 'removeExtension', { value: vi.fn() });
});

test('Expect to see icon, link, badge and actions', async () => {
  const extension: CombinedExtensionInfoUI = {
    type: 'pd',
    id: '',
    name: 'foo',
    description: 'my description',
    displayName: '',
    publisher: '',
    removable: false,
    devMode: false,
    bundled: true,
    version: 'v1.2.3',
    state: 'started',
    path: '',
    readme: '',
    icon: 'iconOfMyExtension.png',
  };
  const { findByRole, findByText, queryByText } = render(InstalledExtensionCardLeft, { extension });

  // get actions be there
  const actions = await findByRole('group', { name: 'Extension Actions' });
  expect(actions).toBeInTheDocument();

  // check status
  const statusLabel = await findByText('Installed');
  expect(statusLabel).toBeInTheDocument();

  // get role Extension Badge
  const badge = await findByRole('region', { name: 'Extension Badge' });
  expect(badge).toBeInTheDocument();
  expect(queryByText('Bundled extension')).not.toBeInTheDocument();
  const indicator = await findByRole('img', { name: 'Built-in extension' });
  expect(indicator.querySelector('svg path')).toHaveAttribute('d', faShieldHalved.icon[4]);
  expect(indicator.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();

  // check icon
  const icon = await findByRole('img', { name: 'foo' });
  expect(icon).toBeInTheDocument();
  expect(icon).toHaveAttribute('src', 'iconOfMyExtension.png');

  // and the link
  const detailsButton = await findByRole('button', { name: 'foo extension details' });
  expect(detailsButton).toBeInTheDocument();
});

test.each([
  { origin: 'bundled', type: 'pd', devMode: false, bundled: true, removable: false, shield: true },
  { origin: 'user-installed', type: 'pd', devMode: false, bundled: false, removable: true, shield: false },
  {
    origin: 'non-removable but not bundled',
    type: 'pd',
    devMode: false,
    bundled: false,
    removable: false,
    shield: false,
  },
  { origin: 'non-removable development', type: 'pd', devMode: true, bundled: false, removable: false, shield: false },
  {
    origin: 'development taking precedence over bundled',
    type: 'pd',
    devMode: true,
    bundled: true,
    removable: false,
    shield: false,
  },
  { origin: 'Docker Desktop', type: 'dd', devMode: false, bundled: true, removable: true, shield: false },
] as const)(
  'shows the name shield only for bundled Podman Desktop copies: $origin',
  async ({ origin: _origin, shield, ...metadata }) => {
    const extension: CombinedExtensionInfoUI = {
      ...metadata,
      id: 'example.extension',
      name: 'example',
      displayName: 'Example',
      publisher: 'Example',
      description: '',
      version: '1.0.0',
      state: 'started',
      path: '',
      readme: '',
    };
    render(InstalledExtensionCardLeft, { extension });

    const indicator = screen.queryByRole('img', { name: 'Built-in extension' });
    if (shield) {
      assert(indicator);
      const trigger = indicator.closest('[data-testid="tooltip-trigger"]');
      assert(trigger);
      await fireEvent.mouseEnter(trigger);
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Bundled with the application');
    } else {
      expect(indicator).not.toBeInTheDocument();
    }
    expect(screen.queryByText('Bundled extension')).not.toBeInTheDocument();
    if (metadata.type === 'dd') {
      screen.getByText('Docker Desktop extension');
    } else if (metadata.devMode) {
      screen.getByText('devMode Extension');
    }
  },
);

test('removes the shield when an installed update replaces a bundled copy and retains Overrides', async () => {
  const extension: CombinedExtensionInfoUI = {
    type: 'pd',
    id: 'example.extension',
    name: 'example',
    displayName: 'Example',
    publisher: 'Example',
    description: '',
    removable: false,
    devMode: false,
    bundled: true,
    version: '1.0.0',
    state: 'started',
    path: '',
    readme: '',
  };
  const { rerender } = render(InstalledExtensionCardLeft, { extension });
  screen.getByRole('img', { name: 'Built-in extension' });

  await rerender({
    extension: { ...extension, bundled: false, removable: true, overrides: { id: extension.id, version: '1.0.0' } },
  });

  expect(screen.queryByRole('img', { name: 'Built-in extension' })).not.toBeInTheDocument();
  expect(screen.queryByText('Bundled extension')).not.toBeInTheDocument();
  within(screen.getByRole('region', { name: 'Extension Badge' })).getByText('Overrides');
});
