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

import type { ApiSenderType } from '@desktop-framework/api/api-sender';
import { beforeEach, expect, test, vi } from 'vitest';

import { StatusBarRegistry } from './statusbar-registry.js';

let statusBarRegistry: StatusBarRegistry;

beforeEach(() => {
  vi.resetAllMocks();

  const apiSender: ApiSenderType = {
    send: vi.fn(),
    receive: vi.fn(),
  };
  statusBarRegistry = new StatusBarRegistry(apiSender);
});

test('a new entry carries the id it was registered with', () => {
  statusBarRegistry.setEntry('help', false, -1, undefined, 'Help', 'fa fa-question-circle', true, 'help');

  const entries = statusBarRegistry.getStatusBarEntries();
  expect(entries).toHaveLength(1);
  expect(entries[0]?.entry.id).toBe('help');
});

test('updating an entry keeps its id', () => {
  statusBarRegistry.setEntry('version', false, 0, '1.0.0', 'Using version 1.0.0', undefined, true, 'version');
  statusBarRegistry.setEntry('version', false, 0, '1.0.0', 'Update available', 'fa fa-bell', true, 'update');

  const entries = statusBarRegistry.getStatusBarEntries();
  expect(entries).toHaveLength(1);
  expect(entries[0]?.entry.id).toBe('version');
  expect(entries[0]?.entry.tooltip).toBe('Update available');
});

test('each entry gets its own id', () => {
  statusBarRegistry.setEntry('help', false, -1, undefined, 'Help', 'fa fa-question-circle', true, 'help');
  statusBarRegistry.setEntry('feedback', false, 0, undefined, 'Share your feedback', 'fa fa-comment', true, 'feedback');

  const ids = statusBarRegistry.getStatusBarEntries().map(descriptor => descriptor.entry.id);
  expect(ids).toEqual(['help', 'feedback']);
});
