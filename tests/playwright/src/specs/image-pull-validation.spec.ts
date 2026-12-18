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

import type { PullImagePage } from '/@/model/pages/pull-image-page';
import { ElectronRunner } from '/@/runner/electron-runner';
import type { Runner } from '/@/runner/podman-desktop-runner';
import { expect as playExpect, test } from '/@/utility/fixtures';
import { waitForPodmanMachineStartup } from '/@/utility/wait';

type MainProcessErrorsGlobal = typeof globalThis & {
  __mainProcessErrors?: string[];
};

// Typed one key at a time: until the name holds a '/', each keystroke asks Podman to resolve it as a shortname.
const malformedImageNames = [
  // a '.' or '..' path segment crashed the main process (#19190)
  '.',
  '..',
  // reference separators with nothing around them
  ':',
  '@',
  // characters that have a meaning in a URL
  '%',
  '?',
  '#',
  '\\',
  'with space',
  // characters a repository name cannot hold
  'UPPERCASE',
  'ünïcödé',
  // searched in a registry named '..' once the '/' is typed
  '../..',
];

const pageErrors: string[] = [];

function recordPageError(error: Error): void {
  // the stack can be empty, the name and message are always set
  pageErrors.push(`${error.name}: ${error.message}`);
}

/**
 * Records uncaught exceptions of the main process. Electron shows them in an error dialog only while
 * no other listener is registered, so recording them also keeps that dialog from blocking the app.
 */
async function recordMainProcessErrors(runner: Runner): Promise<void> {
  if (!(runner instanceof ElectronRunner)) {
    console.log('The main process cannot be evaluated with this runner, its uncaught exceptions are not checked');
    return;
  }
  await runner.getElectronApp().evaluate(() => {
    const testGlobal = globalThis as MainProcessErrorsGlobal;
    testGlobal.__mainProcessErrors = [];
    process.on('uncaughtException', (error: Error) => {
      testGlobal.__mainProcessErrors?.push(error.stack ?? String(error));
    });
  });
}

async function takeMainProcessErrors(runner: Runner): Promise<string[]> {
  if (!(runner instanceof ElectronRunner)) {
    return [];
  }
  return runner.getElectronApp().evaluate(() => {
    const testGlobal = globalThis as MainProcessErrorsGlobal;
    const errors = testGlobal.__mainProcessErrors ?? [];
    testGlobal.__mainProcessErrors = [];
    return errors;
  });
}

async function submitAndExpectPullError(pullImagePage: PullImagePage, imageName: string): Promise<void> {
  const pullError = pullImagePage.page.getByRole('alert').filter({ hasText: 'Error while pulling image from' });

  await playExpect(pullImagePage.imageNameInput).toHaveValue(imageName);
  // Enter starts the same pull as the button, without racing the search results that open between input and button
  await pullImagePage.imageNameInput.press('Enter');

  await playExpect(pullError).toBeVisible({ timeout: 30_000 });
  await playExpect(pullImagePage.imageNameInput).toBeEnabled();
  await playExpect(pullImagePage.pullImageButton).toBeEnabled();
}

test.beforeAll(async ({ runner, welcomePage, page }) => {
  runner.setVideoAndTraceName('image-pull-validation-e2e');

  await welcomePage.handleWelcomePage(true);
  await waitForPodmanMachineStartup(page);

  page.on('pageerror', recordPageError);
  await recordMainProcessErrors(runner);
});

test.afterEach(async ({ runner }) => {
  playExpect(pageErrors.splice(0), 'uncaught errors in the renderer').toEqual([]);
  playExpect(await takeMainProcessErrors(runner), 'uncaught exceptions in the main process').toEqual([]);
});

test.afterAll(async ({ runner, page }) => {
  try {
    page.off('pageerror', recordPageError);
  } finally {
    await runner.close();
  }
});

test.describe('Pull image input validation', { tag: '@smoke' }, () => {
  test.describe.configure({ mode: 'serial' });

  test('Empty or whitespace-only image name cannot be pulled', async ({ page, navigationBar }) => {
    const emptyNameError = page.getByRole('alert').filter({ hasText: 'Please enter a value' });

    const imagesPage = await navigationBar.openImages();
    await playExpect(imagesPage.heading).toBeVisible();
    const pullImagePage = await imagesPage.openPullImage();
    await playExpect(pullImagePage.heading).toBeVisible();
    await playExpect(pullImagePage.pullImageButton).toBeDisabled();

    await pullImagePage.imageNameInput.pressSequentially('   ', { delay: 50 });
    await playExpect(emptyNameError).toBeVisible();
    await playExpect(pullImagePage.pullImageButton).toBeDisabled();

    await pullImagePage.imageNameInput.fill('a');
    await playExpect(emptyNameError).not.toBeVisible();
    await playExpect(pullImagePage.pullImageButton).toBeEnabled();

    await pullImagePage.imageNameInput.clear();
    await playExpect(emptyNameError).toBeVisible();
    await playExpect(pullImagePage.pullImageButton).toBeDisabled();
  });

  for (const imageName of malformedImageNames) {
    test(`Typing and pulling "${imageName}" reports an error without crashing`, async ({ navigationBar }) => {
      const imagesPage = await navigationBar.openImages();
      await playExpect(imagesPage.heading).toBeVisible();
      const pullImagePage = await imagesPage.openPullImage();
      await playExpect(pullImagePage.heading).toBeVisible();

      await pullImagePage.imageNameInput.pressSequentially(imageName, { delay: 50 });
      await submitAndExpectPullError(pullImagePage, imageName);
    });
  }

  test('Pasting and pulling an over-long image name reports an error without crashing', async ({ navigationBar }) => {
    // longer than the 255 characters a repository name may have
    const imageName = 'a'.repeat(256);

    const imagesPage = await navigationBar.openImages();
    await playExpect(imagesPage.heading).toBeVisible();
    const pullImagePage = await imagesPage.openPullImage();
    await playExpect(pullImagePage.heading).toBeVisible();

    await pullImagePage.imageNameInput.fill(imageName);
    await submitAndExpectPullError(pullImagePage, imageName);
  });
});
