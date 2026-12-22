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

import { ContainerState } from '/@/model/core/states';
import { ContainerDetailsPage } from '/@/model/pages/container-details-page';
import { SecretDetailsPage } from '/@/model/pages/secret-details-page';
import { expect as playExpect, test } from '/@/utility/fixtures';
import {
  createSecretFromCLI,
  deleteContainer,
  deleteImage,
  isPodmanCliVersionAtLeast,
  removeSecretFromCLI,
} from '/@/utility/operations';
import { waitForPodmanMachineStartup } from '/@/utility/wait';

const testSecretMountName = 'e2e-secret-mount';
const testSecretMountData = 'e2e-mount-value-7f3a';
const testSecretEnvName = 'e2e-secret-env';
const testSecretEnvData = 'e2e-env-value-9b41';
const testSecretAName = 'e2e-secret-a';
const testSecretAData = 'e2e-a-value-5c2d';
const testSecretBName = 'e2e-secret-b';
const testSecretBData = 'e2e-b-value-3e8f';
const testSecretCliName = 'e2e-secret-cli';
const testSecretCliData = 'e2e-cli-value-d096';
const testSecretNames = [testSecretMountName, testSecretEnvName, testSecretAName, testSecretBName, testSecretCliName];
const testContainerName = 'e2e-secret-test-container';
const testImageName = 'ghcr.io/linuxcontainers/alpine';
// deliberately different from the default /run/secrets/<name> path: the logs
// then prove that the mapping's target was applied
const secretMountTarget = '/run/secrets/e2e-file';
const secretEnvVarName = 'E2E_SECRET_ENV';
// a container that ran to completion is reported by libpod as 'initialized'
// (observed with Podman 6.2.0); STOPPED/EXITED cover other flows
const finishedContainerState = new RegExp(
  [ContainerState.Stopped, ContainerState.Exited, ContainerState.Initialized].join('|'),
);

test.skip(
  !isPodmanCliVersionAtLeast('5.7.0'),
  'Skipping secret smoke tests since Podman CLI version is less than 5.7.0 or not available',
);

