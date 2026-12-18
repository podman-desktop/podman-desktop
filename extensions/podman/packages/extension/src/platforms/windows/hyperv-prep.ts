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

import type { Disposable, TelemetryLogger } from '@podman-desktop/api';
import { commands, context, ProgressLocation, window } from '@podman-desktop/api';
import { inject, injectable, postConstruct, preDestroy } from 'inversify';
import { gte, valid } from 'semver';

import {
  HYPERV_PREP_COMMAND,
  HYPERV_PREP_NOT_APPLIED_KEY,
  HYPERV_PREP_RELOGIN_MESSAGE,
  HYPERV_PREP_SUPPORTED_KEY,
} from '/@/constants';
import { TelemetryLoggerSymbol } from '/@/inject/symbols';
import { PodmanProvider } from '/@/providers/podman-provider';
import { PodmanBinary } from '/@/utils/podman-binary';
import { execPodman } from '/@/utils/util';

export enum HyperVPrepStatus {
  NOT_APPLIED = 'notApplied',
  APPLIED = 'applied',
}

export interface HyperVPrepOptions {
  telemetryEvent?: string;
  showCompletionMessage?: boolean;
}

@injectable()
export class HyperVPrep {
  private static readonly PODMAN_MINIMUM_VERSION = '6.0.0';
  // first podman release defaulting --mounts to the number of default machine volumes
  private static readonly PODMAN_DEFAULT_MOUNTS_VERSION = '6.2.2';
  private static readonly MEMBERSHIP_HEADER = 'hyper-v administrators group membership:';

  @inject(PodmanBinary)
  private readonly podmanBinary!: PodmanBinary;

  @inject(PodmanProvider)
  private readonly podmanProvider!: PodmanProvider;

  @inject(TelemetryLoggerSymbol)
  private readonly telemetryLogger!: TelemetryLogger;

  #updateVersionListener: Disposable | undefined;
  #command: Disposable | undefined;
  #preparedThisSession = false;

