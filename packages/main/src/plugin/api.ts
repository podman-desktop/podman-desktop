/**********************************************************************
 * Copyright (C) 2022-2026 Red Hat, Inc.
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

import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';

/**
 * @deprecated use {@link IpcEvents#ipcHandle} with inversify
 */
export const IPCHandle = Symbol.for('IPCHandle');
export type IPCHandle = (
  channel: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listener: (event: IpcMainInvokeEvent, ...args: any[]) => Promise<void> | any,
) => void;

/**
 * @deprecated use {@link IpcEvents#ipcMainOn} with inversify
 */
export const IPCMainOn = Symbol.for('IPCMainOn');
export type IPCMainOn = (
  channel: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listener: (event: IpcMainEvent, ...args: any[]) => void,
) => void;

export const MainWindowDeferred = Symbol.for('MainWindowDeferred');

/**
 * Resolved once the extension system is initialized and its IPC handlers are registered.
 */
export const ExtensionSystemReady = Symbol.for('ExtensionSystemReady');
