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

import test, { expect as playExpect, type Locator, type Page } from '@playwright/test';

import type { ContainerInteractiveParams } from '/@/model/core/types';
import { waitWhile } from '/@/utility/wait';

import { BasePage } from './base-page';
import { ContainerDetailsPage } from './container-details-page';
import { ContainersPage } from './containers-page';
import { ImagesPage } from './images-page';

export class RunImagePage extends BasePage {
  readonly name: Locator;
  readonly heading: Locator;
  readonly closeLink: Locator;
  readonly backToImageDetailsLink: Locator;
  readonly imageName: string;
  readonly startContainerButton: Locator;
  readonly createContainerButton: Locator;
  readonly cancelButton: Locator;
  readonly errorAlert: Locator;
  readonly containerNameInput: Locator;
  readonly containerEntryPointInput: Locator;
  readonly containerComamndInput: Locator;
  readonly containerAddCustomPortMappingButton: Locator;
  readonly addSecretMappingButton: Locator;
  readonly removeSecretButtons: Locator;
  readonly volumeNameInput: Locator;
  readonly volumeContainerPath: Locator;

  constructor(page: Page, name: string) {
    super(page);
    this.imageName = name;
    this.name = page.getByLabel('name').and(page.getByText('Run Image'));
    this.heading = page.getByRole('heading', { name: this.imageName });
    this.closeLink = page.getByRole('link', { name: 'Close' });
    this.errorAlert = page.getByLabel('createError').getByRole('alert');
    this.backToImageDetailsLink = page.getByRole('link', {
      name: 'Go back to Image Details',
    });
    this.startContainerButton = page.getByLabel('Create and start', {
      exact: true,
    });
    this.createContainerButton = page.getByLabel('Create', { exact: true });
    this.cancelButton = page.getByLabel('Cancel', { exact: true });
    this.containerNameInput = page.getByLabel('Container Name');
    this.containerEntryPointInput = page.getByLabel('Entrypoint');
    this.containerComamndInput = page.getByLabel('Command');
    this.containerAddCustomPortMappingButton = page.getByLabel('Add custom port mapping', { exact: true });
    this.addSecretMappingButton = page.getByRole('button', { name: 'Add secret mapping', exact: true });
    this.removeSecretButtons = page.getByRole('button', { name: 'Remove secret', exact: true });
    this.volumeNameInput = page.getByPlaceholder('Path on the host');
    this.volumeContainerPath = page.getByPlaceholder('Path inside the container');
  }

  async activateTab(name: string): Promise<void> {
    return test.step(`Activate tab: ${name}`, async () => {
      const tabactive = this.page.getByRole('link', { name: name, exact: true }).and(this.page.getByText(name));
      await tabactive.click();
    });
  }

  // If the container has a defined exposed port, the mapping offers only one part of the input box, host port
  // Example of the placeholder: 'Enter value for port 80/tcp' : settable value
  async setHostPortToExposedContainerPort(exposedPort: string, port: string): Promise<void> {
    return test.step('Set host port to exposed container port', async () => {
      await this.activateTab('Basic');
      const portMapping = this.page
        .getByRole('textbox')
        .and(this.page.getByPlaceholder(`Enter value for port ${exposedPort}/tcp`));
      await portMapping.waitFor({ state: 'visible' });
      await portMapping.fill(port);
    });
  }

  async startInteractiveContainer(customName = ''): Promise<ContainerDetailsPage> {
    return test.step(`Start interactive container from image: ${this.imageName}`, async () => {
      await this.startContainer(customName, {
        attachTerminal: true,
        interactive: true,
      } as ContainerInteractiveParams);
      const detailsPageLocator = this.page.getByLabel('name').and(this.page.getByText('Container Details'));
      await playExpect(detailsPageLocator).toBeVisible(); // we are sure to get into details page
      const heading = this.page.getByRole('heading');
      const containerName = customName ? customName : await heading.innerText();
      console.log(`Heading and container name: ${await heading.innerText()}`);
      return new ContainerDetailsPage(this.page, containerName);
    });
  }

