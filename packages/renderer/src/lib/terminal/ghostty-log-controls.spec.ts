/**********************************************************************
 * Copyright (C) 2026 Goga Koreli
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

import { expect, test, vi } from 'vitest';

import { logControls } from './ghostty-log-controls';

function setup() {
  const terminal = {
    write: vi.fn(),
    clearSearch: vi.fn(),
    clearSelection: vi.fn(),
    scrollToBottom: vi.fn(),
    findNext: vi.fn().mockReturnValue(true),
    findPrevious: vi.fn().mockReturnValue(false),
  };
  return { terminal, view: logControls(terminal) };
}

test('clears screen and history in order with pending output', () => {
  const { view, terminal } = setup();
  view.write('before');
  view.clear();
  view.write('after');
  expect(terminal.write.mock.calls).toEqual([['before'], ['\x1b[2J\x1b[3J\x1b[H'], ['after']]);
  expect(terminal.clearSearch).toHaveBeenCalledOnce();
  expect(terminal.clearSelection).toHaveBeenCalledOnce();
  expect(terminal.scrollToBottom).toHaveBeenCalledOnce();
});

test('the next arrow moves down, the previous arrow moves up', () => {
  const { view, terminal } = setup();
  expect(view.findNext('a')).toBe(false);
  expect(terminal.findPrevious).toHaveBeenCalledWith('a');
  expect(view.findPrevious('b')).toBe(true);
  expect(terminal.findNext).toHaveBeenCalledWith('b');
});
