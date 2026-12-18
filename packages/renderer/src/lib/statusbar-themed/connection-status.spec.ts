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

import { describe, expect, test } from 'vitest';

import { ConnectionStatusDisplay } from './connection-status';

describe('ConnectionStatusDisplay', () => {
  test.each([
    {
      status: 'ready',
      display: { name: 'Running', color: 'text-[var(--pd-status-running)]', icon: 'fa-regular fa-circle-check' },
    },
    {
      status: 'started',
      display: { name: 'Running', color: 'text-[var(--pd-status-running)]', icon: 'fa-regular fa-circle-check' },
    },
    {
      status: 'stopped',
      display: { name: 'Off', color: 'text-[var(--pd-status-stopped)]', icon: 'fa-regular fa-circle-dot' },
    },
    { status: 'configured', display: { name: 'Off', color: 'text-[var(--pd-status-stopped)]' } },
    {
      status: 'error',
      display: { name: 'Error', color: 'text-[var(--pd-status-terminated)]', icon: 'fa-regular fa-circle-xmark' },
    },
    { status: 'starting', display: { name: 'Starting', color: 'text-[var(--pd-status-starting)]', spinner: true } },
    { status: 'stopping', display: { name: 'Stopping', color: 'text-[var(--pd-status-terminated)]', spinner: true } },
    {
      status: 'not-installed',
      display: {
        name: 'Not installed',
        color: 'text-[var(--pd-status-not-running)]',
        icon: 'fa fa-exclamation-triangle',
      },
    },
    {
      status: 'installed',
      display: { name: 'Installed but not ready', color: 'text-[var(--pd-status-not-running)]' },
    },
    {
      status: 'configuring',
      display: { name: 'Configuring', color: 'text-[var(--pd-status-not-running)]' },
    },
    {
      status: 'unknown',
      display: {
        name: 'Unknown',
        color: 'text-[var(--pd-status-unknown)]',
        icon: 'fa-regular fa-circle-question',
      },
    },
  ])('status $status', ({ status, display }) => {
    expect(ConnectionStatusDisplay.of(status)).toEqual(display);
  });

  test('instances are interned', () => {
    expect(ConnectionStatusDisplay.of('ready')).toBe(ConnectionStatusDisplay.of('ready'));
    expect(ConnectionStatusDisplay.of('bogus')).toBe(ConnectionStatusDisplay.of('unknown'));
  });

  test('unrecognized status gets the unknown display', () => {
    expect(ConnectionStatusDisplay.of('bogus')).toEqual({
      name: 'Unknown',
      color: 'text-[var(--pd-status-unknown)]',
      icon: 'fa-regular fa-circle-question',
    });
  });
});
