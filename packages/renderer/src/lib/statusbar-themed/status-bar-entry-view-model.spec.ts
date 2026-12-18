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

import type { StatusBarEntry } from '@desktop-framework/api';
import { beforeEach, expect, test, vi } from 'vitest';

import { StatusBarEntryViewModel } from './status-bar-entry-view-model';

beforeEach(() => {
  vi.resetAllMocks();
});

test.each([
  {
    activeIconClass: 'fas fa-podman',
    expectedIcon: 'fas fa-podman',
    description: 'check iconClass with font awesome icons',
  },
  {
    activeIconClass: '${podman}',
    expectedIcon: 'podman-desktop-icon-podman',
    description: 'check iconClass with custom icon name',
  },
  {
    activeIconClass: 'fas fa-sync~spin',
    expectedIcon: 'fas fa-sync animate-spin',
    description: 'check iconClass with font awesome icons and spinning',
  },
])('$description', ({ activeIconClass, expectedIcon }) => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    activeIconClass,
  });

  expect(viewModel.iconClass()).toBe(expectedIcon);
});

test('expect inactive icon class to be used when the entry is disabled', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: false,
    id: 'entry',
    activeIconClass: 'fa fa-on',
    inactiveIconClass: 'fa fa-off',
  });

  expect(viewModel.iconClass()).toBe('fa fa-off');
});

test('expect active icon class to be ignored when no class is defined', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    activeIconClass: '   ',
  });

  expect(viewModel.iconClass()).toBeUndefined();
});

test('expect opacity-100 when enabled and opacity-25 when disabled', () => {
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry' }).enabledOpacity()).toBe('opacity-100');
  expect(new StatusBarEntryViewModel({ enabled: false, id: 'entry' }).enabledOpacity()).toBe('opacity-25');
});

test('expect accessible name to prefer the entry text', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    text: 'v1.31.0',
    tooltip: 'Using version v1.31.0',
  });

  expect(viewModel.accessibleName()).toBe('v1.31.0');
});

test('expect accessible name to fall back to the tooltip for icon-only entries', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    tooltip: 'Help',
  });

  expect(viewModel.accessibleName()).toBe('Help');
});

test('expect accessible name to be undefined when there is neither text nor tooltip', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
  });

  expect(viewModel.accessibleName()).toBeUndefined();
});

test('expect whitespace-only text to fall back to the tooltip', () => {
  const viewModel = new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    text: ' ',
    tooltip: 'Help',
  });

  expect(viewModel.accessibleName()).toBe('Help');
});

test('expect tooltipText to return empty string when no tooltip is set', () => {
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry' }).tooltipText()).toBe('');
});

test('expect hasCommand only for enabled entries with a string command', () => {
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry', command: 'a.b' }).hasCommand()).toBe(true);
  expect(new StatusBarEntryViewModel({ enabled: false, id: 'entry', command: 'a.b' }).hasCommand()).toBe(false);
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry' }).hasCommand()).toBe(false);
});

test('expect hover classes only with a command', () => {
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry', command: 'a.b' }).hoverClasses()).toBe(
    'hover:bg-[var(--pd-statusbar-hover-bg)] hover:cursor-pointer',
  );
  expect(new StatusBarEntryViewModel({ enabled: true, id: 'entry' }).hoverClasses()).toBe('');
});

test('expect executeCommand to not call anything when no command is set', async () => {
  const viewModel = new StatusBarEntryViewModel({ enabled: true, id: 'entry' });

  await viewModel.executeCommand();

  expect(window.executeStatusBarEntryCommand).not.toHaveBeenCalled();
});

test('expect click command to receive plain args, not proxies', async () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    id: 'entry',
    command: 'my.command',
    commandArgs: ['arg1', 'arg2'],
  };

  await new StatusBarEntryViewModel(statusBarEntry).executeCommand();

  expect(window.executeStatusBarEntryCommand).toHaveBeenCalledWith('my.command', ['arg1', 'arg2']);
});

test('expect proxy args to be serialized to plain values', async () => {
  const obj1 = {
    toJSON(): string {
      return 'arg1';
    },
  };
  const obj2 = {
    toJSON(): string {
      return 'arg2';
    },
  };

  await new StatusBarEntryViewModel({
    enabled: true,
    id: 'entry',
    command: 'my.command',
    commandArgs: [obj1, obj2],
  }).executeCommand();

  expect(window.executeStatusBarEntryCommand).toHaveBeenCalledWith('my.command', ['arg1', 'arg2']);
});
