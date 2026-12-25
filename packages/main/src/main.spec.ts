/**********************************************************************
 * Copyright (C) 2025 Red Hat, Inc.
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
import type { IConfigurationRegistry } from '@desktop-framework/api/configuration';
import type { App as ElectronApp, BrowserWindow, Menu as ElectronMenu } from 'electron';
import { Menu } from 'electron';
import { Container } from 'inversify';
import { afterEach, assert, beforeEach, describe, expect, test, vi } from 'vitest';

import { module as appModule } from '/@/app/$module.js';
import type { AppPlugin } from '/@/app/app-plugin.js';
import { ProtocolLauncher } from '/@/app/protocol-launcher.js';
import { WindowPlugin } from '/@/app/window-plugin.js';
import { ElectronApp as ElectronAppSymbol, StartupService } from '/@/inject/symbol.js';
import { restoreWindow } from '/@/mainWindow.js';
import { MainWindowDeferred } from '/@/plugin/api.js';
import { ExtensionLoader } from '/@/plugin/extension/extension-loader.js';
import { isLinux, isMac, isWindows, stoppedExtensions } from '/@/util.js';
import product from '/@product.json' with { type: 'json' };

import { ApplicationMenuBuilder } from './application-menu-builder.js';
import { Main } from './main.js';
import type { Emitter } from './plugin/events/emitter.js';
import { PluginSystem } from './plugin/index.js';
import { readShowTrayIconSetting } from './plugin/util/read-tray-setting.js';
import { AnimatedDevTray } from './tray-animate-dev-icon.js';
import { TrayMenu } from './tray-menu.js';

// mocking inversify
vi.mock(import('/@/app/$module.js'));
vi.mock(import('/@/app/security-restrictions.js'));
vi.mock(import('/@/app/default-protocol-client.js'));

vi.mock(import('/@/app/app-identity-plugin.js'));
vi.mock(import('/@/app/dev-icon-builder.js'));
vi.mock(import('/@/util.js'));
vi.mock(import('/@/mainWindow.js'));
vi.mock(import('/@/app/protocol-launcher.js'));
vi.mock(import('/@/plugin/extension/extension-loader.js'));
vi.mock(import('./plugin/index.js'));
vi.mock(import('electron-util/main'), () => ({ aboutMenuItem: vi.fn() }));
vi.mock(import('./application-menu-builder.js'));
vi.mock(import('./plugin/zoom-level-handler.js'));
vi.mock(import('./system/window/window-handler.js'));
vi.mock(import('./system/startup-install.js'));
vi.mock(import('./plugin/util/read-tray-setting.js'));
vi.mock(import('./tray-menu.js'));
vi.mock(import('./tray-animate-dev-icon.js'));
vi.mock(import('electron-context-menu'), () => ({
  default: vi.fn(),
}));

// App Plugin
vi.mock(import('/@/app/window-plugin.js'));
vi.mock(import('/@product.json'));

const ELECTRON_APP_MOCK: ElectronApp = {
  name: 'dummy-electron-mock',
  getAppPath: vi.fn().mockReturnValue('/mock/app'),
  disableHardwareAcceleration: vi.fn(),
  requestSingleInstanceLock: vi.fn(),
  setAppUserModelId: vi.fn(),
  quit: vi.fn(),
  on: vi.fn(),
  whenReady: vi.fn(),
  setAsDefaultProtocolClient: vi.fn(),
  isReady: vi.fn(),
  commandLine: {
    appendSwitch: vi.fn(),
  },
} as unknown as ElectronApp;

let PROCESS_EXIT_ORIGINAL: typeof process.exit;
let CONSOLE_ERROR_ORIGINAL: typeof console.error;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(product).appId = 'io.test_app.TestApp';

  // mock app module
  vi.mocked(appModule.load).mockImplementation(options => {
    options
      .bind<PromiseWithResolvers<BrowserWindow>>(MainWindowDeferred)
      .toConstantValue(Promise.withResolvers<BrowserWindow>());
    options.bind<ProtocolLauncher>(ProtocolLauncher).toConstantValue(new ProtocolLauncher(Promise.withResolvers()));
  });

  // mock process.exit
  PROCESS_EXIT_ORIGINAL = process.exit;
  (process.exit as unknown) = vi.fn();

  // keep console.error to restore it, some tests mock it
  CONSOLE_ERROR_ORIGINAL = console.error;

  // mock current being primary instance
  vi.mocked(ELECTRON_APP_MOCK.requestSingleInstanceLock).mockReturnValue(true);
});

afterEach(() => {
  // restore proper process.exit and console.error
  process.exit = PROCESS_EXIT_ORIGINAL;
  console.error = CONSOLE_ERROR_ORIGINAL;
});

test('running main for non-primary instance should quit application', () => {
  // mock current not primary instance
  vi.mocked(ELECTRON_APP_MOCK.requestSingleInstanceLock).mockReturnValue(false);

  const code = new Main(ELECTRON_APP_MOCK);
  code.main([]);

  expect(ELECTRON_APP_MOCK.quit).toHaveBeenCalledOnce();
  expect(process.exit).toHaveBeenCalledOnce();
});

test('hardware acceleration should be disabled', async () => {
  const code = new Main(ELECTRON_APP_MOCK);
  code.main([]);

  expect(ELECTRON_APP_MOCK.disableHardwareAcceleration).toHaveBeenCalledOnce();
});

test('startup services should be instantiated', async () => {
  const getAllAsync = vi.spyOn(Container.prototype, 'getAllAsync');

  const code = new Main(ELECTRON_APP_MOCK);
  code.main([]);

  expect(getAllAsync).toHaveBeenCalledWith(StartupService);
});

test('startup services failure should be logged', async () => {
  const error = new Error('startup failure');
  vi.spyOn(Container.prototype, 'getAllAsync').mockRejectedValue(error);
  console.error = vi.fn();

  const code = new Main(ELECTRON_APP_MOCK);
  code.main([]);

  await vi.waitFor(() => expect(console.error).toHaveBeenCalledWith(`failed to init ${product.name}`, error));
  expect(ELECTRON_APP_MOCK.whenReady).not.toHaveBeenCalled();
});

test('on windows setAppUserModelId should be called', async () => {
  vi.mocked(isWindows).mockReturnValue(true);

  const code = new Main(ELECTRON_APP_MOCK);
  code.main([]);

  expect(ELECTRON_APP_MOCK.setAppUserModelId).toHaveBeenCalledWith('io.test_app.TestApp');
});

describe('gtk-version', () => {
  test('on linux gtk-version should be set to 3', () => {
    vi.mocked(isLinux).mockReturnValue(true);

    const code = new Main(ELECTRON_APP_MOCK);
    code.main([]);

    expect(ELECTRON_APP_MOCK.commandLine.appendSwitch).toHaveBeenCalledWith('gtk-version', '3');
  });

  test('non-linux platform should not define any gtk-version flag', async () => {
    vi.mocked(isLinux).mockReturnValue(false);

    const code = new Main(ELECTRON_APP_MOCK);
    code.main([]);

    expect(ELECTRON_APP_MOCK.commandLine.appendSwitch).not.toHaveBeenCalledWith('gtk-version', expect.anything());
  });
});

// Utility type definition for {@link ElectronApp.on} and {@link WebContents.on}
type Listener = (...args: unknown[]) => void;

/**
 * Utility function to get listener register in {@link ELECTRON_APP_MOCK.on}
 * @remarks cannot found any way to properly infer type based on event value (see https://github.com/microsoft/TypeScript/issues/53439)
 * @param event
 */
