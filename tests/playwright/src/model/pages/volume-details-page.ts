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

import { VolumeState } from '/@/model/core/states';
import { handleConfirmationDialog } from '/@/utility/operations';

import { ContainerDetailsPage } from './container-details-page';
import { DetailsPage } from './details-page';
import { VolumesPage } from './volumes-page';

export class VolumeDetailsPage extends DetailsPage {
  readonly deleteButton: Locator;

  static readonly SUMMARY_TAB = 'Summary';

  constructor(page: Page, name: string) {
    super(page, name);
    this.deleteButton = this.controlActions.getByRole('button', {
      name: 'Delete Volume',
    });
  }

  async isUsed(): Promise<boolean> {
    return (await this.header.getByTitle(VolumeState.Used, { exact: true }).count()) > 0;
  }

  async openContainerDetails(containerName: string): Promise<ContainerDetailsPage> {
    return test.step(`Open details of container ${containerName} using the volume`, async () => {
      await this.activateTab(VolumeDetailsPage.SUMMARY_TAB);
      const containerLink = this.tabContent.getByRole('link', { name: containerName, exact: true });
      await playExpect(containerLink).toBeVisible();
      await containerLink.click();
      return new ContainerDetailsPage(this.page, containerName);
    });
  }

  async deleteVolume(): Promise<VolumesPage> {
    return test.step('Delete Volume', async () => {
      await playExpect(this.deleteButton).toBeEnabled();
      await this.deleteButton.click();
      await handleConfirmationDialog({ page: this.page, dialogTitle: 'Delete Volume?', buttonName: 'Delete' });
      return new VolumesPage(this.page);
    });
  }
}
