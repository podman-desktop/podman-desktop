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

import '@testing-library/jest-dom/vitest';

import type { ProviderStatus } from '@desktop-framework/extension-api';
import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';

import ProviderConnectionStatus from './ProviderConnectionStatus.svelte';

test.each(['starting', 'stopping'] satisfies ProviderStatus[])('status %s renders a spinner', status => {
  render(ProviderConnectionStatus, { status });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveAttribute('role', 'status');
});

test('not-installed renders the warning icon and the not-running label', () => {
  render(ProviderConnectionStatus, { status: 'not-installed', class: 'mr-1' });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveClass('fa', 'fa-exclamation-triangle', 'mr-1');
  const name = screen.getByLabelText('Connection Status Name');
  expect(name).toHaveTextContent('Not installed');
  expect(name).toHaveClass('text-[var(--pd-status-not-running)]');
});

test('installed renders an empty icon slot and the not-running label', () => {
  render(ProviderConnectionStatus, { status: 'installed' });

  expect(screen.getByLabelText('Connection Status Icon')).not.toHaveClass('fa');
  const name = screen.getByLabelText('Connection Status Name');
  expect(name).toHaveTextContent('Installed but not ready');
  expect(name).toHaveClass('text-[var(--pd-status-not-running)]');
});
