/*********************************************************************
 * Copyright (C) 2025-2026 Red Hat, Inc.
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
 ********************************************************************/

import type { ExtensionContext, TelemetryLogger } from '@podman-desktop/api';
import { env } from '@podman-desktop/api';
import type { Container as InversifyContainer } from 'inversify';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { PodmanCleanupMacOS } from '/@/cleanup/podman-cleanup-macos';
import { PodmanCleanupWindows } from '/@/cleanup/podman-cleanup-windows';
import { DarwinSocketCompatibility } from '/@/compatibility-mode/darwin-socket-compatibility';
import { SocketCompatibility } from '/@/compatibility-mode/socket-compatibility';
import { LinuxSocketWaiter } from '/@/helpers/linux-socket-waiter';
import { WslHelper } from '/@/helpers/wsl-helper';
import { Installer } from '/@/installer/installer';
import { MacOSInstaller } from '/@/installer/mac-os-installer';
import { WinInstaller } from '/@/installer/win-installer';
import { HyperVPrep } from '/@/platforms/windows/hyperv-prep';
import { HyperVPrepOnboarding } from '/@/platforms/windows/hyperv-prep-onboarding';
import { WSLPodmanVersionNotification } from '/@/platforms/windows/wsl-podman-version-notification';
import { ExtensionNotifications } from '/@/utils/notifications';
import { PodmanMachineLifecycle } from '/@/utils/podman-machine-lifecycle';
import { RosettaProvisioner } from '/@/utils/rosetta';

import { InversifyBinding } from './inversify-binding';
import { ExtensionContextSymbol, ProviderCleanupSymbol, StartupService, TelemetryLoggerSymbol } from './symbols';

vi.mock(import('/@/platforms/windows/hyperv-prep'));
vi.mock(import('/@/platforms/windows/hyperv-prep-onboarding'));
vi.mock(import('/@/platforms/windows/wsl-podman-version-notification'));

const extensionContextMock = {} as ExtensionContext;
const telemetryLoggerMock = {} as TelemetryLogger;

