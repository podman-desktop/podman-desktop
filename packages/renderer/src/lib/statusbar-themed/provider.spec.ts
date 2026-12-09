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

import type { ProviderInfo } from '@desktop-framework/api';
import { describe, expect, test } from 'vitest';

import { ProviderConnections, ProviderStatus } from './provider';

const BASE_PROVIDER = {
  id: 'provider1',
  name: 'provider1',
  containerConnections: [],
  kubernetesConnections: [],
  vmConnections: [],
  status: 'ready',
  images: {},
} as unknown as ProviderInfo;

describe('ProviderStatus', () => {
  test('update available wins over everything', () => {
    const provider = {
      ...BASE_PROVIDER,
      updateInfo: { version: '1.1.0' },
      containerConnections: [{ status: 'stopped' }],
      status: 'stopped',
    } as unknown as ProviderInfo;

    expect(new ProviderStatus(provider).resolve()).toBe('Update available');
  });

  test('container connection status wins over kubernetes connections', () => {
    const provider = {
      ...BASE_PROVIDER,
      containerConnections: [{ status: 'ready' }],
      kubernetesConnections: [{ status: 'stopped' }],
    } as unknown as ProviderInfo;

    expect(new ProviderStatus(provider).resolve()).toBe('ready');
  });

  test('kubernetes connection status wins over vm connections and provider status', () => {
    const provider = {
      ...BASE_PROVIDER,
      kubernetesConnections: [{ status: 'starting' }],
      vmConnections: [{ status: 'stopped' }],
      status: 'unknown',
    } as unknown as ProviderInfo;

    expect(new ProviderStatus(provider).resolve()).toBe('starting');
  });

  test('vm connection status wins over provider status', () => {
    const provider = {
      ...BASE_PROVIDER,
      vmConnections: [{ status: 'stopped' }],
      status: 'ready',
    } as unknown as ProviderInfo;

    expect(new ProviderStatus(provider).resolve()).toBe('stopped');
  });

  test('falls back to the provider status without any connection', () => {
    expect(new ProviderStatus(BASE_PROVIDER).resolve()).toBe('ready');
  });
});

describe('ProviderConnections', () => {
  test.each([
    {
      containerConnections: [{ status: 'ready' }],
      kubernetesConnections: [],
      vmConnections: [],
      expected: true,
      description: 'container connection counts',
    },
    {
      containerConnections: [],
      kubernetesConnections: [{ status: 'ready' }],
      vmConnections: [],
      expected: true,
      description: 'kubernetes connection counts',
    },
    {
      containerConnections: [],
      kubernetesConnections: [],
      vmConnections: [{ status: 'ready' }],
      expected: true,
      description: 'vm connection counts',
    },
    {
      containerConnections: [],
      kubernetesConnections: [],
      vmConnections: [],
      expected: false,
      description: 'no connections',
    },
  ])('$description', ({ containerConnections, kubernetesConnections, vmConnections, expected }) => {
    const provider = {
      ...BASE_PROVIDER,
      containerConnections,
      kubernetesConnections,
      vmConnections,
    } as unknown as ProviderInfo;

    expect(new ProviderConnections(provider).hasConnections()).toBe(expected);
  });
});
