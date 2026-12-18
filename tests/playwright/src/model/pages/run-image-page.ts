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
}