function findElectronAppListener(event: string): Listener | undefined {
  expect(ELECTRON_APP_MOCK.on).toHaveBeenCalledWith(event, expect.any(Function));
  return vi.mocked(ELECTRON_APP_MOCK.on).mock.calls.find(([mEvent]) => mEvent === event)?.[1];
}

/**
 * Based on {@link findElectronAppListener}, throw an error if the result is undefined
 * @param event
 */
function getElectronAppListener(event: string): Listener {
  const listener = findElectronAppListener(event);
  if (!listener) throw new Error(`cannot found listener for event ${event}`);
  return listener;
}

function emitBeforeQuit(event: { preventDefault: () => void }): void {
  const listeners: Listener[] = vi
    .mocked(ELECTRON_APP_MOCK.on)
    .mock.calls.filter(([mEvent]) => String(mEvent) === 'before-quit')
    .map(([, listener]) => listener);
  listeners.forEach(listener => listener(event));
}

describe('ElectronApp#on second-instance', () => {
  beforeEach(() => {
    vi.mocked(restoreWindow).mockResolvedValue(undefined);
    new Main(ELECTRON_APP_MOCK).main([]);
  });

  test('should restore the window', () => {
    getElectronAppListener('second-instance')({}, [], '', undefined);

    expect(restoreWindow).toHaveBeenCalledOnce();
  });

  test.each(['windows', 'linux'])('should handle the protocol arguments on %s', platform => {
    vi.mocked(isWindows).mockReturnValue(platform === 'windows');
    vi.mocked(isLinux).mockReturnValue(platform === 'linux');

    getElectronAppListener('second-instance')({}, [], '', { argv: ['podman-desktop:extension/foo.bar'] });

    expect(ProtocolLauncher.prototype.handleAdditionalProtocolLauncherArgs).toHaveBeenCalledWith([
      'podman-desktop:extension/foo.bar',
    ]);
  });

  test('should not handle the protocol arguments on macOS', () => {
    vi.mocked(isWindows).mockReturnValue(false);
    vi.mocked(isLinux).mockReturnValue(false);

    getElectronAppListener('second-instance')({}, [], '', { argv: ['podman-desktop:extension/foo.bar'] });

    expect(ProtocolLauncher.prototype.handleAdditionalProtocolLauncherArgs).not.toHaveBeenCalled();
  });
});

