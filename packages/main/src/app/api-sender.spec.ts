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

import type { BrowserWindow, WebContents } from 'electron';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ApiSender } from './api-sender.js';

class TestApiSender extends ApiSender {
  whenReady(): Promise<void> {
    return this.ready;
  }
}

let mainWindowDeferred: PromiseWithResolvers<BrowserWindow>;
let extensionSystemReady: PromiseWithResolvers<void>;
let webContents: WebContents;
let apiSender: TestApiSender;

beforeEach(() => {
  vi.resetAllMocks();
  mainWindowDeferred = Promise.withResolvers<BrowserWindow>();
  extensionSystemReady = Promise.withResolvers<void>();
  webContents = { send: vi.fn(), isDestroyed: vi.fn().mockReturnValue(false) } as unknown as WebContents;
  apiSender = new TestApiSender(mainWindowDeferred, extensionSystemReady);
});

async function ready(): Promise<void> {
  mainWindowDeferred.resolve({ webContents } as unknown as BrowserWindow);
  extensionSystemReady.resolve();
  await apiSender.whenReady();
}

describe('queue', () => {
  test('should queue the events while only the main window is loaded', async () => {
    mainWindowDeferred.resolve({ webContents } as unknown as BrowserWindow);
    await mainWindowDeferred.promise;

    apiSender.send('foo', 'hello-world');

    expect(webContents.send).not.toHaveBeenCalled();
  });

  test('should queue the events while only the extension system is ready', async () => {
    extensionSystemReady.resolve();
    await extensionSystemReady.promise;

    apiSender.send('foo', 'hello-world');

    expect(webContents.send).not.toHaveBeenCalled();
  });

  test('should flush the queued events in order once both are ready', async () => {
    apiSender.send('foo', 'first');
    apiSender.send('bar', 'second');

    await ready();

    expect(vi.mocked(webContents.send).mock.calls).toEqual([
      ['api-sender', 'foo', 'first'],
      ['api-sender', 'bar', 'second'],
    ]);
  });

  test('should send directly once both are ready', async () => {
    await ready();

    apiSender.send('foo', 'hello-world');

    expect(webContents.send).toHaveBeenCalledWith('api-sender', 'foo', 'hello-world');
  });

  test('should drop the queued events when the window has been destroyed while they were queued', async () => {
    apiSender.send('foo', 'hello-world');
    vi.mocked(webContents.isDestroyed).mockReturnValue(true);

    await ready();

    expect(webContents.send).not.toHaveBeenCalled();

    // and the events are not kept around to be flushed again later
    vi.mocked(webContents.isDestroyed).mockReturnValue(false);
    apiSender.send('bar', 'hello-again');
    expect(webContents.send).toHaveBeenCalledTimes(1);
    expect(webContents.send).toHaveBeenCalledWith('api-sender', 'bar', 'hello-again');
  });

  test('should not send to a destroyed window', async () => {
    await ready();
    vi.mocked(webContents.isDestroyed).mockReturnValue(true);

    apiSender.send('foo', 'hello-world');

    expect(webContents.send).not.toHaveBeenCalled();
  });
});

describe('receive', () => {
  test('should notify the local receivers even before being ready', () => {
    const listener = vi.fn();
    apiSender.receive('foo', listener);

    apiSender.send('foo', 'hello-world');

    expect(listener).toHaveBeenCalledWith('hello-world');
  });

  test('should stop notifying a disposed receiver', () => {
    const listener = vi.fn();
    apiSender.receive('foo', listener).dispose();

    apiSender.send('foo', 'hello-world');

    expect(listener).not.toHaveBeenCalled();
  });
});
