/**********************************************************************
 * Copyright (C) 2024-2026 Red Hat, Inc.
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

import {
  ExperimentalTasksSettings,
  STATUSBAR_REDESIGN_CONFIGURATION_KEY,
  SYSTEM_OVERVIEW_POPOVER,
} from '@desktop-framework/api';
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import Providers from '/@/lib/statusbar/Providers.svelte';
import StatusBar from '/@/lib/statusbar/StatusBar.svelte';
import StatusBarThemed from '/@/lib/statusbar-themed/StatusBar.svelte';
import { isHighContrast } from '/@/stores/appearance';
import { onDidChangeConfiguration } from '/@/stores/configurationProperties';
import { statusBarEntries } from '/@/stores/statusbar';
import { tasksInfo } from '/@/stores/tasks';

// mock providers component
vi.mock(import('./Providers.svelte'));
// mock the redesigned status bar
vi.mock(import('/@/lib/statusbar-themed/StatusBar.svelte'));
vi.mock(import('./PopoverItem.svelte'));

const TASKS_KEY = `${ExperimentalTasksSettings.SectionName}.${ExperimentalTasksSettings.StatusBar}`;

function mockExperimentalConfiguration({
  redesign = false,
  tasks = false,
}: {
  redesign?: boolean;
  tasks?: boolean;
}): void {
  vi.mocked(window.isExperimentalConfigurationEnabled).mockImplementation(async (key?: string) =>
    key === STATUSBAR_REDESIGN_CONFIGURATION_KEY ? redesign : tasks,
  );
}

function fireConfigurationChange(value: unknown): void {
  onDidChangeConfiguration.dispatchEvent(
    new CustomEvent(STATUSBAR_REDESIGN_CONFIGURATION_KEY, {
      detail: { key: STATUSBAR_REDESIGN_CONFIGURATION_KEY, value },
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  mockExperimentalConfiguration({});

  // reset stores
  statusBarEntries.set([]);
  isHighContrast.set(false);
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

test('onMount should call isExperimentalConfigurationEnabled twice', async () => {
  render(StatusBar);

  await vi.waitFor(() => expect(window.isExperimentalConfigurationEnabled).toHaveBeenCalledTimes(2));

  expect(window.isExperimentalConfigurationEnabled).toHaveBeenNthCalledWith(1, STATUSBAR_REDESIGN_CONFIGURATION_KEY);
  expect(window.isExperimentalConfigurationEnabled).toHaveBeenNthCalledWith(2, TASKS_KEY);
});

test('tasks should be visible when isExperimentalConfigurationEnabled is true', async () => {
  mockExperimentalConfiguration({ tasks: true });

  const { getByRole } = render(StatusBar);

  await vi.waitFor(() => {
    const status = getByRole('status');
    expect(status).toBeInTheDocument();
    expect(status.textContent).toBe('Dummy Task');
  });
});

test('tasks should not be visible when isExperimentalConfigurationEnabled is false', () => {
  mockExperimentalConfiguration({ tasks: false });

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

test('statusbar has data-pd-force-theme set to dark in non-hc mode', async () => {
  isHighContrast.set(false);

  const { getByRole } = render(StatusBar);

  const statusBar = getByRole('contentinfo');
  expect(statusBar).toHaveAttribute('data-pd-force-theme', 'dark');
});

test('statusbar has data-pd-force-theme set to hc-dark in high-contrast mode', async () => {
  isHighContrast.set(true);

  const { getByRole } = render(StatusBar);

  const statusBar = getByRole('contentinfo');
  expect(statusBar).toHaveAttribute('data-pd-force-theme', 'hc-dark');
});

test('themed status bar is rendered when the redesign flag is enabled', async () => {
  mockExperimentalConfiguration({ redesign: true });

  render(StatusBar);

  await vi.waitFor(() => {
    expect(StatusBarThemed).toHaveBeenCalled();
  });
});

test('legacy status bar is rendered when the redesign flag is disabled', async () => {
  mockExperimentalConfiguration({ redesign: false });

  render(StatusBar);

  await vi.waitFor(() => {
    expect(Providers).toHaveBeenCalled();
    expect(StatusBarThemed).not.toHaveBeenCalled();
  });
});

test('themed status bar is swapped in live when the redesign flag is enabled at runtime', async () => {
  mockExperimentalConfiguration({ redesign: false });

  render(StatusBar);

  await vi.waitFor(() => {
    expect(Providers).toHaveBeenCalled();
  });

  fireConfigurationChange({});
  // the swap can only be observed with a synchronous flush; waitFor/tick don't see it
  flushSync();

  await vi.waitFor(() => {
    expect(StatusBarThemed).toHaveBeenCalled();
  });
});

test('legacy status bar is swapped in live when the redesign flag is disabled at runtime', async () => {
  mockExperimentalConfiguration({ redesign: true });

  render(StatusBar);

  await vi.waitFor(() => {
    expect(StatusBarThemed).toHaveBeenCalled();
  });

  fireConfigurationChange(false);
  // the swap can only be observed with a synchronous flush; waitFor/tick don't see it
  flushSync();

  await vi.waitFor(() => {
    expect(Providers).toHaveBeenCalled();
  });
});

test('the system overview entry is rendered by the popover item instead of a plain status bar item', () => {
  statusBarEntries.set([
    {
      alignLeft: false,
      priority: 0,
      entry: {
        id: 'system-overview',
        text: 'System overview text',
        enabled: true,
        command: SYSTEM_OVERVIEW_POPOVER.TOGGLE_COMMAND,
      },
    },
    { alignLeft: false, priority: 1, entry: { id: 'plain', text: 'Plain entry', enabled: true } },
  ]);

  const { queryByText, getByText } = render(StatusBar);

  getByText('Plain entry');
  expect(queryByText('System overview text')).not.toBeInTheDocument();
});