  async startContainer(customName = '', optionalParams?: ContainerInteractiveParams): Promise<ContainersPage> {
    return test.step(`Start container from image: ${this.imageName}`, async () => {
      if (customName !== '') {
        await this.activateTab('Basic');
        await playExpect(this.containerNameInput).toBeVisible();
        await this.containerNameInput.fill(customName);
        await playExpect(this.containerNameInput).toHaveValue(customName);
      }

      if (optionalParams?.attachVolumeName !== undefined && optionalParams?.attachVolumePath !== undefined) {
        await this.activateTab('Basic');

        await playExpect(this.volumeNameInput).toBeVisible();
        await this.volumeNameInput.pressSequentially(optionalParams.attachVolumeName, { delay: 10 });
        await playExpect(this.volumeNameInput).toHaveValue(optionalParams.attachVolumeName);

        await playExpect(this.volumeContainerPath).toBeVisible();
        await this.volumeContainerPath.pressSequentially(optionalParams.attachVolumePath, { delay: 10 });
        await playExpect(this.volumeContainerPath).toHaveValue(optionalParams.attachVolumePath);
      }

      if (optionalParams?.attachTerminal !== undefined) {
        // disable the checkbox in advanced tab
        await this.activateTab('Advanced');
        const checkbox = this.page.getByRole('checkbox', {
          name: 'Attach a pseudo terminal',
        });
        if (optionalParams.attachTerminal) {
          await checkbox.check();
        } else {
          await checkbox.uncheck();
        }
        await playExpect(checkbox).toBeChecked({
          checked: optionalParams.attachTerminal,
        });
      }

      if (optionalParams?.interactive !== undefined) {
        // disable the checkbox in advanced tab
        await this.activateTab('Advanced');
        const checkbox = this.page.getByRole('checkbox', {
          name: 'Use interactive',
        });
        if (optionalParams.interactive) {
          await checkbox.check();
        } else {
          await checkbox.uncheck();
        }
        await playExpect(checkbox).toBeChecked({
          checked: optionalParams.interactive,
        });
      }

      await this.activateTab('Basic');
      await playExpect(this.startContainerButton).toBeEnabled();
      await this.startContainerButton.click();
      // After clicking on the button there seems to be four possible outcomes
      // 1. Opening particular container's details page with tty tab opened
      // 2. Opening Containers page with new container on it
      // 3. staying on the run image page with an error
      // 4. Starting a container without entrypoint or command creates a container, but it stays on Run Image Page without error
      await this.waitForSubmitResult('Starting');
      return new ContainersPage(this.page);
    });
  }

  private async waitForSubmitResult(action: string): Promise<void> {
    await waitWhile(
      async () => {
        return await this.name.isVisible();
      },
      { sendError: false },
    );

    const errorCount = await this.errorAlert.count();
    if (errorCount > 0) {
      const runImagePageActive = await this.name.isVisible();
      const message = runImagePageActive ? 'threw an ' : 'redirected to another page with an ';
      throw Error(`${action} the container ${message} error: ${await this.errorAlert.innerText()}`);
    }
  }

  async createContainer(customName: string): Promise<ContainerDetailsPage> {
    return test.step(`Create container without starting it from image: ${this.imageName}`, async () => {
      await this.activateTab('Basic');
      await playExpect(this.containerNameInput).toBeVisible();
      await this.containerNameInput.fill(customName);
      await playExpect(this.containerNameInput).toHaveValue(customName);

      await playExpect(this.createContainerButton).toBeEnabled();
      await this.createContainerButton.click();
      await this.waitForSubmitResult('Creating');
      return new ContainerDetailsPage(this.page, customName);
    });
  }

  async cancel(): Promise<ImagesPage> {
    return test.step('Cancel running of the image', async () => {
      await playExpect(this.cancelButton).toBeEnabled();
      await this.cancelButton.click();
      const imagesPage = new ImagesPage(this.page);
      await playExpect(imagesPage.heading).toBeVisible();
      return imagesPage;
    });
  }

  async setCustomPortMapping(customPortMapping: string): Promise<void> {
    return test.step(`Set custom port mapping: ${customPortMapping}`, async () => {
      // add port mapping
      await this.activateTab('Basic');
      await playExpect(this.containerAddCustomPortMappingButton).toBeVisible();
      await this.containerAddCustomPortMappingButton.click();
      const hostPort = this.page.getByLabel('host port');
      const containerPort = this.page.getByLabel('container port');
      await hostPort.fill(customPortMapping.split(':')[0]);
      await containerPort.fill(customPortMapping.split(':')[1]);
    });
  }

  async selectExistingVolume(volumeName: string, containerPath: string, index = 0): Promise<void> {
    return test.step(`Select existing volume: ${volumeName}`, async () => {
      await this.activateTab('Basic');

      const sourceType = this.page.getByLabel(`Volume source type ${index}`, { exact: true });
      await sourceType.getByRole('button', { name: 'Host path' }).click();
      await sourceType.getByRole('button', { name: 'Existing volume', exact: true }).click();

      const existingVolume = this.page.getByLabel(`Existing volume ${index}`, { exact: true });
      await existingVolume.getByRole('button', { name: 'Select a volume' }).click();
      await existingVolume.getByRole('button', { name: volumeName, exact: true }).click();
      await playExpect(existingVolume.getByRole('button', { name: volumeName, exact: true })).toBeVisible();

      const targetInput = this.page.getByLabel(`Path inside the container ${index}`, { exact: true });
      await targetInput.fill(containerPath);
      await playExpect(targetInput).toHaveValue(containerPath);
    });
  }

