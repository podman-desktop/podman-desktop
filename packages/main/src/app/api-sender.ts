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

import { EventEmitter } from 'node:events';

import type { IDisposable } from '@desktop-framework/api';
import type { ApiSenderChannelMap, ApiSenderType } from '@desktop-framework/api/api-sender';
import type { BrowserWindow, WebContents } from 'electron';
import { inject, injectable, postConstruct } from 'inversify';

import { ExtensionSystemReady, MainWindowDeferred } from '/@/plugin/api.js';

/**
 * Sends events from the main process to the UI on the 'api-sender' channel, and to the local receivers.
 *
 * The events are queued until the main window is loaded and the extension system is ready: the UI calls the IPC
 * handlers when receiving them, and these handlers are registered by the extension system.
 */
@injectable()
export class ApiSender implements ApiSenderType {
  readonly #queuedEvents: { channel: string; data: unknown[] }[] = [];
  readonly #eventEmitter = new EventEmitter();
  // set once both the main window is loaded and the extension system is ready
  #webContents: WebContents | undefined;

  get ready(): boolean {
    return !!this.#webContents;
  }

  constructor(
    @inject(MainWindowDeferred) private readonly mainWindowDeferred: PromiseWithResolvers<BrowserWindow>,
    @inject(ExtensionSystemReady) private readonly extensionSystemReady: PromiseWithResolvers<void>,
  ) {}

  @postConstruct()
  init(): void {
    Promise.all([this.mainWindowDeferred.promise, this.extensionSystemReady.promise])
      .then(([mainWindow]) => {
        this.#webContents = mainWindow.webContents;
        this.#flushQueuedEvents();
      })
      .catch(console.error);
  }

  send<K extends keyof ApiSenderChannelMap>(
    channel: K,
    ...data: ApiSenderChannelMap[K] extends never ? [] : [data: ApiSenderChannelMap[K]]
  ): void;
  send(channel: string, data?: unknown): void;
  send(channel: string, ...data: unknown[]): void {
    if (this.#webContents) {
      if (!this.#webContents.isDestroyed()) {
        this.#webContents.send('api-sender', channel, ...data);
      }
    } else {
      this.#queuedEvents.push({ channel, data });
    }
    this.#eventEmitter.emit(channel, ...data);
  }

  receive<K extends keyof ApiSenderChannelMap>(
    channel: K,
    func: ApiSenderChannelMap[K] extends never ? () => void : (data: ApiSenderChannelMap[K]) => void,
  ): IDisposable;
  receive(channel: string, func: (...args: unknown[]) => void): IDisposable;
  receive(channel: string, func: (...args: unknown[]) => void): IDisposable {
    this.#eventEmitter.on(channel, func);
    return {
      dispose: (): void => {
        this.#eventEmitter.removeListener(channel, func);
      },
    };
  }

  #flushQueuedEvents(): void {
    // the window may have been destroyed while the events were queued, drop them instead of failing
    if (this.#webContents && !this.#webContents.isDestroyed() && this.#queuedEvents.length > 0) {
      console.log(`Delayed startup, flushing ${this.#queuedEvents.length} events`);
      for (const { channel, data } of this.#queuedEvents) {
        this.#webContents.send('api-sender', channel, ...data);
      }
    }
    this.#queuedEvents.length = 0;
  }
}
