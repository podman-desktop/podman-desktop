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

import type { StatusBarEntry } from '@desktop-framework/api';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import StatusBarItem from './StatusBarItem.svelte';

beforeEach(() => {
  vi.resetAllMocks();
});

test('expect dot not rendered', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    activeIconClass: '${podman}',
    highlight: false,
  };

  render(StatusBarItem, { entry: statusBarEntry });

  const dot = screen.queryByRole('status');
  expect(dot).toBeNull();
});

test('expect dot rendered', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    activeIconClass: '${podman}',
    highlight: true,
  };

  render(StatusBarItem, { entry: statusBarEntry });

  const dot = screen.getByRole('status');
  expect(dot).toBeInTheDocument();
});

test('expect an icon-only entry to be named by its tooltip', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    tooltip: 'Help',
    activeIconClass: 'fa fa-question-circle',
  };

  render(StatusBarItem, { entry: statusBarEntry });

  expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
});

test('expect a whitespace-only text to fall back to the tooltip as accessible name', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    text: ' ',
    tooltip: 'Help',
    activeIconClass: 'fa fa-question-circle',
  };

  render(StatusBarItem, { entry: statusBarEntry });

  expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
});

test('expect the entry text to be the accessible name when present', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    text: 'v1.31.0',
    tooltip: 'Using version v1.31.0',
  };

  render(StatusBarItem, { entry: statusBarEntry });

  expect(screen.getByRole('button', { name: 'v1.31.0' })).toBeInTheDocument();
});

test('expect click on the item to execute its command', async () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    activeIconClass: '${podman}',
    command: 'my.command',
    commandArgs: ['arg1', 'arg2'],
  };

  render(StatusBarItem, { entry: statusBarEntry });

  const item = screen.getByRole('button');
  await userEvent.click(item);

  expect(window.executeStatusBarEntryCommand).toHaveBeenCalledWith('my.command', ['arg1', 'arg2']);
});

test('expect disabled entry to be rendered with reduced opacity', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: false,
    text: 'disabled',
  };

  render(StatusBarItem, { entry: statusBarEntry });

  expect(screen.getByRole('button')).toHaveClass('opacity-25');
});

test('expect no hover background but a focus-visible outline', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    text: 'item',
  };

  render(StatusBarItem, { entry: statusBarEntry });

  const button = screen.getByRole('button');
  expect(button.className).not.toContain('hover:bg');
  expect(button.className).toContain('focus-visible:outline');
});

test('expect icon to be constrained to w-4', () => {
  const statusBarEntry: StatusBarEntry = {
    enabled: true,
    activeIconClass: 'fa fa-question-circle',
    tooltip: 'Help',
  };

  const { container } = render(StatusBarItem, { entry: statusBarEntry });

  const icon = container.querySelector('.w-4');
  expect(icon).toBeInTheDocument();
  // 16px container with a 14px glyph (theme maps text-lg to 14px)
  expect(icon).toHaveClass('h-4');
  expect(icon).toHaveClass('text-lg');
});
