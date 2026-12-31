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

import type { ProviderInfo } from '@desktop-framework/api';
import { render } from '@testing-library/svelte';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { beforeEach, expect, test, vi } from 'vitest';

import ProviderConfiguring from '/@/lib/dashboard/ProviderConfiguring.svelte';
import { type InitializationContext, InitializeAndStartMode } from '/@/lib/dashboard/ProviderInitUtils';

vi.mock(import('@xterm/xterm'));
vi.mock(import('@xterm/addon-fit'));

const provider: ProviderInfo = {
  containerConnections: [],
  containerProviderConnectionCreation: false,
  containerProviderConnectionInitialization: false,
  detectionChecks: [],
  id: 'myproviderid',
  images: {},
  installationSupport: false,
  internalId: 'myproviderid',
  kubernetesConnections: [],
  kubernetesProviderConnectionCreation: false,
  kubernetesProviderConnectionInitialization: false,
  vmConnections: [],
  vmProviderConnectionCreation: false,
  vmProviderConnectionInitialization: false,
  links: [],
  name: 'MyProvider',
  status: 'configuring',
  warnings: [],
  extensionId: '',
  cleanupSupport: false,
  canStart: false,
  canStop: false,
};

const initializationContext: InitializationContext = { mode: InitializeAndStartMode };

beforeEach(() => {
  vi.resetAllMocks();
});

test('resize listener is removed when the component is destroyed', async () => {
  const { unmount } = render(ProviderConfiguring, { provider, initializationContext });
  await vi.waitFor(() => expect(Terminal.prototype.open).toHaveBeenCalled());

  vi.mocked(FitAddon.prototype.fit).mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).toHaveBeenCalled();

  unmount();
  expect(Terminal.prototype.dispose).toHaveBeenCalled();
  vi.mocked(FitAddon.prototype.fit).mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).not.toHaveBeenCalled();
});

test('terminal is not set up when destroyed before the configuration is loaded', async () => {
  const { promise, resolve } = Promise.withResolvers<number | undefined>();
  vi.mocked(window.getConfigurationValue).mockReturnValue(promise);
  const { unmount } = render(ProviderConfiguring, { provider, initializationContext });
  await vi.waitFor(() => expect(window.getConfigurationValue).toHaveBeenCalled());

  unmount();
  resolve(undefined);
  await vi.waitFor(() => expect(window.getConfigurationValue).toHaveBeenCalledTimes(3));

  window.dispatchEvent(new Event('resize'));
  expect(Terminal).not.toHaveBeenCalled();
  expect(FitAddon.prototype.fit).not.toHaveBeenCalled();
});
