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

import { handleConfirmationDialog } from '/@/utility/operations';

import { CreateSecretPage } from './create-secret-page';
import { MainPage } from './main-page';
import { SecretDetailsPage } from './secret-details-page';

export class SecretsPage extends MainPage {
  readonly createSecretButton: Locator;
  readonly deleteSelectedButton: Locator;

  constructor(page: Page) {
    super(page, 'secrets');
    this.createSecretButton = this.additionalActions.getByRole('button', { name: 'Create' });
    this.deleteSelectedButton = this.bottomAdditionalActions.getByRole('button', {
      name: /Delete \d+ selected items/,
    });
  }

  async getSecretRowByName(name: string): Promise<Locator | undefined> {
    return this.getRowByName(name);
  }

  async secretExists(name: string): Promise<boolean> {
    return test.step(`Check if secret: ${name} exists`, async () => {
      const result = await this.getSecretRowByName(name);
      return result !== undefined;
    });
  }

  async openCreateSecret(): Promise<CreateSecretPage> {
    return test.step('Open Create Secret page', async () => {
      await playExpect(this.createSecretButton).toBeEnabled();
      await this.createSecretButton.click();
      const createSecretPage = new CreateSecretPage(this.page);
      await playExpect(createSecretPage.heading).toBeVisible();
      return createSecretPage;
    });
  }

  async createSecret(name: string, data: string): Promise<SecretsPage> {
    return test.step(`Create secret: ${name}`, async () => {
      const createSecretPage = await this.openCreateSecret();
      return createSecretPage.createSecret(name, data);
    });
  }

  async deleteSecret(secretName: string, confirm = true): Promise<SecretsPage> {
    return test.step(`Delete secret: ${secretName}`, async () => {
      const secretRow = await this.getSecretRowByName(secretName);
      if (secretRow === undefined) {
        throw Error(`Secret: ${secretName} does not exist`);
      }
      const deleteButton = secretRow.getByRole('button', { name: 'Delete Secret' });
      await playExpect(deleteButton).toBeEnabled();
      await deleteButton.click();
      await handleConfirmationDialog({
        page: this.page,
        dialogTitle: 'Delete Secret?',
        buttonName: confirm ? 'Delete' : 'Cancel',
      });
      return this;
    });
  }

  async selectSecrets(names: string[]): Promise<void> {
    return test.step(`Select secrets: ${names.join(', ')}`, async () => {
      for (const name of names) {
        const secretRow = await this.getSecretRowByName(name);
        if (secretRow === undefined) {
          throw Error(`Secret: ${name} does not exist`);
        }
        const checkbox = secretRow.getByRole('checkbox');
        await playExpect(checkbox).toBeEnabled();
        await checkbox.check();
        await playExpect(checkbox).toBeChecked();
      }
    });
  }

  async deleteSelectedSecrets(): Promise<SecretsPage> {
    return test.step('Delete selected secrets', async () => {
      await playExpect(this.deleteSelectedButton).toBeEnabled();
      await this.deleteSelectedButton.click();
      await handleConfirmationDialog({ page: this.page, dialogTitle: 'Delete Secrets?', buttonName: 'Delete' });
      return this;
    });
  }

  async openSecretDetails(secretName: string): Promise<SecretDetailsPage> {
    return test.step(`Open secret details: ${secretName}`, async () => {
      const secretRow = await this.getSecretRowByName(secretName);
      if (secretRow === undefined) {
        throw Error(`Secret: ${secretName} does not exist`);
      }
      const secretNameButton = secretRow.getByRole('button', { name: secretName, exact: true });
      await playExpect(secretNameButton).toBeEnabled();
      await secretNameButton.click();
      return new SecretDetailsPage(this.page, secretName);
    });
  }

  /**
   * Returns the number of table rows listing the given secret name.
   */
  async getSecretRowCount(name: string): Promise<number> {
    return test.step(`Count rows of secret: ${name}`, async () => {
      return await this.rowTable.getByRole('row', { name, exact: true }).count();
    });
  }

  /**
   * Returns the index of the secret's row within the table, skipping the
   * header row, or -1 when the secret is not listed.
   */
  async getSecretRowIndex(name: string): Promise<number> {
    return test.step(`Get table row index of secret: ${name}`, async () => {
      const rows = this.rowTable.getByRole('row');
      const rowCount = await rows.count();
      for (let i = 1; i < rowCount; i++) {
        // each row carries the secret name as its aria-label
        if ((await rows.nth(i).getAttribute('aria-label')) === name) return i;
      }
      return -1;
    });
  }

  /**
   * Returns the trimmed text of the given cell of the secret's row.
   * Cells: [expander, checkbox, name, created at, environment, actions]
   */
  async getSecretCellText(name: string, cellIndex: number): Promise<string> {
    return test.step(`Get cell ${cellIndex} text of secret: ${name}`, async () => {
      const secretRow = await this.getSecretRowByName(name);
      if (secretRow === undefined) {
        throw Error(`Secret: ${name} does not exist`);
      }
      return (await secretRow.getByRole('cell').nth(cellIndex).innerText()).trim();
    });
  }

  /**
   * Clears the name search and, when visible, the environment filter.
   *
   * The search term is backed by a module-level store and the environment
   * filter survives re-navigating to the same page, so both must be reset
   * before asserting on the full list or looking up a row by name.
   */
  async clearSearch(): Promise<void> {
    return test.step('Clear search and environment filters on secrets page', async () => {
      await playExpect(this.searchInput).toBeVisible();
      await this.searchInput.clear();
      await playExpect(this.searchInput).toHaveValue('');
      if (await this.isEnvironmentFilterVisible()) {
        await this.clearFilterByEnvironment();
      }
    });
  }
}