  @postConstruct()
  async init(): Promise<void> {
    this.#command = commands.registerCommand(HYPERV_PREP_COMMAND, () => this.prepare());
    this.#updateVersionListener = this.podmanProvider.provider.onDidUpdateVersion(() => {
      // listeners are called in registration order and this one is registered before the one
      // invalidating the cache in extension.ts, so drop the cached version before reading it
      this.podmanBinary.invalidate();
      this.refreshContext().catch(console.error);
    });
    await this.refreshContext();
  }

  @preDestroy()
  dispose(): void {
    this.#updateVersionListener?.dispose();
    this.#updateVersionListener = undefined;
    this.#command?.dispose();
    this.#command = undefined;
  }

  async isSupported(): Promise<boolean> {
    const binaryInfo = await this.podmanBinary.getBinaryInfo();
    if (!binaryInfo) {
      return false;
    }

    const version = valid(binaryInfo.version);
    return version !== null && gte(version, HyperVPrep.PODMAN_MINIMUM_VERSION);
  }

  async getStatus(): Promise<HyperVPrepStatus> {
    const result = await execPodman(['system', 'hyperv-prep', '--status']);
    return this.parseStatus(result.stdout);
  }

  async isCurrentUserHyperVAdminGroupMember(): Promise<boolean> {
    try {
      if (!(await this.isSupported())) {
        return false;
      }

      return (await this.getStatus()) === HyperVPrepStatus.APPLIED;
    } catch (error: unknown) {
      this.telemetryLogger.logError('hypervPrepStatusCheckFailed', { error });
      console.warn('Unable to check Hyper-V group membership', error);
      return false;
    }
  }

  /**
   * Parses output from `podman system hyperv-prep --status`, for example:
   * ```text
   * Hyper-V vsock registry entries:
   *   No vsock registry entries found.
   * Hyper-V Administrators group membership:
   *   Current user is NOT a member
   * ```
   */
  protected parseStatus(stdout: string): HyperVPrepStatus {
    const lines = stdout.split(/\r?\n/).map(line => line.trim());
    const membershipHeaderIndex = lines.findIndex(line => line.toLowerCase() === HyperVPrep.MEMBERSHIP_HEADER);
    const membership =
      membershipHeaderIndex === -1 ? undefined : lines.slice(membershipHeaderIndex + 1).find(line => line.length > 0);
    const isGroupMember = membership?.toLowerCase() === 'current user is a member';

    return isGroupMember ? HyperVPrepStatus.APPLIED : HyperVPrepStatus.NOT_APPLIED;
  }

  async refreshContext(): Promise<HyperVPrepStatus | undefined> {
    const supported = await this.isSupported();
    context.setValue(HYPERV_PREP_SUPPORTED_KEY, supported);

    if (!supported) {
      context.setValue(HYPERV_PREP_NOT_APPLIED_KEY, false);
      return undefined;
    }

    let status: HyperVPrepStatus | undefined;
    try {
      status = await this.getStatus();
    } catch (error: unknown) {
      this.telemetryLogger.logError('hypervPrepStatusCheckFailed', { error });
      console.error('Failed to run podman system hyperv-prep --status', error);
    }

    context.setValue(HYPERV_PREP_NOT_APPLIED_KEY, status !== HyperVPrepStatus.APPLIED && !this.#preparedThisSession);
    return status;
  }

  protected async run(): Promise<void> {
    const args = ['system', 'hyperv-prep'];
    const binaryInfo = await this.podmanBinary.getBinaryInfo();
    const version = valid(binaryInfo?.version ?? '');
    // podman < 6.2.2 defaults --mounts to 2, but Hyper-V machines need 3 Fileserver vsock entries
    if (!version || !gte(version, HyperVPrep.PODMAN_DEFAULT_MOUNTS_VERSION)) {
      args.push('--mounts', '3');
    }
    await execPodman(args, undefined, { isAdmin: true });
  }

  /**
   * Runs the Hyper-V preparation flow.
   * @returns `true` when Hyper-V is prepared (already applied or prepared successfully), `false` otherwise.
   */
  async prepare(options: HyperVPrepOptions = {}): Promise<boolean> {
    const { telemetryEvent = HYPERV_PREP_COMMAND, showCompletionMessage = true } = options;
    if (!(await this.isSupported())) {
      await window.showInformationMessage(
        `Hyper-V preparation requires Podman ${HyperVPrep.PODMAN_MINIMUM_VERSION} or later.`,
      );
      return false;
    }

    try {
      const currentStatus = await this.getStatus();
      if (currentStatus === HyperVPrepStatus.APPLIED) {
        if (showCompletionMessage) {
          await window.showInformationMessage('Hyper-V preparation is already applied.');
        }
        await this.refreshContext();
        return true;
      }
    } catch (error) {
      console.error('Hyper-V preparation status check failed', error);
      this.telemetryLogger.logError('hypervPrepStatusCheckFailed', { error });
      const message = this.getErrorMessage(error, 'Unknown error while checking Hyper-V preparation status.');
      await window.showErrorMessage(`Hyper-V preparation status check failed: ${message}`);
      return false;
    }

    const confirmation = await window.showInformationMessage(
      'Prepare Hyper-V now? Administrator approval (UAC) is required.',
      'Yes',
      'No',
    );
    if (confirmation !== 'Yes') {
      return false;
    }

    try {
      await window.withProgress(
        {
          location: ProgressLocation.TASK_WIDGET,
          title: 'Preparing Hyper-V',
        },
        () => this.run(),
      );
    } catch (error) {
      console.error('Hyper-V preparation failed', error);
      this.telemetryLogger.logError('hypervPrepFailed', { error });
      const message = this.getErrorMessage(error, 'Unknown error while preparing Hyper-V.');
      await window.showErrorMessage(`Hyper-V preparation failed: ${message}`);
      return false;
    }

    this.#preparedThisSession = true;
    const updatedStatus = await this.refreshContext();
    this.telemetryLogger.logUsage(telemetryEvent, { status: updatedStatus ?? 'unknown' });
    if (!showCompletionMessage) {
      return true;
    }

    if (!updatedStatus) {
      await window.showInformationMessage(
        `Hyper-V preparation completed successfully, but the status could not be confirmed.\n\n${HYPERV_PREP_RELOGIN_MESSAGE}`,
      );
      return true;
    }

    await window.showInformationMessage(
      `Hyper-V preparation completed successfully.\n\n${HYPERV_PREP_RELOGIN_MESSAGE}`,
    );
    return true;
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (
      error instanceof Error &&
      'stderr' in error &&
      typeof error.stderr === 'string' &&
      error.stderr.trim().length > 0
    ) {
      return error.stderr;
    }

    return error instanceof Error ? error.message || fallback : fallback;
  }
}
