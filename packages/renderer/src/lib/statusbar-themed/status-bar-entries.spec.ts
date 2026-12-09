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

import type { StatusBarEntryDescriptor } from '@desktop-framework/api';
import { describe, expect, test } from 'vitest';

import { StatusBarEntries } from './status-bar-entries';

function descriptor(priority: number, alignLeft: boolean, text: string): StatusBarEntryDescriptor {
  return {
    priority,
    alignLeft,
    entry: { enabled: true, text },
  };
}

describe('StatusBarEntries', () => {
  test('empty descriptors produce empty sections', () => {
    const entries = new StatusBarEntries([]);

    expect(entries.left).toEqual([]);
    expect(entries.right).toEqual([]);
  });

  test('entries are split by alignLeft', () => {
    const entries = new StatusBarEntries([descriptor(0, true, 'left'), descriptor(0, false, 'right')]);

    expect(entries.left.map(entry => entry.text)).toEqual(['left']);
    expect(entries.right.map(entry => entry.text)).toEqual(['right']);
  });

  test('entries within a section are sorted by ascending priority', () => {
    const entries = new StatusBarEntries([
      descriptor(20, true, 'charlie'),
      descriptor(10, true, 'alpha'),
      descriptor(30, false, 'right-high'),
      descriptor(5, true, 'bravo'),
      descriptor(1, false, 'right-low'),
    ]);

    expect(entries.left.map(entry => entry.text)).toEqual(['bravo', 'alpha', 'charlie']);
    expect(entries.right.map(entry => entry.text)).toEqual(['right-low', 'right-high']);
  });

  test('entries with equal priority keep a stable relative order', () => {
    const entries = new StatusBarEntries([descriptor(10, true, 'first'), descriptor(10, true, 'second')]);

    expect(entries.left.map(entry => entry.text)).toEqual(['first', 'second']);
  });
});
