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

import { inject, injectable, postConstruct } from 'inversify';

import { IpcMainEvents } from '/@/app/ipc-main-events.js';
import { ExtensionsStarted, ExtensionSystemReady } from '/@/plugin/api.js';

/**
 * Exposes the extension system lifecycle to the renderer: each IPC resolves once the matching
 * step is reached (immediately if it already was, e.g. after a window reload).
 */
@injectable()
export class ExtensionSystemIpc {
  constructor(
    @inject(IpcMainEvents) private readonly ipcMainEvents: IpcMainEvents,
    @inject(ExtensionSystemReady) private readonly extensionSystemReady: PromiseWithResolvers<void>,
    @inject(ExtensionsStarted) private readonly extensionsStarted: PromiseWithResolvers<void>,
  ) {}

  @postConstruct()
  init(): void {
    this.ipcMainEvents.handle('extension-system:whenReady', () => this.extensionSystemReady.promise);
    this.ipcMainEvents.handle('extension-system:whenExtensionsStarted', () => this.extensionsStarted.promise);
  }
}
