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

import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';

import { SYSTEM_OVERVIEW_STATUS } from '/@/stores/dashboard/system-overview.svelte';

import PopoverStatusIcon from './PopoverStatusIcon.svelte';

test.each([
  ['healthy', 'Healthy', 'var(--pd-status-healthy)'],
  ['stable', 'Stopped', 'var(--pd-status-stopped)'],
  ['progressing', 'Progressing', 'var(--pd-status-progressing)'],
  ['critical', 'Terminated', 'var(--pd-status-terminated)'],
] as const)('%s renders the %s dot', (status, label, fill) => {
  render(PopoverStatusIcon, { status: SYSTEM_OVERVIEW_STATUS[status] });

  const icon = screen.getByRole('img', { name: label });
  expect(icon.querySelector('path')).toHaveAttribute('fill', fill);
});
