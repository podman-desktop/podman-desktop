/**********************************************************************
 * Copyright (C) 2023-2025 Red Hat, Inc.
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
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import SendFeedback from './SendFeedback.svelte';

// The forms are rendered inside the real Modal, which is what makes Enter activate the default button.
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(window.events.receive).mockImplementation((_channel, func) => {
    func();
    return { dispose: vi.fn() };
  });
  vi.mocked(window.getGitHubFeedbackLinks).mockResolvedValue({ bug: '/bug/link', feature: '/feature/link' });
  vi.mocked(window.getFeedbackMessages).mockResolvedValue({
    experienceLabel: 'How was your experience with Podman Desktop',
    thankYouMessage: 'Thank you',
    gitHubStarsMessage: 'Star us',
  });
  vi.mocked(window.getAppRepository).mockResolvedValue('https://github.com/test/test-repo');
  vi.mocked(window.sendFeedback).mockResolvedValue(undefined);
  vi.mocked(window.previewOnGitHub).mockResolvedValue(undefined);
  vi.mocked(window.telemetryTrack).mockResolvedValue(undefined);
});

function dropFocus(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

async function selectBugCategory(): Promise<void> {
  await vi.waitFor(() => expect(window.getGitHubFeedbackLinks).toHaveBeenCalled());
  screen.getByRole('button', { name: /Direct your words to the developers/ }).focus();
  await userEvent.keyboard('[ArrowDown]');
  await fireEvent.click(await screen.findByRole('button', { name: /Bug/ }));
}

test('Enter runs Send feedback once a rating is selected', async () => {
  render(SendFeedback);
  await fireEvent.click(await screen.findByRole('button', { name: 'very-happy-smiley' }));
  dropFocus();

  await userEvent.keyboard('{Enter}');

  await vi.waitFor(() => expect(window.sendFeedback).toHaveBeenCalledOnce());
});

test('Enter does nothing while Send feedback is disabled', async () => {
  render(SendFeedback);
  await screen.findByRole('button', { name: 'very-happy-smiley' });

  await userEvent.keyboard('{Enter}');

  expect(window.sendFeedback).not.toHaveBeenCalled();
});

test('Enter in the title field runs Preview on GitHub', async () => {
  render(SendFeedback);
  await selectBugCategory();
  await userEvent.type(await screen.findByLabelText('Issue Description'), 'description');

  await userEvent.type(screen.getByLabelText('Issue Title'), 'title{Enter}');

  await vi.waitFor(() => expect(window.previewOnGitHub).toHaveBeenCalledOnce());
});

test('Enter does nothing while Preview on GitHub is disabled', async () => {
  render(SendFeedback);
  await selectBugCategory();

  await userEvent.type(await screen.findByLabelText('Issue Title'), 'title{Enter}');

  expect(window.previewOnGitHub).not.toHaveBeenCalled();
});