test.describe('Secret smoke tests', { tag: ['@smoke'] }, () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async ({ runner, welcomePage, page }) => {
    runner.setVideoAndTraceName('secret-smoke');
    await welcomePage.handleWelcomePage(true);
    await waitForPodmanMachineStartup(page);
    // pre-clean secrets left over by previous (failed) runs
    for (const name of testSecretNames) {
      await removeSecretFromCLI(name);
    }
  });

  test.afterAll(async ({ runner, page }) => {
    try {
      await deleteContainer(page, testContainerName);
      // CLI removal keeps the cleanup independent of a single failing UI step
      for (const name of testSecretNames) {
        await removeSecretFromCLI(name);
      }
      await deleteImage(page, testImageName);
    } finally {
      await runner.close();
    }
  });

  test('Secrets navigation entry is placed after Networks and opens the page', async ({ navigationBar }) => {
    await playExpect(navigationBar.networksLink).toBeVisible({ timeout: 10_000 });
    await playExpect(navigationBar.secretsLink).toBeVisible({ timeout: 10_000 });

    // the Secrets entry must be placed directly after Networks; the
    // aria-label always carries the entry name, even when the navigation bar
    // is collapsed to icons
    const linkNames = await navigationBar.navigationLocator
      .getByRole('link')
      .evaluateAll(links => links.map(link => link.getAttribute('aria-label') ?? ''));
    const networksIndex = linkNames.indexOf('Networks');
    const secretsIndex = linkNames.indexOf('Secrets');
    playExpect(networksIndex).toBeGreaterThanOrEqual(0);
    playExpect(secretsIndex).toBe(networksIndex + 1);

    const secretsPage = await navigationBar.openSecrets();
    await playExpect(secretsPage.heading).toBeVisible();
  });

  test('Create secret form validation', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const createSecretPage = await secretsPage.openCreateSecret();
    await playExpect(createSecretPage.heading).toBeVisible();

    // the secret data must be masked
    await playExpect(createSecretPage.dataInput).toHaveAttribute('type', 'password');

    // Create is disabled while the name and the data are empty
    await playExpect(createSecretPage.createButton).toBeDisabled();

    // still disabled when only the name is filled
    await createSecretPage.nameInput.fill(testSecretAName);
    await playExpect(createSecretPage.createButton).toBeDisabled();

    // enabled when both the name and the data are valid
    await createSecretPage.dataInput.fill(testSecretAData);
    await playExpect(createSecretPage.createButton).toBeEnabled();

    // disabled again when the name is whitespace-only
    await createSecretPage.nameInput.fill('   ');
    await playExpect(createSecretPage.createButton).toBeDisabled();
  });

  test('Cancel secret creation', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const createSecretPage = await secretsPage.openCreateSecret();
    await createSecretPage.fillForm(testSecretAName, testSecretAData);

    const updatedSecretsPage = await createSecretPage.cancel();
    await playExpect(updatedSecretsPage.heading).toBeVisible();
    playExpect(await updatedSecretsPage.getSecretRowByName(testSecretAName)).toBeUndefined();
  });

  test('Create secrets via the form and verify their rows appear', async ({ navigationBar }) => {
    test.setTimeout(150_000);

    const secretsPage = await navigationBar.openSecrets();
    const secretsToCreate: [string, string][] = [
      [testSecretMountName, testSecretMountData],
      [testSecretEnvName, testSecretEnvData],
      [testSecretAName, testSecretAData],
      [testSecretBName, testSecretBData],
    ];
    for (const [name, data] of secretsToCreate) {
      await secretsPage.createSecret(name, data);
      await playExpect.poll(async () => await secretsPage.getSecretRowByName(name), { timeout: 30_000 }).toBeTruthy();
    }
  });

  test('Duplicate secret name shows an error and keeps a single row', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const createSecretPage = await secretsPage.openCreateSecret();
    await createSecretPage.fillForm(testSecretAName, testSecretAData);
    await createSecretPage.selectPodmanEngineIfNeeded();
    await playExpect(createSecretPage.createButton).toBeEnabled();
    await createSecretPage.createButton.click();

    // the form stays open and reports the error; do not hard-code Podman's
    // error text, but make sure it is not the transient provider error
    await playExpect(createSecretPage.errorMessage).toBeVisible({ timeout: 10_000 });
    await playExpect(createSecretPage.errorMessage).not.toContainText('no running provider');
    await playExpect(createSecretPage.heading).toBeVisible();

    await createSecretPage.cancel();
    await playExpect
      .poll(async () => await secretsPage.getSecretRowCount(testSecretAName), { timeout: 10_000 })
      .toBe(1);
  });

  test('Secret row shows the name, a creation time and the engine', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();

    // cells: [expander, checkbox, name, created at, environment, actions]
    const nameCellText = await secretsPage.getSecretCellText(testSecretAName, 2);
    playExpect(nameCellText).toContain(testSecretAName);
    const createdCellText = await secretsPage.getSecretCellText(testSecretAName, 3);
    playExpect(createdCellText.length).toBeGreaterThan(0);
    const environmentCellText = await secretsPage.getSecretCellText(testSecretAName, 4);
    playExpect(environmentCellText).toMatch(/podman/i);
  });

  test('Search secrets', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    await secretsPage.clearSearch();

    await secretsPage.filterByName(testSecretAName);
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretAName), { timeout: 10_000 })
      .toBeTruthy();
    playExpect(await secretsPage.getSecretRowByName(testSecretBName)).toBeUndefined();

    const unknownTerm = 'no-such-secret-xyz';
    await secretsPage.filterByName(unknownTerm);
    await playExpect(
      secretsPage.content.getByRole('heading', { name: new RegExp(`No secrets matching.*${unknownTerm}`) }),
    ).toBeVisible({ timeout: 10_000 });

    await secretsPage.clearFilterByName();
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretBName), { timeout: 10_000 })
      .toBeTruthy();
  });

  test('Sort secrets by the Name column', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    await secretsPage.clearSearch();

    const nameHeader = secretsPage.rowTable.getByRole('columnheader', { name: 'Name', exact: true });
    await playExpect(nameHeader).toBeVisible();

    // compare the relative order of the two rows only: other secrets may
    // exist and there is no default sort in the secrets table
    const getRelativeOrder = async (): Promise<number> => {
      const indexA = await secretsPage.getSecretRowIndex(testSecretAName);
      const indexB = await secretsPage.getSecretRowIndex(testSecretBName);
      if (indexA === -1 || indexB === -1) {
        throw Error(`Rows '${testSecretAName}' and/or '${testSecretBName}' were not found in the table`);
      }
      return indexA - indexB;
    };

    // the first click applies a Name column sort, every further click toggles
    // the direction
    await nameHeader.click();
    await playExpect.poll(async () => Math.sign(await getRelativeOrder()), { timeout: 10_000 }).not.toBe(0);
    const firstSortedOrder = Math.sign(await getRelativeOrder());
    await nameHeader.click();
    await playExpect
      .poll(async () => Math.sign(await getRelativeOrder()), { timeout: 10_000 })
      .not.toBe(firstSortedOrder);
  });

  test('Secret details summary', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const secretDetails = await secretsPage.openSecretDetails(testSecretAName);
    await playExpect(secretDetails.heading).toBeVisible({ timeout: 10_000 });

    await secretDetails.activateTab(SecretDetailsPage.SUMMARY_TAB);
    await playExpect(secretDetails.tabContent).toContainText(testSecretAName);
    await playExpect(secretDetails.tabContent).toContainText('No labels');
    // scope to the Engine Type row: Engine Name and Engine ID also contain
    // the string 'podman'
    const engineTypeCell = secretDetails.tabContent
      .getByRole('table')
      .locator('tr:has-text("Engine Type")')
      .getByRole('cell')
      .nth(1);
    await playExpect(engineTypeCell).toHaveText('podman');
  });

  test('Secret details inspect contains the secret but never its data', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const secretDetails = await secretsPage.openSecretDetails(testSecretAName);
    await playExpect(secretDetails.heading).toBeVisible({ timeout: 10_000 });

    // the secret data must never be exposed in the UI; the positive check
    // first waits for the summary to render, so the negative checks below
    // cannot pass on empty content
    await secretDetails.activateTab(SecretDetailsPage.SUMMARY_TAB);
    await playExpect(secretDetails.tabContent).toContainText(testSecretAName);
    await playExpect(secretDetails.tabContent).not.toContainText(testSecretAData);
    await playExpect(secretDetails.tabContent).not.toContainText(testSecretMountData);

    // the inspect JSON is small enough to be rendered in full, so the tab
    // content can be asserted directly
    await secretDetails.activateTab(SecretDetailsPage.INSPECT_TAB);
    await playExpect(secretDetails.tabContent).toContainText(testSecretAName);
    await playExpect(secretDetails.tabContent).not.toContainText(testSecretAData);
    await playExpect(secretDetails.tabContent).not.toContainText(testSecretMountData);
  });

  test('External secret changes made from the CLI are reflected', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    await secretsPage.clearSearch();

    await createSecretFromCLI(testSecretCliName, testSecretCliData);
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretCliName), { timeout: 30_000 })
      .toBeTruthy();

    await removeSecretFromCLI(testSecretCliName);
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretCliName), { timeout: 30_000 })
      .toBeFalsy();
  });

  test('Go to secret destinations from the command palette', async ({ commandPalette }) => {
    await commandPalette.navigateTo(`Secret: ${testSecretAName}`);
    const secretDetails = new SecretDetailsPage(commandPalette.page, testSecretAName);
    await playExpect(secretDetails.heading).toBeVisible({ timeout: 10_000 });

    const secretsPage = await commandPalette.openSecrets();
    await playExpect(secretsPage.heading).toBeVisible();
  });

  test('Pull image for the secret container test', async ({ navigationBar }) => {
    test.setTimeout(90_000);

    const imagesPage = await navigationBar.openImages();
    await playExpect(imagesPage.heading).toBeVisible();

    await imagesPage.pullImage(testImageName);

    await playExpect
      .poll(async () => await imagesPage.waitForImageExists(testImageName, 60_000), { timeout: 0 })
      .toBeTruthy();
  });

  test('Start container with mounted and env secrets', async ({ navigationBar }) => {
    test.setTimeout(120_000);

    const imagesPage = await navigationBar.openImages();
    await playExpect(imagesPage.heading).toBeVisible();

    const imageDetails = await imagesPage.openImageDetails(testImageName);
    await playExpect(imageDetails.heading).toBeVisible();

    const runImagePage = await imageDetails.openRunImage();
    await playExpect(runImagePage.heading).toBeVisible();
    await runImagePage.activateTab('Basic');

    // the Secrets section is rendered only once the image inspect info (with
    // the engine type) is loaded; the same data pre-fills the
    // entrypoint/command inputs, so wait for it before overriding them
    await playExpect(runImagePage.addSecretMappingButton).toBeVisible({ timeout: 10_000 });
    await runImagePage.containerEntryPointInput.fill('/bin/sh');
    await playExpect(runImagePage.containerEntryPointInput).toHaveValue('/bin/sh');
    const command = `-c "cat ${secretMountTarget}; printenv ${secretEnvVarName}"`;
    await runImagePage.containerComamndInput.fill(command);
    await playExpect(runImagePage.containerComamndInput).toHaveValue(command);

    await runImagePage.addSecretMapping(testSecretMountName, 'mount', secretMountTarget);
    await runImagePage.addSecretMapping(testSecretEnvName, 'env', secretEnvVarName);

    await runImagePage.startContainer(testContainerName);

    // after startContainer() the app may navigate to Container Details,
    // so open the Containers page explicitly
    const containersPage = await navigationBar.openContainers();
    await playExpect(containersPage.heading).toBeVisible();

    await playExpect
      .poll(async () => await containersPage.getContainerRowByName(testContainerName), { timeout: 60_000 })
      .toBeTruthy();
  });

  test('Mounted and env secrets reach the container', async ({ navigationBar }) => {
    const containersPage = await navigationBar.openContainers();
    await playExpect(containersPage.heading).toBeVisible();

    const containerDetails = await containersPage.openContainersDetails(testContainerName);
    await playExpect(containerDetails.heading).toContainText(testContainerName);

    // the command exits right away, so the container is expected to have
    // finished (libpod reports a container that ran to completion as
    // 'initialized', see the comment on finishedContainerState)
    await playExpect
      .poll(async () => await containerDetails.getState(), { timeout: 30_000 })
      .toMatch(finishedContainerState);

    // both secret values must have been printed to the container logs
    await containerDetails.activateTab(ContainerDetailsPage.LOGS_TAB);
    await playExpect(containerDetails.terminalContent).toContainText(testSecretMountData, { timeout: 15_000 });
    await playExpect(containerDetails.terminalContent).toContainText(testSecretEnvData, { timeout: 15_000 });
  });

  test('Remove a secret mapping row from the Run Image form', async ({ navigationBar }) => {
    const imagesPage = await navigationBar.openImages();
    await playExpect(imagesPage.heading).toBeVisible();

    const imageDetails = await imagesPage.openImageDetails(testImageName);
    await playExpect(imageDetails.heading).toBeVisible();

    const runImagePage = await imageDetails.openRunImage();
    await playExpect(runImagePage.heading).toBeVisible();
    await runImagePage.activateTab('Basic');
    await playExpect(runImagePage.addSecretMappingButton).toBeVisible({ timeout: 10_000 });

    await runImagePage.addSecretMapping(testSecretMountName, 'mount', secretMountTarget);
    await runImagePage.addSecretMapping(testSecretEnvName, 'env', secretEnvVarName);
    playExpect(await runImagePage.getSecretMappingRowCount()).toBe(2);

    await runImagePage.removeSecretMapping(0);

    playExpect(await runImagePage.getSecretMappingRowCount()).toBe(1);
    const remaining = await runImagePage.getSecretMappingInfo(0);
    playExpect(remaining.name).toBe(testSecretEnvName);
    playExpect(remaining.type).toBe('env');
    playExpect(remaining.target).toBe(secretEnvVarName);

    await runImagePage.cancel();
  });

  test('Stop and delete the secret container', async ({ navigationBar }) => {
    const containersPage = await navigationBar.openContainers();
    await playExpect(containersPage.heading).toBeVisible();

    const containerDetails = await containersPage.openContainersDetails(testContainerName);
    await playExpect(containerDetails.heading).toContainText(testContainerName);

    const state = await containerDetails.getState();
    if (state === ContainerState.Running) {
      await containerDetails.stopContainer();
    }
    await playExpect
      .poll(async () => await containerDetails.getState(), { timeout: 30_000 })
      .toMatch(finishedContainerState);

    const updatedContainersPage = await containerDetails.deleteContainer();
    await playExpect(updatedContainersPage.heading).toBeVisible();

    await playExpect
      .poll(async () => await updatedContainersPage.getContainerRowByName(testContainerName), { timeout: 30_000 })
      .toBeFalsy();
  });

  test('Delete secret from the row, first cancelling the confirmation', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    await secretsPage.clearSearch();
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretMountName), { timeout: 30_000 })
      .toBeTruthy();

    // cancelling the dialog keeps the secret
    await secretsPage.deleteSecret(testSecretMountName, false);
    playExpect(await secretsPage.getSecretRowByName(testSecretMountName)).toBeDefined();

    // confirming removes it
    await secretsPage.deleteSecret(testSecretMountName, true);
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretMountName), { timeout: 30_000 })
      .toBeFalsy();
  });

  test('Delete secret from the details page', async ({ navigationBar }) => {
    const secretsPage = await navigationBar.openSecrets();
    const secretDetails = await secretsPage.openSecretDetails(testSecretEnvName);
    await playExpect(secretDetails.heading).toBeVisible({ timeout: 10_000 });

    const updatedSecretsPage = await secretDetails.deleteSecret();
    await playExpect(updatedSecretsPage.heading).toBeVisible();

    await playExpect
      .poll(async () => await updatedSecretsPage.getSecretRowByName(testSecretEnvName), { timeout: 30_000 })
      .toBeFalsy();
  });

  test('Bulk delete secrets', async ({ navigationBar }) => {
    test.setTimeout(120_000);

    const secretsPage = await navigationBar.openSecrets();
    await secretsPage.clearSearch();
    await secretsPage.selectSecrets([testSecretAName, testSecretBName]);

    await secretsPage.deleteSelectedSecrets();

    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretAName), { timeout: 30_000 })
      .toBeFalsy();
    await playExpect
      .poll(async () => await secretsPage.getSecretRowByName(testSecretBName), { timeout: 30_000 })
      .toBeFalsy();
  });
});
