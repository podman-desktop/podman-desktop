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

import '@testing-library/jest-dom/vitest';

import { SYSTEM_OVERVIEW_POPOVER } from '@desktop-framework/api';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import { SYSTEM_OVERVIEW_STATUS, systemOverviewInfos } from '/@/stores/dashboard/system-overview.svelte';

import Popover from './Popover.svelte';
import PopoverItem from './PopoverItem.svelte';

vi.mock(import('./Popover.svelte'));

const entry = { id: 'system-overview', text: 'All systems operational', tooltip: 'System overview', enabled: true };

beforeEach(() => {
  vi.resetAllMocks();
  systemOverviewInfos.set({ status: SYSTEM_OVERVIEW_STATUS.healthy, text: 'All systems operational' });
});

test('renders the overall status text', () => {
  render(PopoverItem, { entry });

  screen.getByText('All systems operational');
});

test('click toggles the popover', async () => {
  render(PopoverItem, { entry });
  const button = screen.getByRole('button', { name: /System overview/ });
  expect(button).toHaveAttribute('aria-expanded', 'false');

  await fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'true');
  expect(Popover).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ reference: button }));

  await fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('toggle event from the command toggles the popover and is disposed on destroy', async () => {
  const dispose = vi.fn();
  vi.mocked(window.events.receive).mockReturnValue({ dispose });
  const { unmount } = render(PopoverItem, { entry });
  const button = screen.getByRole('button', { name: /System overview/ });
  expect(window.events.receive).toHaveBeenCalledWith(SYSTEM_OVERVIEW_POPOVER.TOGGLE_EVENT, expect.any(Function));
  const toggle = vi.mocked(window.events.receive).mock.calls[0]?.[1];

  toggle?.();
  await vi.waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'true'));

  toggle?.();
  await vi.waitFor(() => expect(button).toHaveAttribute('aria-expanded', 'false'));

  unmount();
  expect(dispose).toHaveBeenCalled();
});

test('Escape closes the popover and focuses the item', async () => {
  render(PopoverItem, { entry });
  const button = screen.getByRole('button', { name: /System overview/ });
  await fireEvent.click(button);

  await fireEvent.keyDown(window, { key: 'Escape' });

  expect(button).toHaveAttribute('aria-expanded', 'false');
  expect(button).toHaveFocus();
});

test('shows the entry tooltip on hover and hides it while the popover is open', async () => {
  render(PopoverItem, { entry });
  const button = screen.getByRole('button', { name: /System overview/ });

  await fireEvent.mouseEnter(button);
  screen.getByRole('tooltip', { name: 'System overview' });

  await fireEvent.click(button);
  await vi.waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
});
