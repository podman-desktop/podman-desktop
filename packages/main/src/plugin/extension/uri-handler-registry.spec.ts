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

import type { UriHandler } from '@desktop-framework/extension-api';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { UriHandlerRegistry } from './uri-handler-registry.js';

let uriHandlerRegistry: UriHandlerRegistry;

const handler: UriHandler = { handleUri: vi.fn() };
const otherHandler: UriHandler = { handleUri: vi.fn() };

beforeEach(() => {
  vi.resetAllMocks();
  uriHandlerRegistry = new UriHandlerRegistry();
});

describe('registerUriHandler', () => {
  test('a registered handler is returned for its extension id', () => {
    uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);

    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBe(handler);
  });

  test('registering a second handler for the same extension id throws and keeps the first', () => {
    const extensionId = 'my-publisher.my-extension';
    uriHandlerRegistry.registerUriHandler(extensionId, handler);

    expect(() => uriHandlerRegistry.registerUriHandler(extensionId, otherHandler)).toThrowError(
      `A URI handler for extension '${extensionId}' is already registered.`,
    );
    expect(uriHandlerRegistry.getUriHandler(extensionId)).toBe(handler);
  });

  test('each extension id returns its own handler', () => {
    uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);
    uriHandlerRegistry.registerUriHandler('other-publisher.other', otherHandler);

    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBe(handler);
    expect(uriHandlerRegistry.getUriHandler('other-publisher.other')).toBe(otherHandler);
  });
});

describe('getUriHandler', () => {
  test('returns undefined when nothing is registered', () => {
    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBeUndefined();
  });

  test('matches the exact extension id, not a prefix', () => {
    uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);

    expect(uriHandlerRegistry.getUriHandler('my-publisher')).toBeUndefined();
  });
});

describe('dispose of the returned Disposable', () => {
  test('removes the handler', () => {
    const disposable = uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);

    disposable.dispose();

    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBeUndefined();
  });

  test('frees the extension id for a new registration', () => {
    const disposable = uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);
    disposable.dispose();

    expect(() => uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', otherHandler)).not.toThrowError();
    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBe(otherHandler);
  });

  test('an earlier Disposable does not remove a later registration', () => {
    const first = uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);
    first.dispose();
    uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', otherHandler);

    first.dispose();

    expect(uriHandlerRegistry.getUriHandler('my-publisher.my-extension')).toBe(otherHandler);
  });

  test('leaves the handlers of other extension ids', () => {
    const disposable = uriHandlerRegistry.registerUriHandler('my-publisher.my-extension', handler);
    uriHandlerRegistry.registerUriHandler('other-publisher.other', otherHandler);

    disposable.dispose();

    expect(uriHandlerRegistry.getUriHandler('other-publisher.other')).toBe(otherHandler);
  });
});
