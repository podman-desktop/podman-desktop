/**********************************************************************
 * Copyright (C) 2024 Red Hat, Inc.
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
import { VolumesPage } from './volumes-page';

export class CreateVolumePage extends BasePage {
  readonly dialog: Locator;
  readonly heading: Locator;
  readonly volumeNameBox: Locator;
  readonly closeButton: Locator;
  readonly createVolumeButton: Locator;
  readonly providerChoice: Locator;

  constructor(page: Page) {
    super(page);
    this.dialog = this.page.getByRole('dialog', { name: 'Create volume', exact: true });
    this.heading = this.dialog.getByRole('heading', { name: 'Create volume' });
    this.volumeNameBox = this.dialog.getByRole('textbox', {
      name: 'Volume name',
    });
    this.closeButton = this.dialog.getByRole('button', { name: 'Close' });
    this.createVolumeButton = this.dialog.getByRole('button', { name: 'Create', exact: true });
    this.providerChoice = this.dialog.getByLabel('Provider Choice');
  }

  async selectContainerEngine(connectionName: string): Promise<void> {
    return test.step(`Select container engine: ${connectionName}`, async () => {
      await playExpect(this.providerChoice).toBeVisible();
      await this.providerChoice.selectOption({ label: connectionName });
    });
  }

  async createVolume(name: string, connectionName?: string): Promise<VolumesPage> {
    return test.step(`Create volume ${name}`, async () => {
      await playExpect(this.dialog).toBeVisible();
      await this.volumeNameBox.fill(name);
      if (connectionName) await this.selectContainerEngine(connectionName);
      await playExpect(this.createVolumeButton).toBeEnabled();
      await this.createVolumeButton.click();
      await playExpect(this.dialog).toBeHidden({ timeout: 30_000 });
      return new VolumesPage(this.page);
    });
  }
}