describe('inversifyBinding', () => {
  let inversifyBinding: InversifyBinding;

  beforeEach(() => {
    vi.resetAllMocks();
    inversifyBinding = new InversifyBinding(extensionContextMock, telemetryLoggerMock);

    vi.mocked(env).isWindows = false;
    vi.mocked(env).isMac = false;
    vi.mocked(env).isLinux = false;
  });

  test('should initialize bindings correctly', async () => {
    // Initialize bindings
    const container: InversifyContainer = await inversifyBinding.init();

    expect(container.get(ExtensionContextSymbol)).toBe(extensionContextMock);
    expect(container.get(TelemetryLoggerSymbol)).toBe(telemetryLoggerMock);
  });

  test('should bind RosettaProvisioner', async () => {
    const container: InversifyContainer = await inversifyBinding.init();

    const value = container.get(RosettaProvisioner);
    expect(value).toBeInstanceOf(RosettaProvisioner);
  });

  test('should bind LinuxSocketWaiter as a singleton', async () => {
    const container: InversifyContainer = await inversifyBinding.init();

    const first = container.get(LinuxSocketWaiter);
    expect(first).toBeInstanceOf(LinuxSocketWaiter);
    expect(container.get(LinuxSocketWaiter)).toBe(first);
  });

  test('should bind WslHelper as a singleton', async () => {
    const container: InversifyContainer = await inversifyBinding.init();

    const first = container.get(WslHelper);
    const second = container.get(WslHelper);

    expect(first).toBeInstanceOf(WslHelper);
    expect(first).toBe(second);
  });

  test('should bind PodmanMachineLifecycle as a singleton', async () => {
    const container: InversifyContainer = await inversifyBinding.init();

    const first = container.get(PodmanMachineLifecycle);
    const second = container.get(PodmanMachineLifecycle);

    expect(first).toBeInstanceOf(PodmanMachineLifecycle);
    expect(first).toBe(second);
  });

  test('should bind ExtensionNotifications as a singleton', async () => {
    const container: InversifyContainer = await inversifyBinding.init();

    const first = container.get(ExtensionNotifications);

    expect(first).toBeInstanceOf(ExtensionNotifications);
    expect(container.get(ExtensionNotifications)).toBe(first);
  });

  describe('windows', () => {
    let container: InversifyContainer;
    beforeEach(async () => {
      vi.mocked(env).isWindows = true;
      container = await inversifyBinding.init();
    });

    test('InversifyBinding#init should bind WinInstaller for Installer', async () => {
      const value = container.get(Installer);
      expect(value).not.toBeUndefined();

      expect(value).toBeInstanceOf(WinInstaller);
    });

    test('InversifyBinding#init should bind PodmanCleanupWindows for ProviderCleanupSymbol', async () => {
      const value = container.get(ProviderCleanupSymbol);
      expect(value).not.toBeUndefined();

      expect(value).toBeInstanceOf(PodmanCleanupWindows);
    });

    test('InversifyBinding#init should bind HyperVPrep', async () => {
      expect(container.isBound(HyperVPrep)).toBeTruthy();
    });

    test('InversifyBinding#init should register HyperVPrep, WSLPodmanVersionNotification and HyperVPrepOnboarding as startup services', async () => {
      const startupServices = await container.getAllAsync(StartupService);

      expect(startupServices).toEqual([
        container.get(HyperVPrep),
        container.get(WSLPodmanVersionNotification),
        container.get(HyperVPrepOnboarding),
      ]);
    });

    test('InversifyBinding#init should not bind SocketCompatibility', async () => {
      expect(container.isBound(SocketCompatibility)).toBeFalsy();
    });
  });

  describe('macos', () => {
    let container: InversifyContainer;
    beforeEach(async () => {
      vi.mocked(env).isMac = true;
      container = await inversifyBinding.init();
    });

    test('InversifyBinding#init should bind MacOSInstaller for Installer', async () => {
      const value = container.get(Installer);
      expect(value).not.toBeUndefined();

      expect(value).toBeInstanceOf(MacOSInstaller);
    });

    test('InversifyBinding#init should bind PodmanCleanupMacOS for ProviderCleanupSymbol', async () => {
      const value = container.get(ProviderCleanupSymbol);
      expect(value).not.toBeUndefined();

      expect(value).toBeInstanceOf(PodmanCleanupMacOS);
    });

    test('InversifyBinding#init should bind DarwinSocketCompatibility for SocketCompatibility as a singleton', async () => {
      const first = container.get(SocketCompatibility);

      expect(first).toBeInstanceOf(DarwinSocketCompatibility);
      expect(container.get(SocketCompatibility)).toBe(first);
    });

    test('InversifyBinding#init should not bind HyperVPrep', async () => {
      expect(container.isBound(HyperVPrep)).toBeFalsy();
    });

    test('InversifyBinding#init should not bind WSLPodmanVersionNotification', async () => {
      expect(container.isBound(WSLPodmanVersionNotification)).toBeFalsy();
    });

    test('InversifyBinding#init should not bind HyperVPrepOnboarding', async () => {
      expect(container.isBound(HyperVPrepOnboarding)).toBeFalsy();
    });

    test('InversifyBinding#init should not register any startup service', async () => {
      expect(await container.getAllAsync(StartupService)).toEqual([]);
    });
  });

  describe('linux', () => {
    let container: InversifyContainer;
    beforeEach(async () => {
      vi.mocked(env).isLinux = true;
      container = await inversifyBinding.init();
    });

    test('InversifyBinding#init should not provide any binding for Installer', async () => {
      expect(() => {
        container.get(Installer);
      }).toThrowError('No bindings found for service: "Symbol(Installer)"');
    });

    test('InversifyBinding#init should not provide any binding for ProviderCleanupSymbol', async () => {
      expect(() => {
        container.get(ProviderCleanupSymbol);
      }).toThrowError('No bindings found for service: "Symbol(ProviderCleanup)"');
    });

    test('InversifyBinding#init should not bind SocketCompatibility', async () => {
      expect(container.isBound(SocketCompatibility)).toBeFalsy();
    });

    test('InversifyBinding#init should not bind HyperVPrep', async () => {
      expect(container.isBound(HyperVPrep)).toBeFalsy();
    });

    test('InversifyBinding#init should not bind WSLPodmanVersionNotification', async () => {
      expect(container.isBound(WSLPodmanVersionNotification)).toBeFalsy();
    });

    test('InversifyBinding#init should not register any startup service', async () => {
      expect(await container.getAllAsync(StartupService)).toEqual([]);
    });
  });
});
