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

import type {
  ProviderContainerConnectionInfo,
  ProviderInfo,
  ProviderKubernetesConnectionInfo,
  ProviderVmConnectionInfo,
} from '@desktop-framework/api';
import { render } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import Providers from '/@/lib/statusbar-themed/Providers.svelte';
import ProviderWidget from '/@/lib/statusbar-themed/ProviderWidget.svelte';
import StatusBarSeparator from '/@/lib/statusbar-themed/StatusBarSeparator.svelte';
import { providerInfos } from '/@/stores/providers';

// mock provider widget
vi.mock(import('/@/lib/statusbar-themed/ProviderWidget.svelte'));
// mock the separator so it can be counted
vi.mock(import('/@/lib/statusbar-themed/StatusBarSeparator.svelte'));

const EMPTY_PROVIDER_MOCK: ProviderInfo = {
  id: 'empty-provider',
  name: 'empty-provider',
  containerConnections: [],
  kubernetesConnections: [],
  vmConnections: [],
} as unknown as ProviderInfo;

const CONTAINER_CONNECTION_MOCK: ProviderContainerConnectionInfo = {
  name: 'container-connection',
} as unknown as ProviderContainerConnectionInfo;

const KUBERNETES_CONNECTION_MOCK: ProviderKubernetesConnectionInfo = {
  name: 'kubernetes-connection',
} as unknown as ProviderKubernetesConnectionInfo;

const VM_CONNECTION_MOCK: ProviderVmConnectionInfo = {
  name: 'vm-connection',
} as unknown as ProviderVmConnectionInfo;

const CONTAINER_PROVIDER_MOCK: ProviderInfo = {
  ...EMPTY_PROVIDER_MOCK,
  id: 'provider1',
  containerConnections: [CONTAINER_CONNECTION_MOCK],
};

const KUBERNETES_PROVIDER_MOCK: ProviderInfo = {
  ...EMPTY_PROVIDER_MOCK,
  id: 'provider2',
  kubernetesConnections: [KUBERNETES_CONNECTION_MOCK],
};

const VM_PROVIDER_MOCK: ProviderInfo = {
  ...EMPTY_PROVIDER_MOCK,
  id: 'provider3',
  vmConnections: [VM_CONNECTION_MOCK],
};

beforeEach(() => {
  vi.resetAllMocks();

  // reset the store
  providerInfos.set([]);
});

test('no providers should not render any provider widget', () => {
  render(Providers);

  expect(ProviderWidget).not.toHaveBeenCalled();
});

test('provider without any connections should not be displayed', () => {
  providerInfos.set([EMPTY_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).not.toHaveBeenCalled();
});

test('provider with container connection should be displayed', () => {
  providerInfos.set([CONTAINER_PROVIDER_MOCK, EMPTY_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).toHaveBeenCalledOnce();
  expect(ProviderWidget).toHaveBeenCalledWith(expect.anything(), {
    entry: CONTAINER_PROVIDER_MOCK,
    tooltipTopRight: true,
  });
});

test('provider with kubernetes connection should be displayed', () => {
  providerInfos.set([KUBERNETES_PROVIDER_MOCK, EMPTY_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).toHaveBeenCalledOnce();
  expect(ProviderWidget).toHaveBeenCalledWith(expect.anything(), {
    entry: KUBERNETES_PROVIDER_MOCK,
    tooltipTopRight: true,
  });
});

test('provider with vm connection should be displayed', () => {
  providerInfos.set([VM_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).toHaveBeenCalledOnce();
  expect(ProviderWidget).toHaveBeenCalledWith(expect.anything(), {
    entry: VM_PROVIDER_MOCK,
    tooltipTopRight: true,
  });
});

test('providers are not filtered by pinning', () => {
  providerInfos.set([CONTAINER_PROVIDER_MOCK, KUBERNETES_PROVIDER_MOCK, VM_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).toHaveBeenCalledTimes(3);
});

test('first provider gets a top right tooltip', () => {
  providerInfos.set([CONTAINER_PROVIDER_MOCK, KUBERNETES_PROVIDER_MOCK]);

  render(Providers);

  expect(ProviderWidget).toHaveBeenNthCalledWith(1, expect.anything(), {
    entry: CONTAINER_PROVIDER_MOCK,
    tooltipTopRight: true,
  });
  expect(ProviderWidget).toHaveBeenNthCalledWith(2, expect.anything(), {
    entry: KUBERNETES_PROVIDER_MOCK,
    tooltipTopRight: false,
  });
});

test('a separator is rendered between providers but not before the first one', () => {
  providerInfos.set([CONTAINER_PROVIDER_MOCK, KUBERNETES_PROVIDER_MOCK, VM_PROVIDER_MOCK]);

  render(Providers);

  expect(StatusBarSeparator).toHaveBeenCalledTimes(2);
});

test('a trailing separator is rendered when something follows the providers', () => {
  providerInfos.set([CONTAINER_PROVIDER_MOCK, KUBERNETES_PROVIDER_MOCK]);

  render(Providers, { trailingSeparator: true });

  // one between the two providers, one after the last one
  expect(StatusBarSeparator).toHaveBeenCalledTimes(2);
});

test('no trailing separator is rendered when there is no provider to follow', () => {
  providerInfos.set([EMPTY_PROVIDER_MOCK]);

  render(Providers, { trailingSeparator: true });

  expect(StatusBarSeparator).not.toHaveBeenCalled();
});