describe('ElectronApp#on will-finish-launching', () => {
  beforeEach(() => {
    new Main(ELECTRON_APP_MOCK).main([]);
  });

  test('should not register the open-url listener before will-finish-launching', () => {
    expect(ELECTRON_APP_MOCK.on).not.toHaveBeenCalledWith('open-url', expect.any(Function));
  });

  test('should delegate the open-url event to the protocol launcher', () => {
    getElectronAppListener('will-finish-launching')();

    const event = { preventDefault: vi.fn() };
    getElectronAppListener('open-url')(event, 'podman-desktop:experimental');

    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(ProtocolLauncher.prototype.handleOpenUrl).toHaveBeenCalledWith('podman-desktop:experimental');
  });
});

describe('plugin system', () => {
  let whenReady: PromiseWithResolvers<void>;

  beforeEach(() => {
    stoppedExtensions.val = false;
    whenReady = Promise.withResolvers<void>();
    vi.mocked(ELECTRON_APP_MOCK.whenReady).mockReturnValue(whenReady.promise);
    const extensionLoader: unknown = Object.create(ExtensionLoader.prototype);
    assert(extensionLoader instanceof ExtensionLoader);
    vi.mocked(PluginSystem.prototype.initExtensions).mockResolvedValue(extensionLoader);
  });

  test('should set the application menu once the configuration registry and the window are ready', async () => {
    const main = new Main(ELECTRON_APP_MOCK);
    main.main([]);
    whenReady.resolve();
    await vi.waitFor(() => expect(PluginSystem.prototype.initExtensions).toHaveBeenCalledOnce());

    const menu = {} as ElectronMenu;
    vi.mocked(ApplicationMenuBuilder.prototype.build).mockReturnValue(menu);
    const onDidCreateConfigurationRegistry = vi.mocked(PluginSystem.prototype.initExtensions).mock.calls[0]?.[0] as
      | Emitter<IConfigurationRegistry>
      | undefined;
    assert(onDidCreateConfigurationRegistry);
    onDidCreateConfigurationRegistry.fire({
      getConfiguration: vi.fn().mockReturnValue({ get: vi.fn() }),
    } as unknown as IConfigurationRegistry);
    main.mainWindowDeferred.resolve({} as BrowserWindow);

    await vi.waitFor(() => expect(Menu.setApplicationMenu).toHaveBeenCalledWith(menu));
  });

  test('should give the plugin system the application container', async () => {
    new Main(ELECTRON_APP_MOCK).main([]);
    whenReady.resolve();

    await vi.waitFor(() => expect(PluginSystem).toHaveBeenCalledWith(expect.anything(), expect.any(Container)));
  });

  test('should bind the Electron app in the application container', async () => {
    new Main(ELECTRON_APP_MOCK).main([]);
    whenReady.resolve();
    await vi.waitFor(() => expect(PluginSystem).toHaveBeenCalledOnce());

    const container = vi.mocked(PluginSystem).mock.calls[0]?.[1];
    assert(container);
    expect(container.get<ElectronApp>(ElectronAppSymbol)).toBe(ELECTRON_APP_MOCK);
  });

  test('should share the main window deferred through the application container', async () => {
    const main = new Main(ELECTRON_APP_MOCK);
    main.main([]);
    whenReady.resolve();
    await vi.waitFor(() => expect(PluginSystem).toHaveBeenCalledOnce());

    const container = vi.mocked(PluginSystem).mock.calls[0]?.[1];
    assert(container);
    expect(container.get(MainWindowDeferred)).toBe(main.mainWindowDeferred);
  });

  test('should stop the extensions before quitting', async () => {
    vi.mocked(ExtensionLoader.prototype.asyncDispose).mockResolvedValue(undefined);
    new Main(ELECTRON_APP_MOCK).main([]);
    whenReady.resolve();
    await vi.waitFor(() => expect(PluginSystem.prototype.initExtensions).toHaveBeenCalledOnce());

    const event = { preventDefault: vi.fn() };
    emitBeforeQuit(event);

    expect(event.preventDefault).toHaveBeenCalled();
    await vi.waitFor(() => expect(ELECTRON_APP_MOCK.quit).toHaveBeenCalled());
    expect(ExtensionLoader.prototype.asyncDispose).toHaveBeenCalled();
    expect(stoppedExtensions.val).toBe(true);
  });

  test('should mark the extensions as stopped when quitting before they are loaded', () => {
    new Main(ELECTRON_APP_MOCK).main([]);

    const event = { preventDefault: vi.fn() };
    emitBeforeQuit(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(stoppedExtensions.val).toBe(true);
  });

  describe('before-quit once the extensions are loaded', () => {
    let disposal: PromiseWithResolvers<void>;

    beforeEach(async () => {
      disposal = Promise.withResolvers<void>();
      vi.mocked(ExtensionLoader.prototype.asyncDispose).mockReturnValue(disposal.promise);
      new Main(ELECTRON_APP_MOCK).main([]);
      whenReady.resolve();
      await vi.waitFor(() => expect(PluginSystem.prototype.initExtensions).toHaveBeenCalledOnce());
    });

    test('should veto a second quit and not dispose again while the extensions are stopping', () => {
      emitBeforeQuit({ preventDefault: vi.fn() });
      const event = { preventDefault: vi.fn() };
      emitBeforeQuit(event);

      expect(event.preventDefault).toHaveBeenCalledOnce();
      expect(ExtensionLoader.prototype.asyncDispose).toHaveBeenCalledOnce();
      expect(ELECTRON_APP_MOCK.quit).not.toHaveBeenCalled();
    });

    test('should quit and not veto the next quit once the extensions are stopped', async () => {
      emitBeforeQuit({ preventDefault: vi.fn() });
      disposal.resolve();
      await vi.waitFor(() => expect(ELECTRON_APP_MOCK.quit).toHaveBeenCalledOnce());
      const event = { preventDefault: vi.fn() };
      emitBeforeQuit(event);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(ExtensionLoader.prototype.asyncDispose).toHaveBeenCalledOnce();
    });

    test('should quit when stopping the extensions fails', async () => {
      emitBeforeQuit({ preventDefault: vi.fn() });
      disposal.reject(new Error('dispose failed'));

      await vi.waitFor(() => expect(ELECTRON_APP_MOCK.quit).toHaveBeenCalledOnce());
      expect(stoppedExtensions.val).toBe(true);
    });
  });

  test('should not create a tray when the tray icon is disabled', async () => {
    vi.mocked(readShowTrayIconSetting).mockReturnValue(false);
    new Main(ELECTRON_APP_MOCK).main([]);
    whenReady.resolve();

    await vi.waitFor(() => expect(TrayMenu).toHaveBeenCalledWith(undefined, undefined));
    expect(AnimatedDevTray).not.toHaveBeenCalled();
  });

  test('should create the tray and dispose it on will-quit', async () => {
    vi.mocked(readShowTrayIconSetting).mockReturnValue(true);
    new Main(ELECTRON_APP_MOCK).main([]);
    whenReady.resolve();

    await vi.waitFor(() => expect(TrayMenu).toHaveBeenCalledOnce());
    const [tray, animatedTray] = vi.mocked(TrayMenu).mock.calls[0] ?? [];
    assert(tray);
    expect(animatedTray).toBeInstanceOf(AnimatedDevTray);
    expect(AnimatedDevTray.prototype.setTray).toHaveBeenCalledWith(tray);

    getElectronAppListener('will-quit')();

    expect(AnimatedDevTray.prototype.dispose).toHaveBeenCalledOnce();
    expect(tray.destroy).toHaveBeenCalledOnce();
  });
});

describe('ElectronApp#on window-all-closed', () => {
  let code: Main;
  beforeEach(() => {
    code = new Main(ELECTRON_APP_MOCK);
    code.main([]);
  });

  test('listener should be registered on init', () => {
    expect(ELECTRON_APP_MOCK.on).toHaveBeenCalledWith('window-all-closed', expect.any(Function));
  });

  test('listener should be a valid function', () => {
    const listener = findElectronAppListener('window-all-closed');
    expect(listener).toBeDefined();
    expect(listener).toBeInstanceOf(Function);
  });

  test('listener should not call ElectronApp#quit on mac', () => {
    vi.mocked(isMac).mockReturnValue(true);

    const listener = getElectronAppListener('window-all-closed');
    listener();

    expect(ELECTRON_APP_MOCK.quit).not.toHaveBeenCalled();
  });

  test.each(['windows', 'linux'])('listener should not call ElectronApp#quit on %s', platform => {
    vi.mocked(isMac).mockReturnValue(false);
    vi.mocked(isWindows).mockReturnValue(platform === 'windows');
    vi.mocked(isLinux).mockReturnValue(platform === 'linux');

    const listener = getElectronAppListener('window-all-closed');
    listener();

    expect(ELECTRON_APP_MOCK.quit).toHaveBeenCalledOnce();
  });
});

describe('AppPlugin', () => {
  const plugins: Array<AppPlugin> = [WindowPlugin.prototype];

  let promiseWithResolvers: PromiseWithResolvers<void>;

  beforeEach(() => {
    promiseWithResolvers = Promise.withResolvers<void>();

    // mock application as ready
    vi.mocked(ELECTRON_APP_MOCK.isReady).mockReturnValue(true);

    // mock the whenReady promise
    vi.mocked(ELECTRON_APP_MOCK.whenReady).mockReturnValue(promiseWithResolvers.promise);

    // start main
    const code = new Main(ELECTRON_APP_MOCK);
    code.main([]);
  });

  test('expect AppPlugin#onReady to be called when ElectronApp#whenReady resolved', async () => {
    // expect each plugin to have been instantiated
    plugins.forEach(plugin => {
      expect(plugin.onReady).not.toHaveBeenCalled();
    });

    // simulate on ready
    promiseWithResolvers.resolve();

    await vi.waitFor(() => {
      // expect each plugin to have been instantiated
      plugins.forEach(plugin => {
        expect(plugin.onReady).toHaveBeenCalled();
      });
    });
  });

  test('expect AppPlugin#dispose to be called when ElectronApp#on("before-quit") is emitted ', async () => {
    // expect each plugin to have been instantiated
    plugins.forEach(plugin => {
      expect(plugin.dispose).not.toHaveBeenCalled();
    });

    const listener = getElectronAppListener('before-quit');
    listener();

    await vi.waitFor(() => {
      // expect each plugin to be disposed
      plugins.forEach(plugin => {
        expect(plugin.dispose).toHaveBeenCalled();
      });
    });
  });
});
