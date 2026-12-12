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
    element: { style: { visibility: '' } } as HTMLElement,
    write: vi.fn<(data: string, callback?: () => void) => void>(),
    reset: vi.fn(),
    findNext: vi.fn().mockReturnValue(true),
    findPrevious: vi.fn().mockReturnValue(false),
  };
  return { terminal, view: logControls(terminal) };
}

test('resets both screens between log streams and hides the new cursor', () => {
  const { view, terminal } = setup();
  view.write('before');
  view.clear();
  view.write('after');
  expect(terminal.write.mock.calls).toEqual([['before'], ['\x1b[?25l', expect.any(Function)], ['after']]);
  expect(terminal.reset).toHaveBeenCalledOnce();
  const [before, hideCursor] = terminal.write.mock.invocationCallOrder;
  const [reset] = terminal.reset.mock.invocationCallOrder;
  expect(before).toBeLessThan(reset);
  expect(reset).toBeLessThan(hideCursor);
});

test('a second switch keeps the previous logs hidden and out of search until both resets finish', () => {
  const { view, terminal } = setup();
  view.clear();
  view.clear();
  expect(terminal.element.style.visibility).toBe('hidden');
  terminal.write.mock.calls[0][1]?.();
  expect(terminal.element.style.visibility).toBe('hidden');
  expect(view.findNext('old')).toBe(false);
  expect(view.findPrevious('old')).toBe(false);
  expect(terminal.findNext).not.toHaveBeenCalled();
  expect(terminal.findPrevious).not.toHaveBeenCalled();
  terminal.write.mock.calls[1][1]?.();
  expect(terminal.element.style.visibility).toBe('');
  expect(view.findPrevious('current')).toBe(true);
});

test('the next arrow moves down, the previous arrow moves up', () => {
  const { view, terminal } = setup();
  expect(view.findNext('a')).toBe(false);
  expect(terminal.findPrevious).toHaveBeenCalledWith('a');
  expect(view.findPrevious('b')).toBe(true);
  expect(terminal.findNext).toHaveBeenCalledWith('b');
});
