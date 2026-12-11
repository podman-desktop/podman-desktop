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

import type { StatusBarEntryDescriptor } from '@desktop-framework/api';
import { ExperimentalTasksSettings } from '@desktop-framework/api';
import { render } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import Providers from '/@/lib/statusbar-themed/Providers.svelte';
import StatusBar from '/@/lib/statusbar-themed/StatusBar.svelte';
import StatusBarSeparator from '/@/lib/statusbar-themed/StatusBarSeparator.svelte';
import { statusBarEntries } from '/@/stores/statusbar';
import { tasksInfo } from '/@/stores/tasks';

// mock providers component
vi.mock(import('/@/lib/statusbar-themed/Providers.svelte'));
// mock the separator so it can be counted
vi.mock(import('/@/lib/statusbar-themed/StatusBarSeparator.svelte'));

function entry(priority: number, alignLeft: boolean, text: string): StatusBarEntryDescriptor {
  return { priority, alignLeft, entry: { enabled: true, text } };
}

beforeEach(() => {
  vi.resetAllMocks();

  // reset stores
  statusBarEntries.set([]);
  tasksInfo.set([
    {
      name: 'Dummy Task',
      state: 'running',
      status: 'in-progress',
      started: 0,
      id: 'dummy-task',
      cancellable: false,
    },
  ]);
});

test('onMount should call isExperimentalConfigurationEnabled', async () => {
  render(StatusBar);

  await vi.waitFor(() => expect(window.isExperimentalConfigurationEnabled).toHaveBeenCalledTimes(1));

  expect(window.isExperimentalConfigurationEnabled).toHaveBeenNthCalledWith(
    1,
    `${ExperimentalTasksSettings.SectionName}.${ExperimentalTasksSettings.StatusBar}`,
  );
});

test('tasks should be visible when isExperimentalConfigurationEnabled is true', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(true);

  const { getByRole } = render(StatusBar);

  await vi.waitFor(() => {
    const status = getByRole('status');
    expect(status).toBeInTheDocument();
    expect(status.textContent).toBe('Dummy Task');
  });
});

test('tasks should not be visible when isExperimentalConfigurationEnabled is false', () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);

  const { queryByRole } = render(StatusBar);
  const status = queryByRole('status');
  expect(status).toBeNull();
});

test('providers are always rendered', async () => {
  render(StatusBar);

  await vi.waitFor(() => {
    expect(Providers).toHaveBeenCalled();
  });
});

test('statusbar renders as a labelled status bar region', () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);

  const { getByRole } = render(StatusBar);

  const statusBar = getByRole('contentinfo');
  expect(statusBar).toBeInTheDocument();
  expect(statusBar).toHaveAttribute('aria-label', 'Status Bar');
});

test('statusbar does not force a dark theme', () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);

  const { getByRole } = render(StatusBar);

  const statusBar = getByRole('contentinfo');
  expect(statusBar).not.toHaveAttribute('data-pd-force-theme');
});

test('statusbar does not render hover backgrounds', () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);

  const { container } = render(StatusBar);

  expect(container.innerHTML).not.toContain('hover:bg');
});

test('statusbar renders left and right entries', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);
  statusBarEntries.set([entry(1, true, 'Left item'), entry(1, false, 'Right item')]);

  const { getByText } = render(StatusBar);

  await vi.waitFor(() => {
    expect(getByText('Left item')).toBeInTheDocument();
    expect(getByText('Right item')).toBeInTheDocument();
  });
});

test('the end section renders the highest priority entry closest to the window edge', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);
  statusBarEntries.set([entry(-1, false, 'Help'), entry(0, false, 'Version')]);

  const { findAllByRole } = render(StatusBar);

  const buttons = await findAllByRole('button');
  // 'Version' has the higher priority, so it is rendered after 'Help' in the end section
  expect(buttons.map(button => button.textContent?.trim())).toEqual(['Version', 'Help']);
});

test('a separator is rendered between entries but never at the edge of a section', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);
  statusBarEntries.set([
    entry(1, true, 'Left one'),
    entry(2, true, 'Left two'),
    entry(1, false, 'Right one'),
    entry(2, false, 'Right two'),
    entry(3, false, 'Right three'),
  ]);

  render(StatusBar);

  // two left entries -> one separator, three right entries -> two separators
  await vi.waitFor(() => expect(StatusBarSeparator).toHaveBeenCalledTimes(3));
});

test('a single entry in a section renders no separator', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);
  statusBarEntries.set([entry(1, true, 'Left one'), entry(1, false, 'Right one')]);

  const { findByText } = render(StatusBar);

  await findByText('Left one');
  expect(StatusBarSeparator).not.toHaveBeenCalled();
});

test('the providers block is asked for a trailing separator only when entries follow it', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);
  statusBarEntries.set([entry(1, true, 'Left one')]);

  render(StatusBar);

  await vi.waitFor(() =>
    expect(Providers).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ trailingSeparator: true })),
  );
});

test('the providers block gets no trailing separator when the start section has no entries', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(false);

  render(StatusBar);

  await vi.waitFor(() =>
    expect(Providers).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ trailingSeparator: false })),
  );
});

test('the task indicator renders a separator between itself and the entries that follow it', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(true);
  statusBarEntries.set([entry(1, false, 'Right one')]);

  const { findByText } = render(StatusBar);

  await findByText('Right one');
  // the single entry draws none itself, so the only separator is the indicator's trailing one
  await vi.waitFor(() => expect(StatusBarSeparator).toHaveBeenCalledTimes(1));
});

test('the task indicator renders no separator when it is the only item of the section', async () => {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockResolvedValue(true);

  const { findByRole } = render(StatusBar);

  await findByRole('button', { name: 'Toggle Task Manager' });
  expect(StatusBarSeparator).not.toHaveBeenCalled();
});
