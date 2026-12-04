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

import { fireEvent } from '@testing-library/svelte';
import { beforeEach, expect, test } from 'vitest';

import { hasVisibleFocus } from './focus-visible';

let container: HTMLDivElement;
let button: HTMLButtonElement;

beforeEach(() => {
  document.body.innerHTML = '';
  container = document.createElement('div');
  button = document.createElement('button');
  container.appendChild(button);
  document.body.appendChild(container);
});

// jsdom derives :focus-visible from earlier keyboard and mouse events and remembers the last element
// that had visible focus, so a second keyboard-focus test in this file would depend on test order
async function focusWithTab(el: HTMLElement): Promise<void> {
  await fireEvent.keyDown(document.body, { key: 'Tab' });
  el.focus();
  await fireEvent.keyUp(el, { key: 'Tab' });
}

test('returns false when nothing inside the element has focus', () => {
  expect(hasVisibleFocus(container)).toBe(false);
});

test('returns false when focus is outside the element', () => {
  const outside = document.createElement('button');
  document.body.appendChild(outside);
  outside.focus();

  expect(hasVisibleFocus(container)).toBe(false);
});

test('returns true when a descendant has keyboard focus', async () => {
  await focusWithTab(button);

  expect(hasVisibleFocus(container)).toBe(true);
});

test('returns false when the element was focused by a mouse click', async () => {
  await fireEvent.mouseDown(button);
  button.focus();
  await fireEvent.mouseUp(button);

  expect(hasVisibleFocus(button)).toBe(false);
});
