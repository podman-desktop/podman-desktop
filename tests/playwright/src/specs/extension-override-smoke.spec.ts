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

import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { kindExtension } from '/@/model/core/extensions';
import { ExtensionState } from '/@/model/core/states';
import type { ExtensionCardPage } from '/@/model/pages/extension-card-page';
import type { NavigationBar } from '/@/model/workbench/navigation';
import { RunnerOptions } from '/@/runner/runner-options';
import { expect as playExpect, test } from '/@/utility/fixtures';

const PROFILE_FOLDER = 'extension-override';
// published from https://github.com/podman-desktop/extension-kind, it has the id of the bundled Kind extension
const OVERRIDING_EXTENSION_IMAGE = 'ghcr.io/podman-desktop/podman-desktop-kind-ext:next';

const extension = kindExtension;
const isActiveRegexp = new RegExp(`${ExtensionState.Installed}|Active`, 'i');
const skipExtensionsTest = process.env.SKIP_EXTENSIONS_TEST === 'true';

test.skip(skipExtensionsTest, 'Skip test suite based on env. variable');
test.use({ runnerOptions: new RunnerOptions({ customFolder: PROFILE_FOLDER }) });

// folder in which the installer extracts the extension: the image name without its tag and special characters
let overridingExtensionFolder: string;

test.beforeAll(async ({ runner, welcomePage, navigationBar }) => {
  runner.setVideoAndTraceName('extension-override-e2e');
  overridingExtensionFolder = join(
    runner.getTestOutput(),
    PROFILE_FOLDER,
    'plugins',
    OVERRIDING_EXTENSION_IMAGE.split(':')[0].replace(/[^a-zA-Z0-9]/g, ''),
  );
  await welcomePage.handleWelcomePage(true);
  // the profile may still have the bundled extension replaced, e.g. when a previous run failed before removing it
  await removeOverridingExtension(navigationBar);
});

test.afterAll(async ({ runner, navigationBar }) => {
  test.setTimeout(90_000);

  try {
    // the bundled extension must not stay replaced if a test failed before removing the overriding one
    await removeOverridingExtension(navigationBar);
  } catch (error) {
    console.log('Error removing the extension overriding the bundled one:', error);
  } finally {
    await runner.close();
  }
});

async function getKindExtensionCard(navigationBar: NavigationBar): Promise<ExtensionCardPage> {
  const extensionsPage = await navigationBar.openExtensions();
  return await extensionsPage.getInstalledExtension(extension.extensionLabel, extension.extensionFullLabel);
}

/**
 * Remove the extension replacing the bundled one, if any, and wait for the bundled one to be restored.
 */
async function removeOverridingExtension(navigationBar: NavigationBar): Promise<void> {
  return test.step('Remove the extension replacing the bundled one, if any', async () => {
    const extensionCard = await getKindExtensionCard(navigationBar);
    if (!(await extensionCard.overridesBadge.isVisible())) {
      return;
    }

    // wait for the extension to be started or to have failed: the actions available depend on it
    await playExpect(extensionCard.status).not.toHaveText(/Enabling|Disabling/i, { timeout: 20_000 });
    if ((await extensionCard.status.innerText()).trim() === ExtensionState.Failed) {
      // a failed extension is not running: it has no Stop button, but it can be deleted
      await playExpect(extensionCard.removeButton).toBeEnabled();
      await extensionCard.removeButton.click();
    } else {
      await extensionCard.removeExtension();
    }
    await playExpect(extensionCard.bundledBadge).toBeVisible({ timeout: 20_000 });
    await playExpect(extensionCard.overridesBadge).not.toBeVisible();
    await playExpect.poll(() => existsSync(overridingExtensionFolder), { timeout: 10_000 }).toBeFalsy();
  });
}

async function verifyBundledExtensionIsActive(navigationBar: NavigationBar): Promise<void> {
  const extensionCard = await getKindExtensionCard(navigationBar);
  await playExpect(extensionCard.bundledBadge).toBeVisible({ timeout: 20_000 });
  await playExpect(extensionCard.overridesBadge).not.toBeVisible();
  await playExpect.poll(() => extensionCard.status.innerText(), { timeout: 20_000 }).toMatch(isActiveRegexp);
  await playExpect(extensionCard.removeButton).not.toBeEnabled();
}

test.describe('Replacing a bundled extension by an installed one', { tag: '@smoke' }, () => {
  test.describe.configure({ mode: 'serial' });

  test('The bundled extension is active', async ({ navigationBar }) => {
    await verifyBundledExtensionIsActive(navigationBar);
  });

  test('Cancelling the replacement keeps the bundled extension', async ({ navigationBar }) => {
    test.setTimeout(200_000);

    const extensionsPage = await navigationBar.openExtensions();
    await extensionsPage.installExtensionReplacingBundledOne(
      OVERRIDING_EXTENSION_IMAGE,
      extension.extensionName,
      false,
      180_000,
    );

    await verifyBundledExtensionIsActive(navigationBar);
    playExpect(existsSync(overridingExtensionFolder)).toBeFalsy();
  });

  test('Confirming the replacement loads the installed extension in place of the bundled one', async ({
    navigationBar,
    statusBar,
  }) => {
    test.setTimeout(200_000);

    // clear the task of the cancelled installation, so the task of the new one is the only one matching its name
    const tasksPage = await statusBar.openTasksPage();
    await tasksPage.clearAllTasks();
    await tasksPage.closeButton.click();
    await playExpect(tasksPage.tasksManagerWindow).not.toBeVisible();

    const extensionsPage = await navigationBar.openExtensions();
    await extensionsPage.installExtensionReplacingBundledOne(
      OVERRIDING_EXTENSION_IMAGE,
      extension.extensionName,
      true,
      180_000,
    );

    // the bundled extension is stopped and replaced: a single card remains for the extension id
    await extensionsPage.openInstalledTab();
    await playExpect(
      extensionsPage.content.getByRole('region', { name: extension.extensionFullLabel, exact: true }),
    ).toHaveCount(1);

    const extensionCard = await getKindExtensionCard(navigationBar);
    await playExpect(extensionCard.overridesBadge).toBeVisible({ timeout: 20_000 });
    await playExpect(extensionCard.bundledBadge).not.toBeVisible();
    await playExpect.poll(() => extensionCard.status.innerText(), { timeout: 20_000 }).toMatch(isActiveRegexp);
    playExpect(existsSync(overridingExtensionFolder)).toBeTruthy();
  });

  test('Removing the installed extension restores the bundled one', async ({ navigationBar }) => {
    const extensionCard = await getKindExtensionCard(navigationBar);
    await extensionCard.removeExtension();

    await verifyBundledExtensionIsActive(navigationBar);
    await playExpect.poll(() => existsSync(overridingExtensionFolder), { timeout: 10_000 }).toBeFalsy();
  });
});
