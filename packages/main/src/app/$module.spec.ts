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
import type { App as ElectronApp } from 'electron';
import { Container } from 'inversify';
import { expect, test, vi } from 'vitest';

import { ApiSender } from '/@/app/api-sender.js';
import { DefaultProtocolClient } from '/@/app/default-protocol-client.js';
import { ProtocolLauncher } from '/@/app/protocol-launcher.js';
import { SecurityRestrictions } from '/@/app/security-restrictions.js';
import { ElectronApp as ElectronAppSymbol, StartupService } from '/@/inject/symbol.js';
import { ExtensionsStarted, ExtensionSystemReady, MainWindowDeferred } from '/@/plugin/api.js';

import { module } from './$module.js';

test('should bind a single main window deferred', () => {
  const container = new Container();
  container.load(module);

  const deferred = container.get<PromiseWithResolvers<unknown>>(MainWindowDeferred);

  expect(deferred.promise).toBeInstanceOf(Promise);
  expect(container.get(MainWindowDeferred)).toBe(deferred);
});

test('should bind a single extension system ready deferred', () => {
  const container = new Container();
  container.load(module);

  const deferred = container.get<PromiseWithResolvers<void>>(ExtensionSystemReady);

  expect(deferred.promise).toBeInstanceOf(Promise);
  expect(container.get(ExtensionSystemReady)).toBe(deferred);
});

test('should bind a single extensions started deferred', () => {
  const container = new Container();
  container.load(module);

  const deferred = container.get<PromiseWithResolvers<void>>(ExtensionsStarted);

  expect(deferred.promise).toBeInstanceOf(Promise);
  expect(container.get(ExtensionsStarted)).toBe(deferred);
});

test('should bind ApiSenderType to the ApiSender singleton', () => {
  const container = new Container();
  container.load(module);

  const apiSender = container.get<ApiSenderType>(ApiSenderType);

  expect(apiSender).toBeInstanceOf(ApiSender);
  expect(container.get(ApiSender)).toBe(apiSender);
});

test('should bind ProtocolLauncher as a singleton', () => {
  const container = new Container();
  container.load(module);

  const protocolLauncher = container.get<ProtocolLauncher>(ProtocolLauncher);

  expect(protocolLauncher).toBeInstanceOf(ProtocolLauncher);
  expect(container.get(ProtocolLauncher)).toBe(protocolLauncher);
});

test.each<{ service: unknown; name: string }>([
  {
    service: SecurityRestrictions,
    name: 'SecurityRestrictions',
  },
  {
    service: DefaultProtocolClient,
    name: 'DefaultProtocolClient',
  },
])('$name should be startup service', async ({ service }) => {
  const app = { on: vi.fn(), whenReady: vi.fn().mockResolvedValue(undefined) } as unknown as ElectronApp;
  const container = new Container();
  container.bind<ElectronApp>(ElectronAppSymbol).toConstantValue(app);
  container.load(module);

  const services = await container.getAllAsync(StartupService);

  expect(services).toContainEqual(expect.any(service));
});
