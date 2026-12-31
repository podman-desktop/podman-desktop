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

import { render, within } from '@testing-library/svelte';
import { beforeAll, expect, test, vi } from 'vitest';

import type { CombinedExtensionInfoUI } from '/@/stores/all-installed-extensions';

import InstalledExtensionCard from './InstalledExtensionCard.svelte';

beforeAll(() => {
  Object.defineProperty(window, 'ddExtensionDelete', { value: vi.fn() });
  Object.defineProperty(window, 'removeExtension', { value: vi.fn() });
});

test('Expect inner div to use color-registry divider token', async () => {
  const extension: CombinedExtensionInfoUI = {
    type: 'pd',
    id: 'myExtensionId',
    name: 'foo',
    description: 'my description',
    displayName: '',
    publisher: '',
    removable: false,
    devMode: false,
    bundled: false,
    version: 'v1.2.3',
    state: 'started',
    path: '',
    readme: '',
    icon: 'iconOfMyExtension.png',
  };
  const { findByRole } = render(InstalledExtensionCard, { extension });

  const inner = await findByRole('region', { name: 'myExtensionId' });
  const innerDiv = inner.querySelector('.divide-\\[var\\(--pd-content-divider\\)\\]');
  expect(innerDiv).not.toBeNull();
});

test('Expect to see a div with extension id title', async () => {
  const extension: CombinedExtensionInfoUI = {
    type: 'pd',
    id: 'myExtensionId',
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
  const { findByRole } = render(InstalledExtensionCard, { extension });

  // get role Extension Badge
  const badge = await findByRole('region', { name: 'myExtensionId' });
  expect(badge).toBeInTheDocument();
  expect(badge).not.toHaveTextContent('Bundled extension');
  within(badge).getByRole('img', { name: 'Built-in extension' });
  // Keep the name and shield away from the card's column divider, even in narrow layouts.
  expect(within(badge).getByRole('region', { name: 'Extension foo left actions' })).toHaveClass('shrink-0', 'pr-3');
});
