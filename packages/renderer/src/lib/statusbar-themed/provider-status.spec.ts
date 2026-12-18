/**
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
 */

import type {
  ProviderContainerConnectionInfo,
  ProviderInfo,
  ProviderKubernetesConnectionInfo,
  ProviderVmConnectionInfo,
} from '@desktop-framework/api';
import type { ProviderConnectionStatus } from '@desktop-framework/extension-api';
import { describe, expect, test } from 'vitest';

import { ProviderDisplayStatus } from './provider-status';

const BASE_PROVIDER: ProviderInfo = {
  internalId: 'provider1-internal',
  id: 'provider1',
  extensionId: 'provider1-extension',
  name: 'provider1',
  containerConnections: [],
  kubernetesConnections: [],
  vmConnections: [],
  status: 'ready',
  canStart: false,
  canStop: false,
  containerProviderConnectionCreation: false,
  containerProviderConnectionInitialization: false,
  kubernetesProviderConnectionCreation: false,
  kubernetesProviderConnectionInitialization: false,
  vmProviderConnectionCreation: false,
  vmProviderConnectionInitialization: false,
  links: [],
  detectionChecks: [],
  warnings: [],
  images: {},
  installationSupport: false,
  cleanupSupport: false,
};

const containerConnection = (status: ProviderConnectionStatus): ProviderContainerConnectionInfo => ({
  connectionType: 'container',
  name: `container-${status}`,
  displayName: `container-${status}`,
  status,
  endpoint: { socketPath: '/run/podman/podman.sock' },
  canStart: false,
  canStop: false,
  canRestart: false,
  canEdit: false,
  canDelete: false,
  type: 'podman',
});

const kubernetesConnection = (status: ProviderConnectionStatus): ProviderKubernetesConnectionInfo => ({
  connectionType: 'kubernetes',
  name: `kubernetes-${status}`,
  status,
  endpoint: { apiURL: 'https://localhost:6443' },
  canStart: false,
  canStop: false,
  canRestart: false,
  canEdit: false,
  canDelete: false,
});

const vmConnection = (status: ProviderConnectionStatus): ProviderVmConnectionInfo => ({
  connectionType: 'vm',
  name: `vm-${status}`,
  status,
  canStart: false,
  canStop: false,
  canRestart: false,
  canEdit: false,
  canDelete: false,
});

describe('ProviderDisplayStatus', () => {
  test('update available wins over everything', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      updateInfo: { version: '1.1.0' },
      containerConnections: [containerConnection('stopped')],
      status: 'stopped',
    };

    expect(new ProviderDisplayStatus(provider).value).toBe('Update available');
  });

  test('container connection status wins over kubernetes connections', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      containerConnections: [containerConnection('started')],
      kubernetesConnections: [kubernetesConnection('stopped')],
    };

    expect(new ProviderDisplayStatus(provider).value).toBe('started');
  });

  test('kubernetes connection status wins over vm connections and provider status', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      kubernetesConnections: [kubernetesConnection('starting')],
      vmConnections: [vmConnection('stopped')],
      status: 'unknown',
    };

    expect(new ProviderDisplayStatus(provider).value).toBe('starting');
  });

  test('vm connection status wins over provider status', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      vmConnections: [vmConnection('stopped')],
      status: 'ready',
    };

    expect(new ProviderDisplayStatus(provider).value).toBe('stopped');
  });

  test('falls back to the provider status without any connection', () => {
    expect(new ProviderDisplayStatus(BASE_PROVIDER).value).toBe('ready');
  });
});
