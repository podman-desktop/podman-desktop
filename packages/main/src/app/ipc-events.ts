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
import { ipcMain, type IpcMainEvent } from 'electron';
import type { IpcMainInvokeEvent } from 'electron/main';
import { injectable } from 'inversify';

@injectable()
export class IpcEvents {
  public ipcHandle(
    channel: string,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    listener: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<void> | any,
  ): void {
    ipcMain.handle(channel, async (...args) => {
      try {
        return { result: await Promise.resolve(listener(...args)) };
      } catch (error) {
        // From error instance only message property will get through.
        // Sending non error instance as a message property of an object triggers
        // coercion of message property to String.
        return error instanceof Error ? { error } : { error: { message: error } };
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public ipcMainOn(channel: string, listener: (event: IpcMainEvent, ...args: any[]) => void): void {
    ipcMain.on(channel, listener);
  }
}
