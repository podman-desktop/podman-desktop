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

import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import { type TaskInfoUI, tasksInfo } from '/@/stores/tasks';

import StatusBarSeparator from './StatusBarSeparator.svelte';
import TaskIndicator from './TaskIndicator.svelte';

vi.mock(import('./StatusBarSeparator.svelte'));

function task(name: string, overrides: Partial<TaskInfoUI> = {}): TaskInfoUI {
  return {
    name,
    state: 'running',
    status: 'in-progress',
    started: 0,
    id: name,
    cancellable: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();

  // reset store
  tasksInfo.set([]);
});

test('should not be visible when no running tasks', () => {
  const { queryByRole } = render(TaskIndicator);
  const status = queryByRole('status');
  expect(status).toBeNull();
});

test('clicking on task should execute command to display the task manager', async () => {
  tasksInfo.set([task('Dummy Task')]);

  const { getByRole } = render(TaskIndicator);
  const button = getByRole('button', { name: 'Toggle Task Manager' });
  expect(button).toBeInTheDocument();

  await fireEvent.click(button);

  expect(window.executeCommand).toHaveBeenCalledWith('show-task-manager');
});

test('one task running should display it', async () => {
  tasksInfo.set([task('Dummy Task')]);

  const { getByRole } = render(TaskIndicator);
  const status = getByRole('status');
  expect(status).toBeInTheDocument();
  expect(status.textContent).toBe('Dummy Task');
});

test('multiple tasks running should display them', async () => {
  tasksInfo.set([task('Foo Task'), task('Bar Task')]);

  const { getByRole } = render(TaskIndicator);
  const status = getByRole('status');
  expect(status).toBeInTheDocument();
  expect(status.textContent).toBe('2 tasks running');
});

test('task with defined progress value should display it', async () => {
  tasksInfo.set([task('Dummy Task', { progress: 50 })]);

  const { getByText } = render(TaskIndicator);
  const span = getByText('50%');
  expect(span).toBeInTheDocument();
});

test('task with undefined progress value should show indeterminate progress', async () => {
  tasksInfo.set([task('Dummy Task', { progress: undefined })]);

  const { getByRole } = render(TaskIndicator);

  // expect the progress bar to have the indeterminate class
  const progressBar = getByRole('progressbar');
  expect(progressBar).toHaveClass('progress-bar-indeterminate');
});

test('cancellable task should display cancel button', async () => {
  const cancellableTask = task('Dummy Task', {
    cancellable: true,
    cancellationTokenSourceId: 1234,
  });

  tasksInfo.set([cancellableTask]);

  const { getByRole } = render(TaskIndicator);

  // expect the cancel button to be there
  const cancelButton = getByRole('button', { name: 'Cancel task Dummy Task' });
  expect(cancelButton).toBeInTheDocument();

  // click on the cancel button
  await fireEvent.click(cancelButton);

  // expect the cancel token to be called
  expect(window.cancelToken).toHaveBeenCalledWith(cancellableTask.cancellationTokenSourceId);
});

test('non cancellable task should not display cancel', async () => {
  tasksInfo.set([task('Dummy Task')]);

  render(TaskIndicator);

  // expect the cancel button not to be there
  const cancelButton = screen.queryByRole('button', { name: 'Cancel task Dummy Task' });
  expect(cancelButton).toBeNull();
});

test('if multiple tasks in progress, no cancel button is displayed', async () => {
  const cancellableTask1 = task('Dummy Task 1', {
    id: 'dummy-task1',
    cancellable: true,
    cancellationTokenSourceId: 1234,
  });
  const cancellableTask2 = task('Dummy Task 2', {
    id: 'dummy-task2',
    cancellable: true,
    cancellationTokenSourceId: 2345,
  });

  tasksInfo.set([cancellableTask1, cancellableTask2]);

  render(TaskIndicator);

  // expect no cancel button
  const allButtons = screen.queryAllByRole('button');
  const cancelButtons = allButtons.filter(button => button.ariaLabel?.startsWith('Cancel task'));
  expect(cancelButtons).toHaveLength(0);
});

test('a trailing separator is rendered after the indicator only when requested and something is running', async () => {
  tasksInfo.set([task('Dummy Task')]);

  render(TaskIndicator, { trailingSeparator: true });

  expect(StatusBarSeparator).toHaveBeenCalledOnce();
});

test('no trailing separator is rendered after the indicator when no task is running', async () => {
  render(TaskIndicator, { trailingSeparator: true });

  expect(StatusBarSeparator).not.toHaveBeenCalled();
});

test('no trailing separator is rendered when the caller does not ask for one', async () => {
  tasksInfo.set([task('Dummy Task')]);

  render(TaskIndicator);

  expect(StatusBarSeparator).not.toHaveBeenCalled();
});
