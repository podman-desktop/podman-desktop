/**********************************************************************
 * Copyright (C) 2023-2025 Red Hat, Inc.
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

import { EventEmitter, getEventListeners } from 'node:events';

import type { DropdownType, IconButtonType, MessageBoxOptions } from '@desktop-framework/api';
import { ApiSenderType } from '@desktop-framework/api/api-sender';
import type { IpcMainInvokeEvent } from 'electron';
import { BrowserWindow } from 'electron';
import { Container } from 'inversify';
import { assert, beforeEach, describe, expect, test, vi } from 'vitest';

import { IPCHandle, MainWindowDeferred } from '/@/plugin/api.js';

import { MessageBox } from './message-box.js';

test('Should return first item if button clicked is the first', async () => {
  const messageBox = new MessageBox({} as ApiSenderType);
  vi.spyOn(messageBox, 'showMessageBox').mockResolvedValue({
    response: 'ok',
  });
  const result = await messageBox.showDialog('info', 'title', 'message', ['ok', 'cancel']);
  expect(result).toBe('ok');
});

test('Should return second item if button clicked is the second', async () => {
  const messageBox = new MessageBox({} as ApiSenderType);
  vi.spyOn(messageBox, 'showMessageBox').mockResolvedValue({
    response: 'cancel',
  });
  const result = await messageBox.showDialog('info', 'title', 'message', ['ok', 'cancel']);
  expect(result).toBe('cancel');
});

test('Should return option one if dropdown clicked is the first', async () => {
  const messageBox = new MessageBox({} as ApiSenderType);
  vi.spyOn(messageBox, 'showMessageBox').mockResolvedValue({
    response: 'dropdown',
    dropdownIndex: 1,
  });

  const dropdown: DropdownType = {
    heading: 'dropdown',
    buttons: ['Monday', 'Tuesday', 'Wednesday'],
    type: 'dropdownButton',
  };

  const result = await messageBox.showDialog('info', 'title', 'message', [dropdown, 'ok']);
  expect(result).toBe('Tuesday');
});

test('Should return option one if dropdown clicked is the second', async () => {
  const messageBox = new MessageBox({} as ApiSenderType);
  vi.spyOn(messageBox, 'showMessageBox').mockResolvedValue({
    response: 'dropdown',
    dropdownIndex: 0,
  });

  const dropdown: DropdownType = {
    heading: 'dropdown',
    buttons: ['Monday', 'Tuesday', 'Wednesday'],
    type: 'dropdownButton',
  };

  const result = await messageBox.showDialog('info', 'title', 'message', ['ok', dropdown]);
  expect(result).toBe('Monday');
});

describe('showMessageBox + onDidSelectButton integration', () => {
  function createMessageBox(): { messageBox: MessageBox; getLastId: () => number } {
    const apiSender = { send: vi.fn() } as unknown as ApiSenderType;
    const messageBox = new MessageBox(apiSender);
    return {
      messageBox,
      getLastId: () => (vi.mocked(apiSender.send).mock.calls.at(-1)?.[1] as Record<string, unknown>)?.['id'] as number,
    };
  }

  test('should resolve with string button label when string button is selected', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK', 'Cancel'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 0);
    const result = await promise;
    expect(result.response).toBe('OK');
  });

  test('should resolve with second string button label', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK', 'Cancel'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 1);
    const result = await promise;
    expect(result.response).toBe('Cancel');
  });

  test('should resolve with dropdown heading when dropdown button is selected', async () => {
    const dropdown: DropdownType = {
      heading: 'Choose day',
      buttons: ['Mon', 'Tue'],
      type: 'dropdownButton',
    };
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK', dropdown],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 1, 0);
    const result = await promise;
    expect(result.response).toBe('Choose day');
    expect(result.dropdownIndex).toBe(0);
  });

  test('should resolve with icon button label when icon button is selected', async () => {
    const iconButton: IconButtonType = {
      label: 'Delete',
      icon: 'trash-icon',
      type: 'iconButton',
    };
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: [iconButton, 'Cancel'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 0);
    const result = await promise;
    expect(result.response).toBe('Delete');
  });

  test('should resolve with undefined response when selectedIndex is undefined', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId());
    const result = await promise;
    expect(result.response).toBeUndefined();
  });

  test('should resolve with undefined response when selectedIndex is out of bounds', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 5);
    const result = await promise;
    expect(result.response).toBeUndefined();
  });

  test('should resolve with undefined response when selectedIndex is negative', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK'],
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), -1);
    const result = await promise;
    expect(result.response).toBeUndefined();
  });

  test('should not throw when callback id is unknown', async () => {
    const { messageBox } = createMessageBox();
    await expect(messageBox.onDidSelectButton(9999, 0)).resolves.toBeUndefined();
  });

  test('should remove callback after resolving', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      buttons: ['OK'],
      type: 'info',
    });
    const id = getLastId();
    await messageBox.onDidSelectButton(id, 0);
    await promise;
    await expect(messageBox.onDidSelectButton(id, 0)).resolves.toBeUndefined();
  });

  test('should store buttons from options and default to empty array', async () => {
    const { messageBox, getLastId } = createMessageBox();
    const promise = messageBox.showMessageBox({
      title: 'Test',
      message: 'msg',
      type: 'info',
    });
    await messageBox.onDidSelectButton(getLastId(), 0);
    const result = await promise;
    expect(result.response).toBeUndefined();
  });
});

describe('showDialog without mocking showMessageBox', () => {
  test('should return dropdown sub-button when dropdown is selected with dropdownIndex', async () => {
    const apiSender = { send: vi.fn() } as unknown as ApiSenderType;
    const messageBox = new MessageBox(apiSender);

    const dropdown: DropdownType = {
      heading: 'Options',
      buttons: ['Alpha', 'Beta', 'Gamma'],
      type: 'dropdownButton',
    };

    const promise = messageBox.showDialog('info', 'title', 'message', [dropdown, 'cancel']);

    const id = (vi.mocked(apiSender.send).mock.calls[0]?.[1] as Record<string, unknown>)?.['id'] as number;
    await messageBox.onDidSelectButton(id, 0, 1);

    const result = await promise;
    expect(result).toBe('Beta');
  });

  test('should return response string directly when no dropdownIndex', async () => {
    const apiSender = { send: vi.fn() } as unknown as ApiSenderType;
    const messageBox = new MessageBox(apiSender);

    const promise = messageBox.showDialog('info', 'title', 'message', ['ok', 'cancel']);

    const id = (vi.mocked(apiSender.send).mock.calls[0]?.[1] as Record<string, unknown>)?.['id'] as number;
    await messageBox.onDidSelectButton(id, 1);

    const result = await promise;
    expect(result).toBe('cancel');
  });
});

describe('renderer readiness', () => {
  const pendingMarker = Symbol('pending');
  const options: MessageBoxOptions = { title: 'Title', message: 'Message', buttons: ['ok'], type: 'info' };

  const send = vi.fn<ApiSenderType['send']>();
  const ipcHandle = vi.fn<IPCHandle>();
  const mockedConsoleError = vi.fn<typeof console.error>();

  let mainWindowDeferred: PromiseWithResolvers<BrowserWindow>;
  let webContents: EventEmitter;
  let messageBox: MessageBox;

  const report = (ready: boolean, frameAlive = true): void => {
    const call = ipcHandle.mock.calls.find(([channel]) => channel === 'showMessageBox:setReady');
    assert(call, 'showMessageBox:setReady is not registered');
    const sender = Object.assign(new BrowserWindow().webContents, { mainFrame: {} });
    const event: IpcMainInvokeEvent = {
      frameId: 0,
      processId: 0,
      sender,
      senderFrame: frameAlive ? sender.mainFrame : null,
      type: 'frame',
      defaultPrevented: false,
      preventDefault: vi.fn(),
    };
    call[1](event, ready);
  };

  const windowReady = async (): Promise<void> => {
    mainWindowDeferred.resolve(Object.assign(new BrowserWindow(), { webContents }));
    await mainWindowDeferred.promise;
  };

  const isPending = async <T>(promise: Promise<T>): Promise<boolean> => {
    await Array.from({ length: 10 }).reduce<Promise<void>>(chain => chain.then(() => undefined), Promise.resolve());
    return (await Promise.race([promise, Promise.resolve(pendingMarker)])) === pendingMarker;
  };

  beforeEach(() => {
    vi.resetAllMocks();
    console.error = mockedConsoleError;
    mainWindowDeferred = Promise.withResolvers<BrowserWindow>();
    webContents = new EventEmitter();

    const container = new Container();
    container.bind(ApiSenderType).toConstantValue({ send });
    container.bind(IPCHandle).toConstantValue(ipcHandle);
    container.bind(MainWindowDeferred).toConstantValue(mainWindowDeferred);
    container.bind(MessageBox).toSelf().inSingletonScope();
    messageBox = container.get(MessageBox);
  });

  test('registers the readiness listener when resolved', async () => {
    const waiting = messageBox.whenRendererReady(new AbortController().signal);

    expect(ipcHandle).toHaveBeenCalledWith('showMessageBox:setReady', expect.any(Function));
    report(true);

    await expect(waiting).resolves.toBeUndefined();
  });

  test('waits until the renderer listens', async () => {
    const waiting = messageBox.whenRendererReady(new AbortController().signal);

    expect(await isPending(waiting)).toBe(true);
    report(true);

    await expect(waiting).resolves.toBeUndefined();
  });

  test('resolves at once when the renderer already listens', async () => {
    report(true);

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(false);
    await expect(waiting).resolves.toBeUndefined();
  });

  test.each([true, false])(
    'rejects with the reason of an already aborted signal, renderer listening: %s',
    async listening => {
      const reason = new Error('stopped');
      const controller = new AbortController();
      controller.abort(reason);
      if (listening) {
        report(true);
      }

      await expect(messageBox.whenRendererReady(controller.signal)).rejects.toBe(reason);
    },
  );

  test('rejects with the reason when the signal aborts while waiting, and later reports still resolve others', async () => {
    const reason = new Error('stopped');
    const aborted = new AbortController();
    const waitingAborted = messageBox.whenRendererReady(aborted.signal);
    const waitingOther = messageBox.whenRendererReady(new AbortController().signal);

    aborted.abort(reason);

    await expect(waitingAborted).rejects.toBe(reason);
    expect(() => report(true)).not.toThrow();
    await expect(waitingOther).resolves.toBeUndefined();
  });

  test('a settled waiter leaves no abort listener on the signal', async () => {
    const resolved = new AbortController();
    const rejected = new AbortController();
    const waitingResolved = messageBox.whenRendererReady(resolved.signal);
    const waitingRejected = messageBox.whenRendererReady(rejected.signal);
    expect(getEventListeners(resolved.signal, 'abort')).toHaveLength(1);
    expect(getEventListeners(rejected.signal, 'abort')).toHaveLength(1);

    rejected.abort(new Error('stopped'));
    await expect(waitingRejected).rejects.toThrow('stopped');
    report(true);
    await expect(waitingResolved).resolves.toBeUndefined();

    expect(getEventListeners(resolved.signal, 'abort')).toHaveLength(0);
    expect(getEventListeners(rejected.signal, 'abort')).toHaveLength(0);

    resolved.abort(new Error('too late'));
    await expect(waitingResolved).resolves.toBeUndefined();
  });

  test('one report resolves every waiter', async () => {
    const first = messageBox.whenRendererReady(new AbortController().signal);
    const second = messageBox.whenRendererReady(new AbortController().signal);

    report(true);

    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
  });

  test('a false report makes later callers wait', async () => {
    report(true);
    report(false);

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(true);
    report(true);

    await expect(waiting).resolves.toBeUndefined();
  });

  test.each(['did-navigate', 'render-process-gone'])('%s resets the readiness', async event => {
    report(true);
    await windowReady();
    webContents.emit(event);

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(true);
    report(true);

    await expect(waiting).resolves.toBeUndefined();
  });

  test.each([
    ['a false report', (): void => report(false)],
    ['did-navigate', (): boolean => webContents.emit('did-navigate')],
    ['render-process-gone', (): boolean => webContents.emit('render-process-gone')],
  ])('a waiter already pending survives %s', async (_name, reset) => {
    await windowReady();
    const waiting = messageBox.whenRendererReady(new AbortController().signal);

    reset();

    expect(await isPending(waiting)).toBe(true);
    report(true);
    await expect(waiting).resolves.toBeUndefined();
  });

  test('did-start-loading does not reset the readiness', async () => {
    report(true);
    await windowReady();
    webContents.emit('did-start-loading');

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(false);
    await expect(waiting).resolves.toBeUndefined();
  });

  test('subscribes to a window that arrives after the message box is built', async () => {
    report(true);
    await windowReady();
    webContents.emit('did-navigate');

    expect(await isPending(messageBox.whenRendererReady(new AbortController().signal))).toBe(true);
  });

  test('ignores a true report from a navigated frame', async () => {
    report(true, false);

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(true);
    report(true);

    await expect(waiting).resolves.toBeUndefined();
  });

  test('ignores a false report from a navigated frame', async () => {
    report(true);
    report(false, false);

    const waiting = messageBox.whenRendererReady(new AbortController().signal);
    expect(await isPending(waiting)).toBe(false);
    await expect(waiting).resolves.toBeUndefined();
  });

  test('logs a rejected main window and still follows reports', async () => {
    const waiting = messageBox.whenRendererReady(new AbortController().signal);

    mainWindowDeferred.reject(new Error('no window'));

    await vi.waitFor(() => {
      expect(mockedConsoleError).toHaveBeenCalledWith('Error getting main window', 'Error: no window');
    });
    report(true);
    await expect(waiting).resolves.toBeUndefined();
  });

  test('a dialog requested once the renderer listens is sent only then', async () => {
    const dialog = messageBox
      .whenRendererReady(new AbortController().signal)
      .then(() => messageBox.showMessageBox(options));

    expect(await isPending(dialog)).toBe(true);
    expect(send).not.toHaveBeenCalled();

    report(true);

    await vi.waitFor(() => {
      expect(send).toHaveBeenCalledTimes(1);
    });
    expect(send).toHaveBeenCalledWith('showMessageBox:open', expect.objectContaining({ title: 'Title' }));
    await messageBox.onDidSelectButton(1, 0);
    await expect(dialog).resolves.toEqual({ response: 'ok', dropdownIndex: undefined });
  });

  test('a reset leaves a dialog in flight alone', async () => {
    await windowReady();
    const dialog = messageBox.showMessageBox(options);
    expect(send).toHaveBeenCalledTimes(1);

    webContents.emit('did-navigate');

    expect(send).toHaveBeenCalledTimes(1);
    expect(await isPending(dialog)).toBe(true);
    await messageBox.onDidSelectButton(1, 0);
    await expect(dialog).resolves.toEqual({ response: 'ok', dropdownIndex: undefined });
  });
});
