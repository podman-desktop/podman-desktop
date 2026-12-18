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

import { access } from 'node:fs/promises';

import type { TelemetryLogger } from '@podman-desktop/api';
import { configuration } from '@podman-desktop/api';
import { inject, injectable } from 'inversify';

import { TelemetryLoggerSymbol } from '/@/inject/symbols';

/**
 * Waits for the Linux podman socket created by `podman system service`.
 * The timeout is read from the `podman.linux.socketWaitTimeout` setting.
 */
@injectable()
export class LinuxSocketWaiter {
  protected static readonly CONFIGURATION_SECTION = 'podman';
  protected static readonly TIMEOUT_SETTING = 'linux.socketWaitTimeout';
  protected static readonly DEFAULT_TIMEOUT_SECONDS = 5;
  protected static readonly POLL_INTERVAL_MS = 100;
  protected static readonly TELEMETRY_EVENT = 'podman.linux.socketWait';

  @inject(TelemetryLoggerSymbol)
  private readonly telemetryLogger!: TelemetryLogger;

  /**
   * @returns true if the socket exists before the timeout, false otherwise
   */
  async waitForSocket(socketPath: string): Promise<boolean> {
    // report how long podman system service takes to create the socket, to tune the default timeout
    const startTime = Date.now();
    let found = false;
    try {
      const timeoutSeconds = this.getTimeoutSeconds();
      const attempts = Math.ceil((timeoutSeconds * 1000) / LinuxSocketWaiter.POLL_INTERVAL_MS);
      for (let i = 0; i < attempts; i++) {
        if (await this.socketExists(socketPath)) {
          found = true;
          return true;
        }
        await new Promise(resolve => setTimeout(resolve, LinuxSocketWaiter.POLL_INTERVAL_MS));
      }
      console.error(
        'Podman extension:',
        `Could not find the socket at ${socketPath} after ${timeoutSeconds}s (setting ${LinuxSocketWaiter.CONFIGURATION_SECTION}.${LinuxSocketWaiter.TIMEOUT_SETTING}). The command podman system service --time=0 did not work to start the podman socket.`,
      );
      return false;
    } finally {
      this.telemetryLogger.logUsage(LinuxSocketWaiter.TELEMETRY_EVENT, { found, durationMs: Date.now() - startTime });
    }
  }

  protected getTimeoutSeconds(): number {
    const timeoutSeconds = configuration
      .getConfiguration(LinuxSocketWaiter.CONFIGURATION_SECTION)
      .get<number>(LinuxSocketWaiter.TIMEOUT_SETTING, LinuxSocketWaiter.DEFAULT_TIMEOUT_SECONDS);
    // settings.json can be edited by hand: ignore values the settings page would reject
    if (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0) {
      console.warn(
        'Podman extension:',
        `Ignoring invalid value ${String(timeoutSeconds)} for ${LinuxSocketWaiter.CONFIGURATION_SECTION}.${LinuxSocketWaiter.TIMEOUT_SETTING}, using ${LinuxSocketWaiter.DEFAULT_TIMEOUT_SECONDS}s.`,
      );
      return LinuxSocketWaiter.DEFAULT_TIMEOUT_SECONDS;
    }
    return timeoutSeconds;
  }

  protected async socketExists(socketPath: string): Promise<boolean> {
    try {
      await access(socketPath);
      return true;
    } catch {
      // expected while the service is starting: not logged as it is polled every 100ms
      return false;
    }
  }
}
