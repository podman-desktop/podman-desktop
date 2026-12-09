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
import type { ProviderStatus } from '@desktop-framework/extension-api';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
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

test('clicking the button calls onclick', async () => {
  const onclick = vi.fn();
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick,
  });

  await userEvent.click(screen.getByRole('button', { name: 'provider1' }));

  expect(onclick).toHaveBeenCalledOnce();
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
  });

  const icon = await findByRole('img');
  expect(icon.className).contains('podman-desktop-icon-provider-monochrome-icon');
});

test('provider with an image should render it', async () => {
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
  });

  const icon = await screen.findByAltText(PROVIDER_MOCK.name);
  expect(icon).toBeVisible();
  expect(icon).toHaveAttribute('src', PROVIDER_MOCK.images.icon);
});

test('expect a connection status indicator to be rendered when a provider icon is provided', () => {
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
  });

  expect(screen.getByLabelText('Connection Status Icon')).toBeInTheDocument();
});

test('expect no hover background but a focus-visible outline', () => {
  render(ProviderButton, {
    provider: PROVIDER_MOCK,
    onclick: vi.fn(),
  });

  const button = screen.getByRole('button', { name: 'provider1' });
  expect(button.className).not.toContain('hover:bg');
  expect(button.className).toContain('focus-visible:outline');
});
