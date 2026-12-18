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

import type { ProviderStatus } from '@desktop-framework/extension-api';

export interface ConnectionStatusPresentation {
  readonly name: string;
  readonly color: string;
  readonly icon?: string;
  readonly spinner?: boolean;
}

/**
 * How a connection status is presented: a human-readable name, a colour,
 * and either a Font Awesome icon or a spinner.
 *
 * Instances are interned: use {@link ConnectionStatusDisplay.of} rather than constructing.
 */
export class ConnectionStatusDisplay implements ConnectionStatusPresentation {
  readonly name: string;
  readonly color: string;
  readonly icon?: string;
  readonly spinner?: boolean;

  private constructor(row: ConnectionStatusPresentation) {
    this.name = row.name;
    this.color = row.color;
    this.icon = row.icon;
    this.spinner = row.spinner;
  }

  private static readonly RUNNING = new ConnectionStatusDisplay({
    name: 'Running',
    color: 'text-[var(--pd-status-running)]',
    icon: 'fa-regular fa-circle-check',
  });

  private static readonly OFF = new ConnectionStatusDisplay({
    name: 'Off',
    color: 'text-[var(--pd-status-stopped)]',
    icon: 'fa-regular fa-circle-dot',
  });

  private static readonly UNKNOWN = new ConnectionStatusDisplay({
    name: 'Unknown',
    color: 'text-[var(--pd-status-unknown)]',
    icon: 'fa-regular fa-circle-question',
  });

  private static readonly DISPLAYS: Record<ProviderStatus, ConnectionStatusDisplay> = {
    ready: ConnectionStatusDisplay.RUNNING,
    started: ConnectionStatusDisplay.RUNNING,
    stopped: ConnectionStatusDisplay.OFF,
    configured: new ConnectionStatusDisplay({ name: 'Off', color: 'text-[var(--pd-status-stopped)]' }),
    error: new ConnectionStatusDisplay({
      name: 'Error',
      color: 'text-[var(--pd-status-terminated)]',
      icon: 'fa-regular fa-circle-xmark',
    }),
    starting: new ConnectionStatusDisplay({
      name: 'Starting',
      color: 'text-[var(--pd-status-starting)]',
      spinner: true,
    }),
    stopping: new ConnectionStatusDisplay({
      name: 'Stopping',
      color: 'text-[var(--pd-status-terminated)]',
      spinner: true,
    }),
    'not-installed': new ConnectionStatusDisplay({
      name: 'Not installed',
      color: 'text-[var(--pd-status-not-running)]',
      icon: 'fa fa-exclamation-triangle',
    }),
    installed: new ConnectionStatusDisplay({
      name: 'Installed but not ready',
      color: 'text-[var(--pd-status-not-running)]',
    }),
    configuring: new ConnectionStatusDisplay({ name: 'Configuring', color: 'text-[var(--pd-status-not-running)]' }),
    unknown: ConnectionStatusDisplay.UNKNOWN,
  };

  static of(status: string): ConnectionStatusDisplay {
    return Object.hasOwn(ConnectionStatusDisplay.DISPLAYS, status)
      ? ConnectionStatusDisplay.DISPLAYS[status as ProviderStatus]
      : ConnectionStatusDisplay.UNKNOWN;
  }
}
