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

import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';

import ProviderConnectionStatus from './ProviderConnectionStatus.svelte';

test.each([
  { status: 'ready', icon: 'fa-circle-check' },
  { status: 'started', icon: 'fa-circle-check' },
  { status: 'stopped', icon: 'fa-circle-dot' },
  { status: 'error', icon: 'fa-circle-xmark' },
  { status: 'unknown', icon: 'fa-circle-question' },
  { status: 'Update available', icon: 'fa-circle-up' },
])('status $status renders the $icon icon', ({ status, icon }) => {
  render(ProviderConnectionStatus, { status });

  const statusIcon = screen.getByLabelText('Connection Status Icon');
  expect(statusIcon).toHaveClass('fa-regular');
  expect(statusIcon).toHaveClass(icon);
});

test('not installed status renders a warning icon', () => {
  render(ProviderConnectionStatus, { status: 'not-installed' });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveClass('fa', 'fa-exclamation-triangle');
});

test.each(['starting', 'stopping'])('status %s renders a spinner', status => {
  render(ProviderConnectionStatus, { status });

  expect(screen.getByLabelText('Connection Status Icon')).toHaveAttribute('role', 'status');
});

test.each([
  { status: 'ready', name: 'Running', color: 'text-(--pd-status-running)' },
  { status: 'started', name: 'Running', color: 'text-(--pd-status-running)' },
  { status: 'stopped', name: 'Off', color: 'text-(--pd-status-stopped)' },
  { status: 'error', name: 'Error', color: 'text-(--pd-status-terminated)' },
  { status: 'stopping', name: 'Stopping', color: 'text-(--pd-status-terminated)' },
  { status: 'starting', name: 'Starting', color: 'text-(--pd-status-starting)' },
  { status: 'not-installed', name: 'Not installed', color: 'text-(--pd-status-not-running)' },
  { status: 'installed', name: 'Installed but not ready', color: 'text-(--pd-status-not-running)' },
  { status: 'unknown', name: 'Unknown', color: 'text-(--pd-status-unknown)' },
])('status $status is named $name', ({ status, name, color }) => {
  render(ProviderConnectionStatus, { status });

  const statusName = screen.getByLabelText('Connection Status Name');
  expect(statusName).toHaveTextContent(name);
  expect(statusName).toHaveClass(color);
});

test('nothing is rendered without a status', () => {
  render(ProviderConnectionStatus, {});

  expect(screen.queryByLabelText('Connection Status Icon')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Connection Status Name')).not.toBeInTheDocument();
});
