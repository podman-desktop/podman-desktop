/**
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
 */

import type { ProviderInfo } from '@desktop-framework/api';

/**
 * Derives the display status of a provider: pending update wins,
 * then the first connection of any kind, then the provider status itself.
 */
export class ProviderDisplayStatus {
  readonly value: string;

  constructor(provider: ProviderInfo) {
    if (provider.updateInfo?.version) {
      this.value = 'Update available';
    } else if (provider.containerConnections.length > 0) {
      this.value = provider.containerConnections[0].status;
    } else if (provider.kubernetesConnections.length > 0) {
      this.value = provider.kubernetesConnections[0].status;
    } else if (provider.vmConnections.length > 0) {
      this.value = provider.vmConnections[0].status;
    } else {
      this.value = provider.status;
    }
  }
}
