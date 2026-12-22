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

import type { Locator, Page } from '@playwright/test';
import test, { expect as playExpect } from '@playwright/test';

import { BasePage } from './base-page';
import { SecretsPage } from './secrets-page';

export class CreateSecretPage extends BasePage {
  readonly heading: Locator;
  readonly nameInput: Locator;
  readonly dataInput: Locator;
  readonly engineDropdown: Locator;
  readonly createButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;
  readonly providerErrorMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = this.page.getByRole('heading', { name: 'Create a secret' });
    this.nameInput = this.page.getByPlaceholder('Secret name');
    // the data input is rendered with type="password", so it has no textbox role
    this.dataInput = this.page.getByPlaceholder('Secret data');
    // only rendered when more than one container engine is started
    this.engineDropdown = this.page.getByLabel('Container Engine');
    this.createButton = this.page.getByRole('button', { name: 'Create', exact: true });
    this.cancelButton = this.page.getByRole('button', { name: 'Cancel', exact: true });
    // scoped to the form's tab content so unrelated page alerts are not matched
    this.errorMessage = this.page.getByRole('region', { name: 'Tab Content' }).getByRole('alert');
    // transient error shown when the engine provider is not fully registered yet
    this.providerErrorMessage = this.errorMessage.filter({ hasText: 'no running provider' });
  }

  async fillForm(name: string, data: string): Promise<void> {
    return test.step(`Fill secret creation form for: ${name}`, async () => {
      await playExpect(this.nameInput).toBeVisible();
      await this.nameInput.clear();
      await this.nameInput.fill(name);
      await playExpect(this.nameInput).toHaveValue(name);

      await playExpect(this.dataInput).toBeVisible();
      await this.dataInput.clear();
      await this.dataInput.fill(data);
      await playExpect(this.dataInput).toHaveValue(data);
    });
  }

  /**
   * Selects the Podman connection in the "Container Engine" picker.
   *
   * The picker is only rendered when more than one engine is started (e.g.
   * Docker Desktop alongside Podman). Docker secrets need swarm mode, so the
   * Podman connection must be picked explicitly. The connection name is
   * determined at runtime from the dropdown options instead of being
   * hard-coded.
   */
  async selectPodmanEngineIfNeeded(): Promise<void> {
    return test.step('Select the Podman engine when the engine picker is shown', async () => {
      if (!(await this.engineDropdown.isVisible())) {
        return;
      }

      // the options are rendered inside the dropdown container, i.e. the
      // parent of the labelled trigger button
      const dropdownContainer = this.engineDropdown.locator('..');
      await this.engineDropdown.click();
      // the first button is the trigger, the options follow once opened
      await playExpect(dropdownContainer.getByRole('button').nth(1)).toBeVisible({ timeout: 10_000 });

      const optionButtons = dropdownContainer.getByRole('button');
      const optionCount = await optionButtons.count();
      let podmanOption: Locator | undefined = undefined;
      for (let i = 1; i < optionCount; i++) {
        const option = optionButtons.nth(i);
        if (/podman/i.test(await option.innerText())) {
          podmanOption = option;
          break;
        }
      }
      if (podmanOption === undefined) {
        throw Error('No Podman connection found in the Container Engine picker');
      }
      await podmanOption.click();
      await playExpect(this.engineDropdown).toContainText(/podman/i);
    });
  }

  async createSecret(name: string, data: string): Promise<SecretsPage> {
    return test.step(`Create secret: ${name}`, async () => {
      await this.fillForm(name, data);
      await this.selectPodmanEngineIfNeeded();
      return this.create();
    });
  }

  async create(): Promise<SecretsPage> {
    return test.step('Submit secret creation form', async () => {
      // the renderer can list a started connection before the main process has
      // registered the provider API for it, which makes the create call fail
      // with 'no running provider for the matching container' (thrown by
      // getMatchingContainerProvider). It is the same app-level startup race
      // that PullImagePage.waitForPullCompletion retries for image pulls.
      const maxRetries = 3;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        await playExpect(this.createButton).toBeEnabled();
        await this.createButton.click();

        // on success the form navigates back to the list, on failure it stays
        // open and shows an alert; wait for whichever happens first
        const outcome = await Promise.race([
          this.errorMessage.waitFor({ state: 'visible', timeout: 15_000 }).then(
            () => 'error' as const,
            () => 'timeout' as const,
          ),
          this.heading.waitFor({ state: 'hidden', timeout: 15_000 }).then(
            () => 'navigated' as const,
            () => 'timeout' as const,
          ),
        ]);

        if (outcome === 'navigated') break;

        if (outcome === 'timeout') {
          throw new Error(
            'Creating the secret failed: neither an error appeared nor did the form navigate back to the secrets list',
          );
        }

        if (!(await this.providerErrorMessage.isVisible())) {
          throw new Error(`Creating the secret failed: ${await this.errorMessage.innerText()}`);
        }

        if (attempt === maxRetries) {
          throw new Error(
            `Creating the secret failed with a 'no running provider' error after ${maxRetries} attempts: ${await this.errorMessage.innerText()}`,
          );
        }
        console.log(
          `Create secret failed with 'no running provider' error (attempt ${attempt}/${maxRetries}), retrying...`,
        );
        await this.page.waitForTimeout(2_000);
      }

      const secretsPage = new SecretsPage(this.page);
      await playExpect(secretsPage.heading).toBeVisible({ timeout: 10_000 });
      return secretsPage;
    });
  }

  async cancel(): Promise<SecretsPage> {
    return test.step('Cancel secret creation', async () => {
      await playExpect(this.cancelButton).toBeEnabled();
      await this.cancelButton.click();
      const secretsPage = new SecretsPage(this.page);
      await playExpect(secretsPage.heading).toBeVisible();
      return secretsPage;
    });
  }
}
