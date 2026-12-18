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
import type { ApiSenderType } from '@desktop-framework/api/api-sender';
import type { IpcMainInvokeEvent } from 'electron';
import { beforeEach, expect, test, vi } from 'vitest';

import type { IPCHandle } from '/@/plugin/api.js';

import { ExternalLinkDialog } from './external-link-dialog.js';

const apiSender = { send: vi.fn() } as unknown as ApiSenderType;
const ipcHandle = vi.fn<IPCHandle>();

beforeEach(() => {
  vi.resetAllMocks();
});

test.each([true, false])('sends the url to the renderer and resolves with the answer %s', async open => {
  const dialog = new ExternalLinkDialog(ipcHandle, apiSender);

  const result = dialog.confirm('https://example.org');

  expect(apiSender.send).toHaveBeenCalledWith('showExternalLinkDialog:open', { id: 1, url: 'https://example.org' });
  dialog.onDidSelect(1, open);
  await expect(result).resolves.toBe(open);
});

test('matches each answer to its own request', async () => {
  const dialog = new ExternalLinkDialog(ipcHandle, apiSender);

  const first = dialog.confirm('https://first.example.org');
  const second = dialog.confirm('https://second.example.org');
  dialog.onDidSelect(2, true);
  dialog.onDidSelect(1, false);

  await expect(first).resolves.toBeFalsy();
  await expect(second).resolves.toBeTruthy();
});

test('ignores an answer for an unknown request', () => {
  const dialog = new ExternalLinkDialog(ipcHandle, apiSender);

  expect(() => dialog.onDidSelect(42, true)).not.toThrow();
});

test('resolves with the answer received over IPC', async () => {
  const dialog = new ExternalLinkDialog(ipcHandle, apiSender);
  dialog.init();

  expect(ipcHandle).toHaveBeenCalledWith('externalLinkDialog:onSelect', expect.any(Function));
  const listener = vi.mocked(ipcHandle).mock.calls[0]?.[1];
  const result = dialog.confirm('https://example.org');
  await listener?.({} as IpcMainInvokeEvent, 1, true);

  await expect(result).resolves.toBeTruthy();
});