  async selectUserDefinedNetwork(networkName: string): Promise<void> {
    return test.step(`Select user-defined network: ${networkName}`, async () => {
      await this.activateTab('Networking');
      // Open the Mode dropdown (shows current selection as button text) and pick User-defined network
      const modeButton = this.page.getByRole('button', { name: /Creates a network stack/ });
      await playExpect(modeButton).toBeVisible();
      await modeButton.click();
      await this.page.getByRole('button', { name: 'User-defined network' }).click();
      // Open the Network dropdown and select the specific network
      const networkDropdown = this.page.getByRole('button', { name: /\(used by \d+ containers\)/ }).first();
      await playExpect(networkDropdown).toBeVisible();
      await networkDropdown.click();
      await this.page
        .getByRole('button', { name: new RegExp(`^${networkName} \\(used by \\d+ containers\\)$`) })
        .click();
    });
  }

  /**
   * Returns the secret mapping row at the given index.
   *
   * The mapping rows have no accessible names: both dropdowns share
   * `name="type"` and each row holds exactly one "Remove secret" button, so
   * the row is anchored on that button's grandparent (RunImage.svelte renders
   * `<div class="w-fit"><button aria-label="Remove secret"></div>` inside the
   * row div). This is the only structural locator and it stays private to this
   * class on purpose.
   */
  private secretMappingRow(index: number): Locator {
    return this.removeSecretButtons.nth(index).locator('xpath=../..');
  }

  async getSecretMappingRowCount(): Promise<number> {
    return test.step('Count secret mapping rows', async () => {
      return await this.removeSecretButtons.count();
    });
  }

  async getSecretMappingInfo(index: number): Promise<{ name: string; type: string; target: string }> {
    return test.step(`Get secret mapping info at index ${index}`, async () => {
      const row = this.secretMappingRow(index);
      const hiddenInputs = row.getByLabel('hidden input', { exact: true });
      return {
        // the first hidden input holds the secret name, the second one the mapping type
        name: await hiddenInputs.nth(0).inputValue(),
        type: await hiddenInputs.nth(1).inputValue(),
        target: await row.getByRole('textbox').inputValue(),
      };
    });
  }

  async addSecretMapping(secretName: string, type: 'mount' | 'env', target: string): Promise<void> {
    return test.step(`Add secret mapping: ${secretName} as ${type} -> ${target}`, async () => {
      await this.activateTab('Basic');

      // the Secrets section is only rendered when the image's engine is Podman
      await playExpect(
        this.addSecretMappingButton,
        `the image ${this.imageName} is not on a Podman engine, secrets can only be mapped for Podman images`,
      ).toBeVisible({ timeout: 10_000 });

      const index = await this.removeSecretButtons.count();
      // the button stays disabled until the engine has at least one secret
      await playExpect(this.addSecretMappingButton).toBeEnabled({ timeout: 10_000 });
      await this.addSecretMappingButton.click();
      await playExpect(this.removeSecretButtons).toHaveCount(index + 1, { timeout: 10_000 });

      const row = this.secretMappingRow(index);
      // sanity check: one target textbox and the two dropdown hidden inputs (secret name, type)
      const hiddenInputs = row.getByLabel('hidden input', { exact: true });
      await playExpect(row.getByRole('textbox')).toHaveCount(1);
      await playExpect(hiddenInputs).toHaveCount(2);

      await this.selectRowDropdown(hiddenInputs.nth(0), secretName, secretName);
      await this.selectRowDropdown(hiddenInputs.nth(1), type, type === 'mount' ? 'Mount' : 'Env');

      const targetInput = row.getByRole('textbox');
      const expectedPlaceholder = type === 'mount' ? 'Path inside the container' : 'Name of the environment variable';
      await playExpect(targetInput).toHaveAttribute('placeholder', expectedPlaceholder);
      await targetInput.fill(target);
      await playExpect(targetInput).toHaveValue(target);
    });
  }

  async removeSecretMapping(index: number): Promise<void> {
    return test.step(`Remove secret mapping at index ${index}`, async () => {
      const count = await this.removeSecretButtons.count();
      if (index >= count) {
        throw Error(`Cannot remove secret mapping at index ${index}: only ${count} mapping(s) present`);
      }
      await this.removeSecretButtons.nth(index).click();
      await playExpect(this.removeSecretButtons).toHaveCount(count - 1, { timeout: 10_000 });
    });
  }

  /**
   * Selects a value in one of the secret mapping dropdowns.
   *
   * When the wanted value is already selected, the dropdown is not reopened:
   * the trigger button carries the current option's accessible name, so
   * looking for the option button by name would match the trigger as well.
   */
  private async selectRowDropdown(hiddenInput: Locator, value: string, label: string): Promise<void> {
    return test.step(`Select '${label}' in the secret mapping dropdown`, async () => {
      if ((await hiddenInput.inputValue()) === value) {
        return;
      }
      const container = hiddenInput.locator('..');
      await container.getByRole('button').first().click();
      const option = container.getByRole('button', { name: label, exact: true });
      await playExpect(option).toBeVisible({ timeout: 10_000 });
      await option.click();
      await playExpect(hiddenInput).toHaveValue(value);
    });
  }
}
