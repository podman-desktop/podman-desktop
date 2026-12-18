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

import { ExtensionSystemIpc } from '/@/app/extension-system-ipc.js';
import type { IpcMainEvents } from '/@/app/ipc-main-events.js';

const ipcMainEvents = { handle: vi.fn() } as unknown as IpcMainEvents;

let extensionSystemReady: PromiseWithResolvers<void>;
let extensionsStarted: PromiseWithResolvers<void>;

function getHandler(channel: string): () => Promise<void> {
  const call = vi.mocked(ipcMainEvents.handle).mock.calls.find(([name]) => name === channel);
  if (!call) throw new Error(`no handler registered for ${channel}`);
  return call[1] as () => Promise<void>;
}

beforeEach(() => {
  vi.resetAllMocks();
  extensionSystemReady = Promise.withResolvers<void>();
  extensionsStarted = Promise.withResolvers<void>();
  new ExtensionSystemIpc(ipcMainEvents, extensionSystemReady, extensionsStarted).init();
});

test('should register both handlers', () => {
  expect(ipcMainEvents.handle).toHaveBeenCalledWith('extension-system:whenReady', expect.any(Function));
  expect(ipcMainEvents.handle).toHaveBeenCalledWith('extension-system:whenExtensionsStarted', expect.any(Function));
});

test('whenReady should only settle once the extension system is ready', async () => {
  const onSettled = vi.fn();
  getHandler('extension-system:whenReady')().then(onSettled, onSettled);

  await Promise.resolve();
  expect(onSettled).not.toHaveBeenCalled();

  extensionSystemReady.resolve();
  await vi.waitFor(() => expect(onSettled).toHaveBeenCalled());
});

test('whenExtensionsStarted should only settle once the extensions are started', async () => {
  const onSettled = vi.fn();
  getHandler('extension-system:whenExtensionsStarted')().then(onSettled, onSettled);

  extensionSystemReady.resolve();
  await Promise.resolve();
  expect(onSettled).not.toHaveBeenCalled();

  extensionsStarted.resolve();
  await vi.waitFor(() => expect(onSettled).toHaveBeenCalled());
});
