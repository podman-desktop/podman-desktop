/**********************************************************************
 * Copyright (C) 2023 Red Hat, Inc.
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

import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import WindowsControlButton from './WindowsControlButton.svelte';

beforeEach(() => {
  vi.resetAllMocks();
});

test('Check Maximize/Restore', async () => {
  render(WindowsControlButton, { name: 'Maximize' });

  const customButton = screen.getByRole('button', { name: 'Maximize' });
  expect(customButton).toBeInTheDocument();
  expect(customButton).not.toHaveAttribute('title');

  // check the tooltip and accessible name of the button are 'Maximize'
  await fireEvent.mouseEnter(customButton);
  const tooltip = screen.getByRole('tooltip');
  expect(tooltip).toHaveTextContent('Maximize');
  expect(customButton).toHaveAccessibleName('Maximize');

  // click on the button while still hovering it: the visible tooltip and the name switch to 'Restore'
  await fireEvent.click(customButton);
  expect(tooltip).toHaveTextContent('Restore');
  expect(customButton).toHaveAccessibleName('Restore');
  // the tooltip repeats the accessible name, so it is not announced a second time
  expect(customButton).not.toHaveAttribute('aria-describedby');

  // click again: back to 'Maximize'
  await fireEvent.click(customButton);
  expect(tooltip).toHaveTextContent('Maximize');
  expect(customButton).toHaveAccessibleName('Maximize');
});

test('Check Windows Maximize control button colors', async () => {
  render(WindowsControlButton, { name: 'Maximize' });

  const customButton = screen.getByRole('button', { name: 'Maximize' });
  expect(customButton).toBeInTheDocument();

  expect(customButton).toHaveClass('text-(--pd-titlebar-icon)');
  expect(customButton).toHaveClass('hover:bg-(--pd-titlebar-windows-hover-bg)');
});

test('Check Windows Minimize control button colors', async () => {
  render(WindowsControlButton, { name: 'Minimize' });

  const customButton = screen.getByRole('button', { name: 'Minimize' });
  expect(customButton).toBeInTheDocument();

  expect(customButton).toHaveClass('text-(--pd-titlebar-icon)');
  expect(customButton).toHaveClass('hover:bg-(--pd-titlebar-windows-hover-bg)');
});

test('Check Windows Close control button colors', async () => {
  render(WindowsControlButton, { name: 'Close' });

  const customButton = screen.getByRole('button', { name: 'Close' });
  expect(customButton).toBeInTheDocument();

  expect(customButton).toHaveClass('text-(--pd-titlebar-icon)');
  expect(customButton).toHaveClass('hover:bg-(--pd-titlebar-windows-hover-exit-bg)');
  expect(customButton).toHaveClass('hover:text-(--pd-titlebar-windows-hover-exit-text)');
});
