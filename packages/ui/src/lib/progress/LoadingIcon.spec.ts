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

import { faPlayCircle } from '@fortawesome/free-solid-svg-icons';
import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';

import LoadingIcon from './LoadingIcon.svelte';

test('keeps the action icon mounted while loading starts and finishes', async () => {
  const { container, rerender } = render(LoadingIcon, { icon: faPlayCircle });
  const icon = screen.getByRole('img', { hidden: true });
  expect(icon).not.toHaveAttribute('style');
  const region = container.querySelector('[aria-live="polite"]');
  expect(region?.textContent).toBe('');

  await rerender({ icon: faPlayCircle, loading: true });
  expect(region).toHaveTextContent('Loading');
  expect(container.querySelectorAll('line')).toHaveLength(12);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(icon).toBeVisible();

  await rerender({ icon: faPlayCircle, loading: false });
  expect(icon).toBeVisible();
  expect(region).toBeInTheDocument();
  expect(region?.textContent).toBe('');
  expect(container.querySelectorAll('line')).toHaveLength(0);
});

test('passes the requested icon size through while loading', () => {
  render(LoadingIcon, { icon: faPlayCircle, iconSize: '2x', loading: true });
  expect(screen.getByRole('img', { hidden: true })).toHaveAttribute(
    'style',
    expect.stringContaining('font-size: 2em;'),
  );
});
