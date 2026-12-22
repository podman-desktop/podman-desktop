/**********************************************************************
 * Copyright (C) 2025 Red Hat, Inc.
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
import type { ProviderStatus } from '@desktop-framework/extension-api';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import ProviderButton from '/@/lib/statusbar-themed/ProviderButton.svelte';

const PROVIDER_MOCK = {
  name: 'provider1',
  containerConnections: [],
  kubernetesConnections: [],
  vmConnections: [],
  status: 'ready' as ProviderStatus,
  images: {
    icon: 'my-nice-icon.png',
  },
} as unknown as ProviderInfo;

beforeEach(() => {
  vi.resetAllMocks();
});

test('class props should be propagated to button', async () => {
  const { findByRole } = render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
    class: 'potatoes',
  });

  const widget = await findByRole('button', { name: 'provider1' });
  expect(widget).toHaveClass('potatoes');
});

test('provider with an imageClass should render it', async () => {
  const provider = {
    ...PROVIDER_MOCK,
    images: {
      icon: {
        dark: 'image-file.png',
        light: 'image-file.png',
        fontId: 'provider-monochrome-icon',
      },
    },
  };

  const { findByRole } = render(ProviderButton, {
    provider,
    onclick: vi.fn(),
    class: 'potatoes',
  });

  const icon = await findByRole('img');
  expect(icon.className).contains('podman-desktop-icon-provider-monochrome-icon');
});

test('provider with an image should render it', async () => {
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
  });
  await tick();
  const icon = screen.getByAltText(PROVIDER_MOCK.name);
  expect(icon).toBeVisible();
  expect(icon).toHaveAttribute('src', PROVIDER_MOCK.images.icon);
});

test('left slot should be rendered if defined', async () => {
  const left = vi.fn();
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
    class: 'potatoes',
    left,
  });

  await vi.waitFor(() => {
    expect(left).toHaveBeenCalled();
  });
});

test.each(['starting', 'stopping'] satisfies ProviderStatus[])('status %s renders a spinner', status => {
  render(ProviderButton, {
    provider: { ...PROVIDER_MOCK, status },
    onclick: vi.fn(),
  });

  expect(screen.getByRole('status')).toBeInTheDocument();
});

test.each(['ready', 'started'] satisfies ProviderStatus[])('status %s renders the running dot', status => {
  render(ProviderButton, {
    provider: { ...PROVIDER_MOCK, status },
    onclick: vi.fn(),
  });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveClass('bg-[var(--pd-status-contrast)]');
});

test('status error renders the error dot', () => {
  render(ProviderButton, {
    provider: { ...PROVIDER_MOCK, status: 'error' },
    onclick: vi.fn(),
  });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveClass('bg-[var(--pd-state-error)]');
});

test('a pending update renders the update arrow', () => {
  render(ProviderButton, {
    provider: { ...PROVIDER_MOCK, updateInfo: { version: '1.2.3' } },
    onclick: vi.fn(),
  });

  expect(screen.getByRole('img', { name: 'Connection Status Icon' })).toBeInTheDocument();
});

test.each(['stopped', 'unknown'] satisfies ProviderStatus[])(
  'status %s renders no connection status indicator',
  status => {
    render(ProviderButton, {
      provider: { ...PROVIDER_MOCK, status },
      onclick: vi.fn(),
    });

    expect(screen.queryByLabelText('Connection Status Icon')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  },
);
