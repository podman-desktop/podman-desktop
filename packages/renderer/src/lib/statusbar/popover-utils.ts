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

import {
  NavigationPage,
  type ProviderConnectionInfo,
  type ProviderContainerConnectionInfo,
  type ProviderInfo,
} from '@desktop-framework/api';
import type { IConfigurationPropertyRecordedSchema } from '@desktop-framework/api/configuration';
import type { ConfigurationScope } from '@desktop-framework/extension-api';

import { getConnectionStatusConfig, STATUS_TEXT_CLASS } from '/@/lib/dashboard/system-overview-utils.svelte';
import type {
  ConnectionResourceMetric,
  ConnectionResourceMetrics,
} from '/@/lib/preferences/connection-resource-metrics';
import type { IProviderConnectionConfigurationPropertyRecorded } from '/@/lib/preferences/Util';
import { handleNavigation } from '/@/navigation';

export interface ConnectionEntry {
  connection: ProviderConnectionInfo;
  provider: ProviderInfo;
  label: string;
}

export interface ConnectionGroup {
  label: string;
  items: ConnectionEntry[];
}

export class PopoverUtils {
  static readonly STATUS_TEXT_CLASS: typeof STATUS_TEXT_CLASS = {
    ...STATUS_TEXT_CLASS,
    progressing: 'text-[var(--pd-status-progressing)]',
  };

  private static readonly ARROW_EDGE_MARGIN = 20;

  private readonly groupOrder = ['Error', 'Starting', 'Stopping', 'Running', 'Stopped'];

  getEntries(providers: ProviderInfo[]): ConnectionEntry[] {
    return providers.flatMap(provider =>
      [...provider.containerConnections, ...provider.kubernetesConnections, ...provider.vmConnections].map(
        connection => ({
          connection,
          provider,
          label: getConnectionStatusConfig(connection.status, provider, connection.error).label,
        }),
      ),
    );
  }

  groupEntries(entries: ConnectionEntry[]): ConnectionGroup[] {
    return [...new Set(entries.map(entry => entry.label))]
      .toSorted((a, b) => this.getGroupRank(a) - this.getGroupRank(b))
      .map(label => ({ label, items: entries.filter(entry => entry.label === label) }));
  }

  getStartedContainerEntries(
    entries: ConnectionEntry[],
  ): Array<ConnectionEntry & { connection: ProviderContainerConnectionInfo }> {
    return entries.filter(
      (entry): entry is ConnectionEntry & { connection: ProviderContainerConnectionInfo } =>
        entry.connection.connectionType === 'container' && entry.connection.status === 'started',
    );
  }

  aggregateMetrics(list: ConnectionResourceMetrics[]): ConnectionResourceMetrics | undefined {
    const sum = (key: keyof ConnectionResourceMetrics): ConnectionResourceMetric | undefined => {
      const items = list.flatMap(metrics => (metrics[key] ? [metrics[key]] : []));
      if (items.length === 0) return undefined;
      const total = items.reduce((acc, item) => acc + item.total, 0);
      const used = items.reduce((acc, item) => acc + item.used, 0);
      return { total, used, usagePercent: total > 0 ? (used / total) * 100 : 0 };
    };
    const cpu = sum('cpu');
    const memory = sum('memory');
    const disk = sum('disk');
    return cpu || memory || disk ? { cpu, memory, disk } : undefined;
  }

  navigateToConnection(provider: ProviderInfo, connection: ProviderConnectionInfo): void {
    switch (connection.connectionType) {
      case 'container':
        handleNavigation({
          page: NavigationPage.CONTAINER_CONNECTION,
          parameters: {
            provider: provider.internalId,
            name: connection.name,
            socketPath: connection.endpoint.socketPath,
          },
        });
        break;
      case 'kubernetes':
        handleNavigation({
          page: NavigationPage.KUBERNETES_CONNECTION,
          parameters: { provider: provider.internalId, apiURL: connection.endpoint.apiURL },
        });
        break;
      case 'vm':
        handleNavigation({
          page: NavigationPage.VM_CONNECTION,
          parameters: { provider: provider.internalId, name: connection.name },
        });
        break;
    }
  }

  async getResourceConfiguration(
    keys: IConfigurationPropertyRecordedSchema[],
    provider: ProviderInfo,
    connection: ProviderContainerConnectionInfo,
  ): Promise<IProviderConnectionConfigurationPropertyRecorded[]> {
    try {
      return await Promise.all(
        keys.map(async key => ({
          ...key,
          value: key.id
            ? await window.getConfigurationValue(key.id, connection as unknown as ConfigurationScope)
            : undefined,
          connection: connection.name,
          providerId: provider.internalId,
        })),
      );
    } catch (error: unknown) {
      console.error(`Error fetching resource usage of connection ${connection.name}:`, error);
      return [];
    }
  }

  // arrow offset inside the popover, pointing at the reference center and kept away from the rounded corners
  getArrowLeft(reference: DOMRect, popoverLeft: number, popoverWidth: number): number {
    const center = Math.round(reference.left + reference.width / 2 - popoverLeft);
    return Math.min(Math.max(center, PopoverUtils.ARROW_EDGE_MARGIN), popoverWidth - PopoverUtils.ARROW_EDGE_MARGIN);
  }

  // the status bar forces a dark theme on its subtree, so the popover is moved out to follow the app theme
  portal = (node: HTMLElement): { destroy: () => void } => {
    document.body.appendChild(node);
    return { destroy: (): void => node.remove() };
  };

  private getGroupRank(label: string): number {
    const index = this.groupOrder.indexOf(label);
    return index === -1 ? this.groupOrder.length : index;
  }
}
