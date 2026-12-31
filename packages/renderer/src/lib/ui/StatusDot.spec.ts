/**********************************************************************
 * Copyright (C) 2023-2026 Red Hat, Inc.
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

import StatusDot from './StatusDot.svelte';
import StatusDotIcon from './StatusDotIcon.svelte';

vi.mock(import('./StatusDotIcon.svelte'));

beforeEach(() => {
  vi.resetAllMocks();
});

const renderStatusDot = (containerStatus: string, name = 'foobar'): void => {
  render(StatusDot, { name, status: containerStatus });
};

function getTooltipTrigger(): HTMLElement {
  const trigger = screen.getByTestId('status-dot').parentElement;
  if (!trigger) {
    throw new Error('status dot has no wrapper');
  }
  return trigger;
}

test('Expect the dot wrapper to exist for running status', () => {
  renderStatusDot('running');
  const dot = screen.getByTestId('status-dot');
  expect(dot).toBeInTheDocument();
});

test('Expect auto-generated tooltip from name and status', async () => {
  renderStatusDot('running', 'my-container');
  const dot = screen.getByTestId('status-dot');
  expect(dot).not.toHaveAttribute('title');

  await fireEvent.mouseEnter(getTooltipTrigger());
  expect(screen.getByRole('tooltip')).toHaveTextContent('my-container: Running');
});

test('Expect custom tooltip to override auto-generated', async () => {
  render(StatusDot, { status: 'running', name: 'my-container', tooltip: 'Custom tip' });

  await fireEvent.mouseEnter(getTooltipTrigger());
  expect(screen.getByRole('tooltip')).toHaveTextContent('Custom tip');
});

test('Expect number badge to render when number is provided', () => {
  render(StatusDot, { status: 'running', name: 'foobar', number: 5 });
  const dot = screen.getByTestId('status-dot');
  expect(dot).toHaveClass('mt-3');
  expect(screen.getByText('5')).toBeInTheDocument();
});

test('Expect no number badge when number is 0', () => {
  renderStatusDot('running');
  expect(screen.queryByText('0')).not.toBeInTheDocument();
});

test('Expect dot wrapper to have margin class', () => {
  renderStatusDot('running');
  const dot = screen.getByTestId('status-dot');
  expect(dot).toHaveClass('mr-0.5');
});

test('Expect no mt-3 class when number is 0', () => {
  renderStatusDot('running');
  const dot = screen.getByTestId('status-dot');
  expect(dot).not.toHaveClass('mt-3');
});

test('Expect no tooltip when name and status are empty', async () => {
  render(StatusDot, { status: '', name: '' });

  await fireEvent.mouseEnter(getTooltipTrigger());
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});

test('Expect no tooltip when only name is empty', async () => {
  render(StatusDot, { status: 'running', name: '' });

  await fireEvent.mouseEnter(getTooltipTrigger());
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});

test('Expect StatusDotIcon to receive the status prop', () => {
  render(StatusDot, { status: 'stopped', name: 'test' });
  const calls = vi.mocked(StatusDotIcon).mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  const propsArg = calls[0]?.[1];
  expect(propsArg).toEqual(expect.objectContaining({ status: 'stopped' }));
});

test.each([
  { description: 'name and status', props: { name: 'pdtest-b', status: 'created' }, label: 'pdtest-b: Created' },
  {
    description: 'custom tooltip',
    props: { name: 'pdtest-b', status: 'created', tooltip: 'Custom tip' },
    label: 'Custom tip',
  },
  { description: 'status without name', props: { status: 'created' }, label: '' },
  {
    description: 'number already rendered as text',
    props: { status: 'running', tooltip: 'Running: 11', number: 11 },
    label: '',
  },
])('Expect StatusDotIcon to receive the correct label: $description', ({ props, label }) => {
  render(StatusDot, props);
  expect(StatusDotIcon).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ label }));
});
