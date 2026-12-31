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

import { ApiSenderType } from '@desktop-framework/api/api-sender';
import type { BrowserWindow } from 'electron';
import { ContainerModule } from 'inversify';

import { ApiSender } from '/@/app/api-sender.js';
import { DefaultProtocolClient } from '/@/app/default-protocol-client.js';
import { ExtensionSystemIpc } from '/@/app/extension-system-ipc.js';
import { IpcMainEvents } from '/@/app/ipc-main-events.js';
import { ProtocolLauncher } from '/@/app/protocol-launcher.js';
import { SecurityRestrictions } from '/@/app/security-restrictions.js';
import { StartupService } from '/@/inject/symbol.js';
import { ExtensionsStarted, ExtensionSystemReady, MainWindowDeferred } from '/@/plugin/api.js';

const module = new ContainerModule(options => {
  options
    .bind<PromiseWithResolvers<BrowserWindow>>(MainWindowDeferred)
    .toConstantValue(Promise.withResolvers<BrowserWindow>());
  options.bind<PromiseWithResolvers<void>>(ExtensionSystemReady).toConstantValue(Promise.withResolvers<void>());
  options.bind<PromiseWithResolvers<void>>(ExtensionsStarted).toConstantValue(Promise.withResolvers<void>());

  options.bind<ApiSender>(ApiSender).toSelf().inSingletonScope();
  options.bind<ApiSenderType>(ApiSenderType).toService(ApiSender);

  options.bind<ProtocolLauncher>(ProtocolLauncher).toSelf().inSingletonScope();
  options.bind<IpcMainEvents>(IpcMainEvents).toSelf().inSingletonScope();

  options.bind<ExtensionSystemIpc>(ExtensionSystemIpc).toSelf().inSingletonScope();
  options.bind(StartupService).toService(ExtensionSystemIpc);

  options.bind<SecurityRestrictions>(SecurityRestrictions).toSelf().inSingletonScope();
  options.bind(StartupService).toService(SecurityRestrictions);

  options.bind<DefaultProtocolClient>(DefaultProtocolClient).toSelf().inSingletonScope();
  options.bind(StartupService).toService(DefaultProtocolClient);
});

export { module };
