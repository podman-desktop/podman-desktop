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

import type { ProviderInfo } from '@desktop-framework/api';
import { describe, expect, test } from 'vitest';

import { ProviderConnections } from './provider-connections';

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

describe('ProviderConnections', () => {
  test('returns false without any connection', () => {
    expect(new ProviderConnections(BASE_PROVIDER).hasConnections()).toBe(false);
  });

  test('returns true with a container connection', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      containerConnections: [
        {
          connectionType: 'container',
          name: 'container1',
          displayName: 'container1',
          status: 'started',
          endpoint: { socketPath: '/run/podman/podman.sock' },
          canStart: false,
          canStop: false,
          canRestart: false,
          canEdit: false,
          canDelete: false,
          type: 'podman',
        },
      ],
    };

    expect(new ProviderConnections(provider).hasConnections()).toBe(true);
  });

  test('returns true with a kubernetes connection', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      kubernetesConnections: [
        {
          connectionType: 'kubernetes',
          name: 'kubernetes1',
          status: 'started',
          endpoint: { apiURL: 'https://localhost:6443' },
          canStart: false,
          canStop: false,
          canRestart: false,
          canEdit: false,
          canDelete: false,
        },
      ],
    };

    expect(new ProviderConnections(provider).hasConnections()).toBe(true);
  });

  test('returns true with a vm connection', () => {
    const provider: ProviderInfo = {
      ...BASE_PROVIDER,
      vmConnections: [
        {
          connectionType: 'vm',
          name: 'vm1',
          status: 'started',
          canStart: false,
          canStop: false,
          canRestart: false,
          canEdit: false,
          canDelete: false,
        },
      ],
    };

    expect(new ProviderConnections(provider).hasConnections()).toBe(true);
  });
});
