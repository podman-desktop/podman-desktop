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

import { beforeEach, expect, test, vi } from 'vitest';

import { withBulkConfirmation } from './BulkActions';

const OPTIONS = { title: 'Delete Things?', variant: 'delete' } as const;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockReturnValue(undefined);
});

test('expect callback to be called after confirmation when bulk confirmation is enabled', async () => {
  vi.mocked(window.getConfigurationValue).mockResolvedValue(true);
  vi.mocked(window.showMessageBox).mockResolvedValue({ response: 'Delete' });

  const callback = vi.fn();
  withBulkConfirmation(callback, 'delete 2 things', OPTIONS);

  await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());
  expect(window.getConfigurationValue).toHaveBeenCalledWith('userConfirmation.bulk');
  expect(window.showMessageBox).toHaveBeenCalledOnce();
});

test('expect callback not to be called when the confirmation is canceled', async () => {
  vi.mocked(window.getConfigurationValue).mockResolvedValue(true);
  vi.mocked(window.showMessageBox).mockResolvedValue({ response: 'Cancel' });

  const callback = vi.fn();
  withBulkConfirmation(callback, 'delete 2 things', OPTIONS);

  await vi.waitFor(() => expect(window.showMessageBox).toHaveBeenCalledOnce());
  expect(callback).not.toHaveBeenCalled();
});

test('expect callback not to be called when the confirmation dialog fails', async () => {
  const error = new Error('Dialog unavailable');
  vi.mocked(window.getConfigurationValue).mockResolvedValue(true);
  vi.mocked(window.showMessageBox).mockRejectedValue(error);

  const callback = vi.fn();
  withBulkConfirmation(callback, 'delete 2 things', OPTIONS);

  await vi.waitFor(() =>
    expect(console.error).toHaveBeenCalledWith('Confirmation dialog failed, not able to delete 2 things', error),
  );
  expect(callback).not.toHaveBeenCalled();
});

test('expect callback to be called without dialog when bulk confirmation is disabled', async () => {
  vi.mocked(window.getConfigurationValue).mockResolvedValue(false);

  const callback = vi.fn();
  withBulkConfirmation(callback, 'delete 2 things', OPTIONS);

  await vi.waitFor(() => expect(callback).toHaveBeenCalledOnce());
  expect(window.showMessageBox).not.toHaveBeenCalled();
});

test('expect callback not to be called and error to be logged when the preference cannot be read', async () => {
  const error = new Error('Configuration unavailable');
  vi.mocked(window.getConfigurationValue).mockRejectedValue(error);

  const callback = vi.fn();
  withBulkConfirmation(callback, 'delete 2 things', OPTIONS);

  await vi.waitFor(() =>
    expect(console.error).toHaveBeenCalledWith('Error getting configuration value userConfirmation.bulk', error),
  );
  expect(window.showMessageBox).not.toHaveBeenCalled();
  expect(callback).not.toHaveBeenCalled();
});
