/**********************************************************************
 * Copyright (C) 2023-2024 Red Hat, Inc.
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

/* eslint-disable @typescript-eslint/no-explicit-any */

import { render } from '@testing-library/svelte';
/* eslint-disable import/no-duplicates */
import { tick } from 'svelte';
import { get } from 'svelte/store';
/* eslint-enable import/no-duplicates */
import { router } from 'tinro';
import { beforeEach, expect, test, vi } from 'vitest';

import Loader from './Loader.svelte';
import { lastPage } from './stores/breadcrumb';

// first, patch window object
const callbacks = new Map<string, any>();
const eventEmitter = {
  receive: (message: string, callback: any): void => {
    callbacks.set(message, callback);
  },
};

const dispatchEventMock = vi.fn();
const whenExtensionSystemReadyMock = vi.fn();
const whenExtensionsStartedMock = vi.fn();

// mock the router
vi.mock(import('tinro'));
vi.mock(import('./App.svelte'));

Object.defineProperty(global, 'window', {
  value: {
    events: {
      receive: eventEmitter.receive,
    },
    dispatchEvent: dispatchEventMock,
    whenExtensionSystemReady: whenExtensionSystemReadyMock,
    whenExtensionsStarted: whenExtensionsStartedMock,
    addEventListener: eventEmitter.receive,
  },
  writable: true,
});

beforeEach(() => {
  vi.resetAllMocks();
  callbacks.clear();
  // by default, nothing is ready yet
  whenExtensionSystemReadyMock.mockReturnValue(new Promise(() => {}));
  whenExtensionsStartedMock.mockReturnValue(new Promise(() => {}));
});

test('Loader should redirect to the installation page when receiving the event', async () => {
  const dummyExtensionId = 'my.customExtensionId';

  // rendering the component
  render(Loader, { props: {} });

  // send the install-extension:from-id event
  const callbackInstallExtension = callbacks.get('install-extension:from-id');
  // send 'install-extension:from-id' event
  expect(callbackInstallExtension).toBeDefined();
  await callbackInstallExtension(dummyExtensionId);

  // check that we didn't redirect to the installation page as system is not yet ready
  expect(router.goto).not.toHaveBeenCalled();

  // send the system-ready event
  const callback = callbacks.get('system-ready');
  // send 'system-ready' event
  expect(callback).toBeDefined();
  await callback();

  await tick();

  // check that we have been redirected
  expect(router.goto).toHaveBeenCalledWith(`/extensions/details/${dummyExtensionId}`);

  // check that breadcrumb is correct
  expect(get(lastPage)).toStrictEqual({
    name: 'Extensions',
    path: '/extensions',
  });
});

test('Loader should dispatch system-ready then extensions-already-started once the main process is ready', async () => {
  const ready = Promise.withResolvers<void>();
  const started = Promise.withResolvers<void>();
  whenExtensionSystemReadyMock.mockReturnValue(ready.promise);
  whenExtensionsStartedMock.mockReturnValue(started.promise);

  render(Loader, { props: {} });
  expect(dispatchEventMock).not.toHaveBeenCalled();

  ready.resolve();
  await vi.waitFor(() => expect(dispatchEventMock).toHaveBeenCalledTimes(1));
  expect(dispatchEventMock.mock.calls[0][0].type).toBe('system-ready');

  started.resolve();
  await vi.waitFor(() => expect(dispatchEventMock).toHaveBeenCalledTimes(2));
  expect(dispatchEventMock.mock.calls[1][0].type).toBe('extensions-already-started');
});

test('Loader should not dispatch extensions-already-started when the readiness wait fails', async () => {
  whenExtensionSystemReadyMock.mockRejectedValue(new Error('failure'));
  vi.spyOn(console, 'error').mockImplementation(() => {});

  render(Loader, { props: {} });

  await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
  expect(dispatchEventMock).not.toHaveBeenCalled();
  expect(whenExtensionsStartedMock).not.toHaveBeenCalled();
});
