/**********************************************************************
 * Copyright (C) 2022-2026 Red Hat, Inc.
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

/**
 * @module preload
 */
import * as os from 'node:os';
import * as path from 'node:path';

import type {
  CliToolInfo,
  ColorInfo,
  CommandInfo,
  CommandPaletteSearchOption,
  ContainerCreateOptions,
  ContainerExportOptions,
  ContainerImportOptions,
  ContainerInfo,
  ContainerInspectInfo,
  ContainerStatsInfo,
  ContextGeneralState,
  ContextHealth,
  ContextPermission,
  ContributionInfo,
  DockerSocketMappingStatusInfo,
  DocumentationInfo,
  ExtensionDevelopmentFolderInfo,
  ExtensionInfo,
  FeedbackMessages,
  FeedbackProperties,
  ForwardConfig,
  ForwardOptions,
  GitHubIssue,
  HistoryInfo,
  IconInfo,
  ImageCheckerInfo,
  ImageFilesInfo,
  ImageFilesystemLayersUI,
  ImageInfo,
  ImageInspectInfo,
  ImageLoadOptions,
  ImageLocation,
  ImageSearchOptions,
  ImageSearchResult,
  ImagesSaveOptions,
  ImageTagsListOptions,
  ImageUpdateInfo,
  ImageUpdateResult,
  ImageUpdateStatus,
  KubeContext,
  KubernetesContextResources,
  KubernetesTroubleshootingInformation,
  ListImagesOptions,
  ListOrganizerItem,
  LogType,
  ManifestCreateOptions,
  ManifestInspectInfo,
  ManifestPushOptions,
  Menu,
  MessageBoxOptions,
  MessageBoxReturnValue,
  NetworkCreateOptions,
  NetworkCreateResult,
  NetworkInspectInfo,
  NotificationCard,
  NotificationCardOptions,
  OnboardingInfo,
  OnboardingStatus,
  PodInfo,
  PodInspectInfo,
  PreflightCheckEvent,
  PreflightChecksCallback,
  ProviderConnectionInfo,
  ProviderContainerConnectionInfo,
  ProviderInfo,
  ProviderKubernetesConnectionInfo,
  ProxyState,
  PullEvent,
  ReleaseNotesInfo,
  ResourceCount,
  ResourceName,
  SecretCreateOptions,
  SecretCreateResult,
  SecretInfo,
  SimpleContainerInfo,
  StatusBarEntryDescriptor,
  TelemetryMessages,
  ThemeInfo,
  V1Route,
  ViewInfoUI,
  VolumeCreateOptions,
  VolumeCreateResponseInfo,
  VolumeInspectInfo,
  VolumeListInfo,
  WebviewInfo,
  WelcomeMessages,
} from '@desktop-framework/api';
import { ApiSenderType } from '@desktop-framework/api/api-sender';
import type { AuthenticationProviderInfo } from '@desktop-framework/api/authentication';
import {
  type IConfigurationPropertyRecordedSchema,
  IConfigurationRegistry,
} from '@desktop-framework/api/configuration';
import type { CatalogExtension } from '@desktop-framework/api/extension-catalog';
import type { FeaturedExtension } from '@desktop-framework/api/featured';
import type {
  GenerateKubeResult,
  KubernetesGeneratorArgument,
  KubernetesGeneratorInfo,
  KubernetesGeneratorSelector,
} from '@desktop-framework/api/kubernetes';
import type {
  ContainerCreateOptions as PodmanContainerCreateOptions,
  PlayKubeInfo,
  PlayKubeInput,
} from '@desktop-framework/api/libpod';
import type { ExtensionBanner, RecommendedRegistry } from '@desktop-framework/api/recommendations';
import type { PinOption } from '@desktop-framework/api/status-bar';
import type * as containerDesktopAPI from '@desktop-framework/extension-api';
import type {
  Cluster,
  Context as KubernetesContext,
  KubernetesObject,
  User,
  V1ConfigMap,
  V1CronJob,
  V1Deployment,
  V1Ingress,
  V1Job,
  V1NamespaceList,
  V1Node,
  V1PersistentVolumeClaim,
  V1Pod,
  V1PodList,
  V1Secret,
  V1Service,
} from '@kubernetes/client-node';
import { checkDiskSpace } from 'check-disk-space';
import type Dockerode from 'dockerode';
import { app, BrowserWindow, clipboard, shell } from 'electron';
import { Container } from 'inversify';

import { IpcMainEvents } from '/@/app/ipc-main-events.js';
import { ExtensionsStarted, ExtensionSystemReady } from '/@/plugin/api.js';
import { ContainerfileParser } from '/@/plugin/containerfile-parser.js';
import { ExtensionApiVersion } from '/@/plugin/extension/extension-api-version.js';
import { ExtensionLoader } from '/@/plugin/extension/extension-loader.js';
import { ExtensionWatcher } from '/@/plugin/extension/extension-watcher.js';
import { ExtensionsBundle } from '/@/plugin/extension/local/extensions-bundle.js';
import { ExtensionsExternal } from '/@/plugin/extension/local/extensions-external.js';
import { UriHandlerRegistry } from '/@/plugin/extension/uri-handler-registry.js';
import { FeatureRegistry } from '/@/plugin/feature-registry.js';
import { KubeGeneratorRegistry } from '/@/plugin/kubernetes/kube-generator-registry.js';
import { LockedConfiguration } from '/@/plugin/locked-configuration.js';
import { MacManagedConfiguration } from '/@/plugin/mac-managed-configuration.js';
import { ManagedConfiguration } from '/@/plugin/managed-configuration.js';
import { MenuRegistry } from '/@/plugin/menu-registry.js';
import { NavigationManager } from '/@/plugin/navigation/navigation-manager.js';
import { TaskManager } from '/@/plugin/tasks/task-manager.js';
import { Uri } from '/@/plugin/types/uri.js';
import { Updater } from '/@/plugin/updater.js';
import { Welcome } from '/@/plugin/welcome.js';
import { securityRestrictionCurrentHandler } from '/@/security-restrictions-handler.js';
import { TrayMenu } from '/@/tray-menu.js';
import { createHash, isMac } from '/@/util.js';
import product from '/@product.json' with { type: 'json' };

// eslint-disable-next-line no-restricted-imports
import rootPackage from '../../../../package.json' with { type: 'json' };
import { AppearanceInit } from './appearance-init.js';
import { AuthenticationImpl } from './authentication.js';
import { AutostartEngine } from './autostart-engine.js';
import { CancellationTokenRegistry } from './cancellation-token-registry.js';
import { Certificates } from './certificates.js';
import { CliToolRegistry } from './cli-tool-registry.js';
import { CloseBehavior } from './close-behavior.js';
import { ColorRegistry } from './color-registry.js';
import { InjectableColorRegistry } from './color-registry-inject.js';
import { CommandRegistry } from './command-registry.js';
import { CommandsInit } from './commands-init.js';
import { ConfigurationRegistry } from './configuration-registry.js';
import { ConfirmationInit } from './confirmation-init.js';
import { ContainerProviderRegistry } from './container-registry.js';
import { Context } from './context/context.js';
import { ContributionManager } from './contribution-manager.js';
import { CustomPickRegistry } from './custompick/custompick-registry.js';
import { DashboardService } from './dashboard/dashboard-service.js';
import { DefaultConfiguration } from './default-configuration.js';
import { DialogRegistry } from './dialog-registry.js';
import { Directories } from './directories.js';
import { LegacyDirectories } from './directories-legacy.js';
import { LinuxXDGDirectories } from './directories-linux-xdg.js';
import { DockerCompatibility } from './docker/docker-compatibility.js';
import { DockerDesktopInstallation } from './docker-extension/docker-desktop-installation.js';
import { DockerPluginAdapter } from './docker-extension/docker-plugin-adapter.js';
import { DocumentationService } from './documentation/documentation-service.js';
import { EditorInit } from './editor-init.js';
import type { Emitter } from './events/emitter.js';
import { ExperimentalConfigurationManager } from './experimental-configuration-manager.js';
import { ExperimentalFeatureFeedbackHandler } from './experimental-feature-feedback-handler.js';
import { ExploreFeatures } from './explore-features/explore-features.js';
import { ExtensionsCatalog } from './extension/catalog/extensions-catalog.js';
import { ExtensionAnalyzer } from './extension/extension-analyzer.js';
import { ExtensionDevelopmentFolders } from './extension/extension-development-folders.js';
import { ExtensionInstaller } from './extension/extension-installer.js';
import { ExtensionPlatformService } from './extension/extension-platform.js';
import { ExtensionsUpdater } from './extension/updater/extensions-updater.js';
import { Featured } from './featured/featured.js';
import { FeedbackHandler } from './feedback-handler.js';
import { FilesystemMonitoring } from './filesystem-monitoring.js';
import { HelpMenu } from './help-menu/help-menu.js';
import { IconRegistry } from './icon-registry.js';
import { ImageCheckerImpl } from './image-checker.js';
import { ImageFilesRegistry } from './image-files-registry.js';
import { ImageRegistry } from './image-registry.js';
import { InputQuickPickRegistry } from './input-quickpick/input-quickpick-registry.js';
import { KubernetesClient } from './kubernetes/kubernetes-client.js';
import { downloadGuideList } from './learning-center/learning-center.js';
import { LearningCenterInit } from './learning-center-init.js';
import { LibpodApiInit } from './libpod-api-enable/libpod-api-init.js';
import { ListOrganizerRegistry } from './list-organizer.js';
import { MessageBox } from './message-box.js';
import { NavigationItemsInit } from './navigation-items-init.js';
import { OnboardingRegistry } from './onboarding-registry.js';
import { OpenDevToolsInit } from './open-devtools-init.js';
import { ProviderRegistry } from './provider-registry.js';
import { Proxy } from './proxy.js';
import { RecommendationsRegistry } from './recommendations/recommendations-registry.js';
import { RegistryInit } from './registry-init.js';
import { ReleaseNotesBannerInit } from './release-notes-banner-init.js';
import { SafeStorageRegistry } from './safe-storage/safe-storage-registry.js';
import { PinRegistry } from './statusbar/pin-registry.js';
import { StatusBarRegistry } from './statusbar/statusbar-registry.js';
import { NotificationRegistry } from './tasks/notification-registry.js';
import { ProgressImpl } from './tasks/progress-impl.js';
import { CIDetection } from './telemetry/ci-detection.js';
import { EventType, Telemetry } from './telemetry/telemetry.js';
import { TerminalInit } from './terminal-init.js';
import { TrayIconColor } from './tray-icon-color.js';
import { TrayMenuRegistry } from './tray-menu-registry.js';
import { TrayVisibility } from './tray-visibility.js';
import { Troubleshooting } from './troubleshooting.js';
import { DirectoryStrategy } from './util/directory-strategy.js';
import { Exec } from './util/exec.js';
import { getFreePort, getFreePortRange, isFreePort } from './util/port.js';
import { TaskConnectionUtils } from './util/task-connection-utils.js';
import { ViewRegistry } from './view-registry.js';
import { DevToolsManager } from './webview/devtools-manager.js';
import { WebviewRegistry } from './webview/webview-registry.js';
import { WelcomeInit } from './welcome/welcome-init.js';

export const UPDATER_UPDATE_AVAILABLE_ICON = 'fa fa-exclamation-triangle';

/**
 * Subset of Electron's WebContents used by PluginSystem for IPC sends.
 * Keeps the coupling narrow so the class never depends on the full WebContents surface.
 */
interface MainWindowWebContentsSender {
  send(channel: string, ...args: unknown[]): void;
  on(eventName: 'dom-ready', listener: () => void): void;
  isDestroyed(): boolean;
}

export interface LoggerWithEnd extends containerDesktopAPI.Logger {
  // when task is finished, this function is called
  onEnd: () => void;
}

export class PluginSystem {
  // used when no window is available anymore, so sends are simply dropped
  private static readonly DESTROYED_WEB_CONTENTS_SENDER: MainWindowWebContentsSender = {
    send: (): void => {},
    on: (): void => {},
    isDestroyed: (): boolean => true,
  };

  // ready is when we've finished to initialize extension system
  private isReady = false;

  // ready when all extensions have been started
  private isExtensionsStarted = false;

  // true if the application is quitting
  protected isQuitting = false;

  // The yet to be init ExtensionLoader
  private extensionLoader!: ExtensionLoader;
  private validExtList!: ExtensionInfo[];

  constructor(
    private trayMenu: TrayMenu,
    private parentContainer: Container,
  ) {
    app.on('before-quit', () => {
      this.isQuitting = true;
    });
  }

  // the web contents can already be gone while the window is still listed, for example when the
  // renderer process crashed, so both have to be checked before sending anything
  private findMainWindow(): BrowserWindow | undefined {
    return BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && !w.webContents.isDestroyed());
  }

  /**
   * Sender for fire-and-forget sends, looked up for every send. It falls back to a sender doing
   * nothing when the window is gone, so that streams still running while the application is being
   * closed do not fail.
   */
  getWebContentsSender(): MainWindowWebContentsSender {
    return this.findMainWindow()?.webContents ?? PluginSystem.DESTROYED_WEB_CONTENTS_SENDER;
  }

  // Create an Error to access stack trace
  // Match a regex for the file name and return it
  // return nothing if file name not found
  async getExtName(): Promise<string | undefined> {
    //Create an error for its stack property
    const stack = new Error().stack;
    //Create a map for extension path => extension name
    const extensions: Map<string, string> = new Map();

    //Check if index.ts private member extensionLoader initialized
    //If it is grab listExtensions()
    if (!this.extensionLoader) return;

    const currentExtList = await this.extensionLoader.listExtensions();

    //Only loop through if list of extensions is different than last time
    if (this.validExtList !== currentExtList) {
      this.validExtList = currentExtList;
      //start setting path => name
      this.validExtList.forEach((extInfo: ExtensionInfo) => {
        extensions.set(extInfo.path, extInfo.name);
      });
    }

    if (extensions.size > 0 && stack) {
      let toAppend = '';
      extensions.forEach((name, extPath) => {
        extPath = path.normalize(extPath);

        if (stack.includes(extPath)) toAppend = name;
      });

      if (toAppend !== '') return `[${toAppend}]`;
    }
    return undefined;
  }

  // log locally and also send it to the renderer process
  // so client can see logs in the developer console
  redirectConsole(logType: LogType): void {
    // keep original method
    const originalConsoleMethod = console[logType];
    console[logType] = (...args): void => {
      this.getExtName()
        .then(extName => {
          if (extName) args.unshift(extName);

          // but also send the content remotely
          if (!this.isQuitting) {
            // still display as before by invoking original method
            originalConsoleMethod(...args);

            try {
              this.getWebContentsSender().send('console:output', logType, ...args);
            } catch (err) {
              originalConsoleMethod(err);
            }
          }
        })
        .catch((err: unknown) => {
          console.error('Error in redirectConsole', err);
        });
    };
  }

  // setup pipe/redirect for console.log, console.warn, console.trace, console.debug, console.error
  redirectLogging(): void {
    const logTypes: LogType[] = ['log', 'warn', 'trace', 'debug', 'error'];
    logTypes.forEach(logType => this.redirectConsole(logType));
  }

  async setupSecurityRestrictionsOnLinks(messageBox: MessageBox): Promise<void> {
    // external URLs should be validated by the user
    securityRestrictionCurrentHandler.handler = async (url: string): Promise<boolean> => {
      if (!url) {
        return false;
      }

      // if url is a known domain, open it directly
      const urlObject = new URL(url);
      const validDomains = ['podman-desktop.io', 'podman.io', 'localhost', '127.0.0.1'];
      const skipConfirmationUrl = validDomains.some(
        domain => urlObject.hostname === domain || urlObject.hostname.endsWith(`.${domain}`),
      );

      if (skipConfirmationUrl) {
        await shell.openExternal(url);
        return true;
      }

      const result = await messageBox.showMessageBox({
        title: 'Open External Link?',
        message: 'Are you sure you want to open the external website?',
        detail: url,
        type: 'question',
        buttons: ['Open', 'Copy Link', 'Cancel'],
        cancelId: 2,
      });

      if (result.response === 'Open') {
        await shell.openExternal(url);
        return true;
      } else if (result.response === 'Copy Link') {
        await clipboard.writeText(url);
      }
      return false;
    };
  }

  protected async initConfigurationRegistry(
    container: Container,
    notifications: NotificationCardOptions[],
    configurationRegistryEmitter: Emitter<ConfigurationRegistry>,
  ): Promise<ConfigurationRegistry> {
    const configurationRegistry = container.get<ConfigurationRegistry>(ConfigurationRegistry);
    notifications.push(...(await configurationRegistry.init()));
    configurationRegistryEmitter.fire(configurationRegistry);
    return configurationRegistry;
  }

  // initialize extension loader mechanism
  async initExtensions(configurationRegistryEmitter: Emitter<ConfigurationRegistry>): Promise<ExtensionLoader> {
    const notifications: NotificationCardOptions[] = [];

    this.isReady = false;

    // redirect main process logs to the extension loader
    this.redirectLogging();

    // child of the application container: it can resolve the application services, not the other way around
    const container = new Container({ parent: this.parentContainer });
    const apiSender = container.get<ApiSenderType>(ApiSenderType);

    const ipcMainEvents = container.get<IpcMainEvents>(IpcMainEvents);

    ipcMainEvents.handle('extension-system:isReady', async (): Promise<boolean> => {
      return this.isReady;
    });

    ipcMainEvents.handle('extension-system:isExtensionsStarted', async (): Promise<boolean> => {
      return this.isExtensionsStarted;
    });

    container.bind<TrayMenu>(TrayMenu).toConstantValue(this.trayMenu);
    container.bind<IconRegistry>(IconRegistry).toSelf().inSingletonScope();
    const directoryStrategy = new DirectoryStrategy();
    if (directoryStrategy.shouldUseXDGDirectories()) {
      container.bind<Directories>(Directories).to(LinuxXDGDirectories).inSingletonScope();
    } else {
      container.bind<Directories>(Directories).to(LegacyDirectories).inSingletonScope();
    }
    container.bind<StatusBarRegistry>(StatusBarRegistry).toSelf().inSingletonScope();
    container.bind<SafeStorageRegistry>(SafeStorageRegistry).toSelf().inSingletonScope();

    const safeStorageRegistry = container.get<SafeStorageRegistry>(SafeStorageRegistry);
    notifications.push(...(await safeStorageRegistry.init()));

    container.bind<DefaultConfiguration>(DefaultConfiguration).toSelf().inSingletonScope();
    container.bind<ConfigurationRegistry>(ConfigurationRegistry).toSelf().inSingletonScope();
    container.bind<LockedConfiguration>(LockedConfiguration).toSelf().inSingletonScope();
    if (isMac()) {
      container.bind<MacManagedConfiguration>(MacManagedConfiguration).toSelf().inSingletonScope();
      container.bind<ManagedConfiguration>(ManagedConfiguration).toService(MacManagedConfiguration);
    }
    container.bind<IConfigurationRegistry>(IConfigurationRegistry).toService(ConfigurationRegistry);
    const configurationRegistry = await this.initConfigurationRegistry(
      container,
      notifications,
      configurationRegistryEmitter,
    );

    container.bind<ColorRegistry>(ColorRegistry).to(InjectableColorRegistry).inSingletonScope();
    const colorRegistry = container.get<ColorRegistry>(ColorRegistry);
    colorRegistry.init();

    container.bind<Certificates>(Certificates).toSelf().inSingletonScope();
    const certificates = container.get<Certificates>(Certificates);
    await certificates.init();

    container.bind<Proxy>(Proxy).toSelf().inSingletonScope();
    const proxy = container.get<Proxy>(Proxy);
    await proxy.init();

    const exec = new Exec(proxy);
    container.bind<Exec>(Exec).toConstantValue(exec);

    container.bind<CIDetection>(CIDetection).toSelf().inSingletonScope();
    container.bind<Telemetry>(Telemetry).toSelf().inSingletonScope();
    const telemetry = container.get<Telemetry>(Telemetry);
    await telemetry.init();

    container.bind<ExperimentalConfigurationManager>(ExperimentalConfigurationManager).toSelf().inSingletonScope();
    const experimentalConfigurationManager = container.get<ExperimentalConfigurationManager>(
      ExperimentalConfigurationManager,
    );

    container.bind<CommandRegistry>(CommandRegistry).toSelf().inSingletonScope();
    const commandRegistry = container.get<CommandRegistry>(CommandRegistry);

    container.bind<TaskManager>(TaskManager).toSelf().inSingletonScope();
    const taskManager = container.get<TaskManager>(TaskManager);
    taskManager.init();

    container.bind<NotificationRegistry>(NotificationRegistry).toSelf().inSingletonScope();
    container.bind<MenuRegistry>(MenuRegistry).toSelf().inSingletonScope();
    container.bind<KubeGeneratorRegistry>(KubeGeneratorRegistry).toSelf().inSingletonScope();
    container.bind<ImageRegistry>(ImageRegistry).toSelf().inSingletonScope();
    container.bind<ViewRegistry>(ViewRegistry).toSelf().inSingletonScope();
    container.bind<Context>(Context).toSelf().inSingletonScope();
    container.bind<ContainerProviderRegistry>(ContainerProviderRegistry).toSelf().inSingletonScope();
    container.bind<CancellationTokenRegistry>(CancellationTokenRegistry).toSelf().inSingletonScope();

    container.bind<ProviderRegistry>(ProviderRegistry).toSelf().inSingletonScope();
    container.bind<TrayMenuRegistry>(TrayMenuRegistry).toSelf().inSingletonScope();
    container.bind<InputQuickPickRegistry>(InputQuickPickRegistry).toSelf().inSingletonScope();
    container.bind<FilesystemMonitoring>(FilesystemMonitoring).toSelf().inSingletonScope();
    container.bind<CustomPickRegistry>(CustomPickRegistry).toSelf().inSingletonScope();
    container.bind<OnboardingRegistry>(OnboardingRegistry).toSelf().inSingletonScope();
    container.bind<FeatureRegistry>(FeatureRegistry).toSelf().inSingletonScope();
    const featureRegistry = container.get<FeatureRegistry>(FeatureRegistry);
    featureRegistry.init();

    container.bind<KubernetesClient>(KubernetesClient).toSelf().inSingletonScope();
    const kubernetesClient = container.get<KubernetesClient>(KubernetesClient);
    await kubernetesClient.init();

    container.bind<CloseBehavior>(CloseBehavior).toSelf().inSingletonScope();
    const closeBehaviorConfiguration = container.get<CloseBehavior>(CloseBehavior);
    await closeBehaviorConfiguration.init();

    container.bind<TrayVisibility>(TrayVisibility).toSelf().inSingletonScope();
    const trayVisibilityConfiguration = container.get<TrayVisibility>(TrayVisibility);
    await trayVisibilityConfiguration.init();

    container.bind<DockerCompatibility>(DockerCompatibility).toSelf().inSingletonScope();
    const dockerCompatibility = container.get<DockerCompatibility>(DockerCompatibility);
    dockerCompatibility.init();

    container.bind<DashboardService>(DashboardService).toSelf().inSingletonScope();
    container.get<DashboardService>(DashboardService);

    container.bind<HelpMenu>(HelpMenu).toSelf().inSingletonScope();
    const helpMenu = container.get<HelpMenu>(HelpMenu);
    helpMenu.init();

    container.bind<MessageBox>(MessageBox).toSelf().inSingletonScope();

    // Don't show the tray icon options on Mac
    if (!isMac()) {
      container.bind<TrayIconColor>(TrayIconColor).toSelf().inSingletonScope();
      const trayIconColor = container.get<TrayIconColor>(TrayIconColor);
      await trayIconColor.init();
    }

    // Add all notifications to notification registry
    const notificationRegistry = container.get<NotificationRegistry>(NotificationRegistry);
    notifications.forEach(notification => notificationRegistry.addNotification(notification));
    notifications.length = 0;
    Object.freeze(notifications);
    const kubeGeneratorRegistry = container.get<KubeGeneratorRegistry>(KubeGeneratorRegistry);
    const containerProviderRegistry = container.get<ContainerProviderRegistry>(ContainerProviderRegistry);
    containerProviderRegistry.init();
    kubeGeneratorRegistry.registerDefaultKubeGenerator({
      name: 'PodmanKube',
      types: ['Compose', 'Container', 'Pod'],
      generate: async (kubernetesGeneratorArguments: KubernetesGeneratorArgument[]) => {
        const results: string[] = await Promise.all(
          kubernetesGeneratorArguments.map(argument => {
            if (argument.containers)
              return containerProviderRegistry.generatePodmanKube(argument.engineId, argument.containers);
            else if (argument.compose)
              return containerProviderRegistry.generatePodmanKube(argument.engineId, argument.compose);
            else if (argument.pods)
              return containerProviderRegistry.generatePodmanKube(argument.engineId, argument.pods);
            else throw new Error('Either containers, compose or pods property must be defined.');
          }),
        );

        return {
          yaml: results.join('\n---\n'),
        };
      },
    });

    container.bind<AutostartEngine>(AutostartEngine).toSelf().inSingletonScope();
    const autoStartEngine = container.get<AutostartEngine>(AutostartEngine);

    container.bind<ContainerfileParser>(ContainerfileParser).toSelf().inSingletonScope();
    const containerfileParser = container.get(ContainerfileParser);
    containerfileParser.init();

    const providerRegistry = container.get<ProviderRegistry>(ProviderRegistry);
    providerRegistry.init();
    providerRegistry.registerAutostartEngine(autoStartEngine);

    providerRegistry.addProviderListener((name: string, providerInfo: ProviderInfo) => {
      if (name === 'provider:update-status') {
        apiSender.send('provider:update-status', providerInfo.name);
      }
    });

    const statusBarRegistry = container.get<StatusBarRegistry>(StatusBarRegistry);
    statusBarRegistry.setEntry('help', false, -1, undefined, 'Help', 'fa fa-question-circle', true, 'help');

    statusBarRegistry.setEntry(
      'troubleshooting',
      false,
      0,
      undefined,
      'Troubleshooting',
      'fa fa-crosshairs',
      true,
      'troubleshooting',
    );

    statusBarRegistry.setEntry(
      'feedback',
      false,
      0,
      undefined,
      'Share your feedback',
      'fa fa-comment',
      true,
      'feedback',
    );

    // Init update logic
    container.bind<Updater>(Updater).toSelf().inSingletonScope();
    const podmanDesktopUpdater = container.get<Updater>(Updater);
    podmanDesktopUpdater.init();

    // register appearance (light, dark, auto being system)
    container.bind<AppearanceInit>(AppearanceInit).toSelf().inSingletonScope();
    const appearanceConfiguration = container.get<AppearanceInit>(AppearanceInit);
    appearanceConfiguration.init();

    container.bind<ConfirmationInit>(ConfirmationInit).toSelf().inSingletonScope();
    const confirmationConfiguration = container.get<ConfirmationInit>(ConfirmationInit);
    confirmationConfiguration.init();

    container.bind<ReleaseNotesBannerInit>(ReleaseNotesBannerInit).toSelf().inSingletonScope();
    const releaseNotesBannerConfiguration = container.get<ReleaseNotesBannerInit>(ReleaseNotesBannerInit);
    releaseNotesBannerConfiguration.init();

    container.bind<LearningCenterInit>(LearningCenterInit).toSelf().inSingletonScope();
    const learningCenterConfiguration = container.get<LearningCenterInit>(LearningCenterInit);
    learningCenterConfiguration.init();

    container.bind<TerminalInit>(TerminalInit).toSelf().inSingletonScope();
    const terminalInit = container.get<TerminalInit>(TerminalInit);
    terminalInit.init();

    container.bind<Welcome>(Welcome).toSelf().inSingletonScope();
    const welcome = container.get<Welcome>(Welcome);

    container.bind<NavigationItemsInit>(NavigationItemsInit).toSelf().inSingletonScope();
    const navigationItems = container.get<NavigationItemsInit>(NavigationItemsInit);
    navigationItems.init();

    // only in development mode
    if (import.meta.env.DEV) {
      container.bind<OpenDevToolsInit>(OpenDevToolsInit).toSelf().inSingletonScope();
      const openDevToolsInit = container.get<OpenDevToolsInit>(OpenDevToolsInit);
      openDevToolsInit.init();
    }

    // init editor configuration
    container.bind<EditorInit>(EditorInit).toSelf().inSingletonScope();
    const editorInit = container.get<EditorInit>(EditorInit);
    editorInit.init();

    // init registry configuration
    container.bind<RegistryInit>(RegistryInit).toSelf().inSingletonScope();
    const registryInit = container.get<RegistryInit>(RegistryInit);
    registryInit.init();

    // init welcome configuration
    container.bind<WelcomeInit>(WelcomeInit).toSelf().inSingletonScope();
    const welcomeInit = container.get<WelcomeInit>(WelcomeInit);
    welcomeInit.init();

    // init libpod API configuration
    container.bind<LibpodApiInit>(LibpodApiInit).toSelf().inSingletonScope();
    const libpodApiInit = container.get<LibpodApiInit>(LibpodApiInit);
    libpodApiInit.init();

    container.bind<AuthenticationImpl>(AuthenticationImpl).toSelf().inSingletonScope();
    container.bind<CliToolRegistry>(CliToolRegistry).toSelf().inSingletonScope();
    container.bind<ImageCheckerImpl>(ImageCheckerImpl).toSelf().inSingletonScope();
    container.bind<ImageFilesRegistry>(ImageFilesRegistry).toSelf().inSingletonScope();
    container.bind<Troubleshooting>(Troubleshooting).toSelf().inSingletonScope();
    container.bind<ContributionManager>(ContributionManager).toSelf().inSingletonScope();
    container.bind<DevToolsManager>(DevToolsManager).toSelf().inSingletonScope();
    container.bind<WebviewRegistry>(WebviewRegistry).toSelf().inSingletonScope();

    const webviewRegistry = container.get<WebviewRegistry>(WebviewRegistry);
    await webviewRegistry.start();

    container.bind<DialogRegistry>(DialogRegistry).toSelf().inSingletonScope();

    const dialogRegistry = container.get<DialogRegistry>(DialogRegistry);
    dialogRegistry.init();

    container.bind<NavigationManager>(NavigationManager).toSelf().inSingletonScope();
    container.bind<CommandsInit>(CommandsInit).toSelf().inSingletonScope();
    const commandsInit = container.get<CommandsInit>(CommandsInit);
    commandsInit.init();

    const navigationManager = container.get<NavigationManager>(NavigationManager);
    navigationManager.registerRoute({ routeId: 'kubernetes', commandId: 'kubernetes-navigation' });

    container.bind<ExtensionPlatformService>(ExtensionPlatformService).toSelf().inSingletonScope();
    container.bind<ExtensionAnalyzer>(ExtensionAnalyzer).toSelf().inSingletonScope();
    container.bind<ExtensionWatcher>(ExtensionWatcher).toSelf().inSingletonScope();
    container.bind<ExtensionDevelopmentFolders>(ExtensionDevelopmentFolders).toSelf().inSingletonScope();
    const extensionDevelopmentFolders = container.get<ExtensionDevelopmentFolders>(ExtensionDevelopmentFolders);
    extensionDevelopmentFolders.init();

    container.bind<ListOrganizerRegistry>(ListOrganizerRegistry).toSelf().inSingletonScope();
    const listOrganizerRegistry = container.get<ListOrganizerRegistry>(ListOrganizerRegistry);

    container.bind<PinRegistry>(PinRegistry).toSelf().inSingletonScope();
    const pinRegistry = container.get<PinRegistry>(PinRegistry);
    pinRegistry.init();

    container.bind<ProgressImpl>(ProgressImpl).toSelf().inSingletonScope();

    container.bind<ExtensionApiVersion>(ExtensionApiVersion).toSelf().inSingletonScope();
    container.bind<ExtensionsBundle>(ExtensionsBundle).toSelf().inSingletonScope();
    container.bind<ExtensionsExternal>(ExtensionsExternal).toSelf().inSingletonScope();
    container.bind<UriHandlerRegistry>(UriHandlerRegistry).toSelf().inSingletonScope();

    container.bind<ExtensionLoader>(ExtensionLoader).toSelf().inSingletonScope();
    this.extensionLoader = await container.getAsync<ExtensionLoader>(ExtensionLoader);
    await this.extensionLoader.init();

    container.bind<FeedbackHandler>(FeedbackHandler).toSelf().inSingletonScope();

    container.bind<ExtensionsCatalog>(ExtensionsCatalog).toSelf().inSingletonScope();
    const extensionsCatalog = container.get<ExtensionsCatalog>(ExtensionsCatalog);
    extensionsCatalog.init();

    container.bind<DocumentationService>(DocumentationService).toSelf().inSingletonScope();
    const documentationService = container.get<DocumentationService>(DocumentationService);

    container.bind<Featured>(Featured).toSelf().inSingletonScope();
    const featured = container.get<Featured>(Featured);

    container.bind<RecommendationsRegistry>(RecommendationsRegistry).toSelf().inSingletonScope();
    const recommendationsRegistry = container.get<RecommendationsRegistry>(RecommendationsRegistry);
    recommendationsRegistry.init();

    container.bind<ExploreFeatures>(ExploreFeatures).toSelf().inSingletonScope();
    const exploreFeatures = container.get<ExploreFeatures>(ExploreFeatures);

    // do not wait
    featured.init().catch((e: unknown) => {
      console.error('Unable to initialized the featured extensions', e);
    });

    // setup security restrictions on links
    const messageBox = container.get<MessageBox>(MessageBox);
    const imageChecker = container.get<ImageCheckerImpl>(ImageCheckerImpl);
    const imageFiles = container.get<ImageFilesRegistry>(ImageFilesRegistry);
    const viewRegistry = container.get<ViewRegistry>(ViewRegistry);
    const feedback = container.get<FeedbackHandler>(FeedbackHandler);
    const cancellationTokenRegistry = container.get<CancellationTokenRegistry>(CancellationTokenRegistry);
    const cliToolRegistry = container.get<CliToolRegistry>(CliToolRegistry);
    const troubleshooting = container.get<Troubleshooting>(Troubleshooting);
    troubleshooting.init();
    const menuRegistry = container.get<MenuRegistry>(MenuRegistry);
    const contributionManager = container.get<ContributionManager>(ContributionManager);
    const iconRegistry = container.get<IconRegistry>(IconRegistry);
    const onboardingRegistry = container.get<OnboardingRegistry>(OnboardingRegistry);
    const directories = container.get<Directories>(Directories);
    const context = container.get<Context>(Context);
    const inputQuickPickRegistry = container.get<InputQuickPickRegistry>(InputQuickPickRegistry);
    const customPickRegistry = container.get<CustomPickRegistry>(CustomPickRegistry);
    const authentication = container.get<AuthenticationImpl>(AuthenticationImpl);
    const imageRegistry = container.get<ImageRegistry>(ImageRegistry);

    container.bind<ExperimentalFeatureFeedbackHandler>(ExperimentalFeatureFeedbackHandler).toSelf().inSingletonScope();
    const experimentalFeatureFeedbackHandler = container.get<ExperimentalFeatureFeedbackHandler>(
      ExperimentalFeatureFeedbackHandler,
    );
    await experimentalFeatureFeedbackHandler.init();

    await this.setupSecurityRestrictionsOnLinks(messageBox);

    ipcMainEvents.handle('tasks:clear-all', async (): Promise<void> => {
      return taskManager.clearTasks();
    });

    ipcMainEvents.handle('tasks:clear', async (_listener, taskId: string): Promise<void> => {
      return taskManager.getTask(taskId).dispose();
    });

    ipcMainEvents.handle('tasks:execute', async (_listener, taskId: string): Promise<void> => {
      return taskManager.execute(taskId);
    });

    ipcMainEvents.handle('container-provider-registry:listContainers', async (): Promise<ContainerInfo[]> => {
      return containerProviderRegistry.listContainers();
    });

    ipcMainEvents.handle('container-provider-registry:listSecrets', async (): Promise<Array<SecretInfo>> => {
      return containerProviderRegistry.listSecrets();
    });

    ipcMainEvents.handle(
      'container-provider-registry:removeSecret',
      async (_listener, engineId: string, secretId: string): Promise<void> => {
        return containerProviderRegistry.removeSecret(engineId, secretId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:inspectSecret',
      async (_listener, engineId: string, secretId: string): Promise<SecretInfo> => {
        return containerProviderRegistry.inspectSecret(engineId, secretId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:createSecret',
      async (_listener, options: SecretCreateOptions): Promise<SecretCreateResult> => {
        return containerProviderRegistry.createSecret(options);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:listSimpleContainersByLabel',
      async (_listener, label: string, key: string): Promise<SimpleContainerInfo[]> => {
        return containerProviderRegistry.listSimpleContainersByLabel(label, key);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:listSimpleContainers',
      async (): Promise<SimpleContainerInfo[]> => {
        return containerProviderRegistry.listSimpleContainers();
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:listImages',
      async (_listener, options?: ListImagesOptions): Promise<ImageInfo[]> => {
        return containerProviderRegistry.listImages(options);
      },
    );
    ipcMainEvents.handle('container-provider-registry:listPods', async (): Promise<PodInfo[]> => {
      return containerProviderRegistry.listPods();
    });
    ipcMainEvents.handle('container-provider-registry:listNetworks', async (): Promise<NetworkInspectInfo[]> => {
      return containerProviderRegistry.listNetworks();
    });
    ipcMainEvents.handle(
      'container-provider-registry:removeNetwork',
      async (_listener, engine: string, networkId: string): Promise<void> => {
        return containerProviderRegistry.removeNetwork(engine, networkId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:updateNetwork',
      async (
        _listener,
        engineId: string,
        networkId: string,
        addDNSServers: string[],
        removeDNSServers: string[],
      ): Promise<void> => {
        return containerProviderRegistry.updateNetwork(engineId, networkId, addDNSServers, removeDNSServers);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:createNetwork',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
        options: NetworkCreateOptions,
      ): Promise<NetworkCreateResult> => {
        return containerProviderRegistry.createNetwork(providerContainerConnectionInfo, options);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:inspectNetwork',
      async (_listener, engine: string, networkId: string): Promise<NetworkInspectInfo> => {
        return containerProviderRegistry.inspectNetwork(engine, networkId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getNetworkDrivers',
      async (_listener, providerContainerConnectionInfo: ProviderContainerConnectionInfo): Promise<string[]> => {
        return containerProviderRegistry.getNetworkDrivers(providerContainerConnectionInfo);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:listVolumes',
      async (_listener, fetchUsage: boolean): Promise<VolumeListInfo[]> => {
        return containerProviderRegistry.listVolumes(fetchUsage);
      },
    );

    ipcMainEvents.handle('container-provider-registry:reconnectContainerProviders', async (): Promise<void> => {
      return containerProviderRegistry.reconnectContainerProviders();
    });

    ipcMainEvents.handle(
      'container-provider-registry:pingContainerEngine',
      async (_listener, providerContainerConnectionInfo: ProviderContainerConnectionInfo): Promise<unknown> => {
        return containerProviderRegistry.pingContainerEngine(providerContainerConnectionInfo);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:listContainersFromEngine',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
      ): Promise<{ Id: string; Names: string[] }[]> => {
        return containerProviderRegistry.listContainersFromEngine(providerContainerConnectionInfo);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:pruneVolumes',
      async (_listener, engine: string): Promise<Dockerode.PruneVolumesInfo> => {
        return containerProviderRegistry.pruneVolumes(engine);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:getVolumeInspect',
      async (_listener, engine: string, volumeName: string): Promise<VolumeInspectInfo> => {
        return containerProviderRegistry.getVolumeInspect(engine, volumeName);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:removeVolume',
      async (_listener, engine: string, volumeName: string): Promise<void> => {
        return containerProviderRegistry.removeVolume(engine, volumeName);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:replicatePodmanContainer',
      async (
        _listener,
        source: { engineId: string; id: string },
        target: { engineId: string },
        overrideParameters: PodmanContainerCreateOptions,
      ): Promise<{ Id: string; Warnings: string[] }> => {
        return containerProviderRegistry.replicatePodmanContainer(source, target, overrideParameters);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:createPod',
      async (
        _listener,
        createOptions: containerDesktopAPI.PodCreateOptions,
      ): Promise<{ engineId: string; Id: string }> => {
        return containerProviderRegistry.createPod(createOptions);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:startPod',
      async (_listener, engine: string, podId: string): Promise<void> => {
        return containerProviderRegistry.startPod(engine, podId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:unpausePod',
      async (_listener, engine: string, podId: string): Promise<void> => {
        return containerProviderRegistry.unpausePod(engine, podId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:restartPod',
      async (_listener, engine: string, podId: string): Promise<void> => {
        return containerProviderRegistry.restartPod(engine, podId);
      },
    );
    ipcMainEvents.handle('kubernetes-client:restartPod', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.restartPod(name);
    });
    ipcMainEvents.handle(
      'container-provider-registry:stopPod',
      async (_listener, engine: string, podId: string): Promise<void> => {
        return containerProviderRegistry.stopPod(engine, podId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:removePod',
      async (_listener, engine: string, podId: string): Promise<void> => {
        return containerProviderRegistry.removePod(engine, podId);
      },
    );

    // manifest
    ipcMainEvents.handle(
      'container-provider-registry:createManifest',
      async (_listener, manifestOptions: ManifestCreateOptions): Promise<{ engineId: string; Id: string }> => {
        return containerProviderRegistry.createManifest(manifestOptions);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:pushManifest',
      async (_listener, manifestOptions: ManifestPushOptions): Promise<void> => {
        return containerProviderRegistry.pushManifest(manifestOptions);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:inspectManifest',
      async (_listener, engine: string, manifestId: string): Promise<ManifestInspectInfo> => {
        return containerProviderRegistry.inspectManifest(engine, manifestId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:removeManifest',
      async (_listener, engine: string, manifestId: string): Promise<void> => {
        return containerProviderRegistry.removeManifest(engine, manifestId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:generatePodmanKube',
      async (_listener, engine: string, names: string[]): Promise<string> => {
        const kubeGenerator = kubeGeneratorRegistry.getKubeGenerator();
        if (!kubeGenerator) throw new Error(`Cannot find default KubeGenerator.`);

        return (
          await kubeGenerator.generate([
            {
              engineId: engine,
              containers: names,
            },
          ])
        ).yaml;
      },
    );

    ipcMainEvents.handle(
      'kubernetes-generator-registry:generateKube',
      async (
        _listener,
        kubernetesGeneratorArguments: KubernetesGeneratorArgument[],
        kubeGeneratorId?: string,
      ): Promise<GenerateKubeResult> => {
        const kubeGenerator = kubeGeneratorRegistry.getKubeGenerator(kubeGeneratorId);
        if (!kubeGenerator) throw new Error(`kubeGenerator with id ${kubeGeneratorId} cannot be found.`);

        return kubeGenerator.generate(kubernetesGeneratorArguments);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:playKube',
      async (
        _listener,
        input: PlayKubeInput,
        selectedProvider: ProviderContainerConnectionInfo,
        options?: {
          build?: boolean;
          replace?: boolean;
          cancellableTokenId?: number;
        },
      ): Promise<PlayKubeInfo> => {
        const abortController = this.createAbortControllerOnCancellationToken(
          cancellationTokenRegistry,
          options?.cancellableTokenId,
        );

        const task = taskManager.createTask({
          title: `Podman Play Kube`,
          cancellable: options?.cancellableTokenId !== undefined,
          cancellationTokenSourceId: options?.cancellableTokenId,
        });

        try {
          const result = await containerProviderRegistry.playKube(input, selectedProvider, {
            ...options,
            abortSignal: abortController?.signal,
          });
          task.status = 'success';
          return result;
        } catch (error: unknown) {
          task.error = String(error);
          task.status = 'failure';
          throw error;
        }
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:startContainer',
      async (_listener, engine: string, containerId: string): Promise<void> => {
        return containerProviderRegistry.startContainer(engine, containerId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:unpauseContainer',
      async (_listener, engine: string, containerId: string): Promise<void> => {
        return containerProviderRegistry.unpauseContainer(engine, containerId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:stopContainer',
      async (_listener, engine: string, containerId: string): Promise<void> => {
        return containerProviderRegistry.stopContainer(engine, containerId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:deleteContainer',
      async (_listener, engine: string, containerId: string): Promise<void> => {
        return containerProviderRegistry.deleteContainer(engine, containerId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:deleteImage',
      async (_listener, engine: string, imageId: string): Promise<void> => {
        return containerProviderRegistry.deleteImage(engine, imageId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:tagImage',
      async (_listener, engine: string, imageTag: string, repo: string, tag?: string): Promise<void> => {
        return containerProviderRegistry.tagImage(engine, imageTag, repo, tag);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getImageInspect',
      async (_listener, engine: string, imageId: string): Promise<ImageInspectInfo> => {
        return containerProviderRegistry.getImageInspect(engine, imageId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getImageHistory',
      async (_listener, engine: string, imageId: string): Promise<HistoryInfo[]> => {
        return containerProviderRegistry.getImageHistory(engine, imageId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getContainerInspect',
      async (_listener, engine: string, containerId: string): Promise<ContainerInspectInfo> => {
        return containerProviderRegistry.getContainerInspect(engine, containerId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getPodInspect',
      async (_listener, engine: string, podId: string): Promise<PodInspectInfo> => {
        return containerProviderRegistry.getPodInspect(engine, podId);
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:getContainerStats',
      async (_listener, engine: string, containerId: string, onDataId: number): Promise<number> => {
        return containerProviderRegistry.getContainerStats(engine, containerId, (stats: ContainerStatsInfo) => {
          this.getWebContentsSender().send('container-provider-registry:getContainerStats-onData', onDataId, stats);
        });
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:stopContainerStats',
      async (_listener, containerStatsId: number): Promise<void> => {
        return containerProviderRegistry.stopContainerStats(containerStatsId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:pruneContainers',
      async (_listener, engine: string): Promise<Dockerode.PruneContainersInfo> => {
        return containerProviderRegistry.pruneContainers(engine);
      },
    );

    ipcMainEvents.handle('container-provider-registry:prunePods', async (_listener, engine: string): Promise<void> => {
      return containerProviderRegistry.prunePods(engine);
    });

    ipcMainEvents.handle(
      'container-provider-registry:pruneImages',
      async (_listener, engine: string, all: boolean): Promise<void> => {
        return containerProviderRegistry.pruneImages(engine, all);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:restartContainer',
      async (_listener, engine: string, containerId: string): Promise<void> => {
        return containerProviderRegistry.restartContainer(engine, containerId);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:restartContainersByLabel',
      async (_listener, engine: string, label: string, key: string): Promise<void> => {
        return containerProviderRegistry.restartContainersByLabel(engine, label, key);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:startContainersByLabel',
      async (_listener, engine: string, label: string, key: string): Promise<void> => {
        return containerProviderRegistry.startContainersByLabel(engine, label, key);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:stopContainersByLabel',
      async (_listener, engine: string, label: string, key: string): Promise<void> => {
        return containerProviderRegistry.stopContainersByLabel(engine, label, key);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:deleteContainersByLabel',
      async (_listener, engine: string, label: string, key: string): Promise<void> => {
        return containerProviderRegistry.deleteContainersByLabel(engine, label, key);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:createAndStartContainer',
      async (_listener, engine: string, options: ContainerCreateOptions): Promise<{ id: string }> => {
        return containerProviderRegistry.createContainer(engine, options);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:createVolume',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
        options: VolumeCreateOptions,
      ): Promise<VolumeCreateResponseInfo> => {
        return containerProviderRegistry.createVolume(providerContainerConnectionInfo, options);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:resolveShortnameImage',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
        shortName: string,
      ): Promise<string[]> => {
        return containerProviderRegistry.resolveShortnameImage(providerContainerConnectionInfo, shortName);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:resolveImage',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
        reference: string,
      ): Promise<ImageLocation | undefined> => {
        return containerProviderRegistry.resolveImage(providerContainerConnectionInfo, reference);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:pullImage',
      async (
        _listener,
        providerContainerConnectionInfo: ProviderContainerConnectionInfo,
        imageName: string,
        callbackId: number,
        platform?: string,
        cancellableTokenId?: number,
      ): Promise<void> => {
        const abortController = this.createAbortControllerOnCancellationToken(
          cancellationTokenRegistry,
          cancellableTokenId,
        );
        const task = taskManager.createTask({
          title: `Pulling ${imageName}`,
          cancellable: cancellableTokenId !== undefined,
          cancellationTokenSourceId: cancellableTokenId,
        });

        try {
          const layerProgress = new Map<string, { current: number; total: number }>();
          await containerProviderRegistry.pullImage(
            providerContainerConnectionInfo,
            imageName,
            (event: PullEvent) => {
              const progressDetail = event.progressDetail;
              const total = Number(progressDetail?.total);
              const current = Number(progressDetail?.current ?? 0);
              if (Number.isFinite(total) && total > 0) {
                const layerId = event.id ?? 'unknown';
                layerProgress.set(layerId, {
                  total,
                  current: Number.isFinite(current) ? Math.min(total, Math.max(0, current)) : 0,
                });

                const overallProgress = Array.from(layerProgress.values()).reduce(
                  (progress, layer) => ({
                    current: progress.current + layer.current,
                    total: progress.total + layer.total,
                  }),
                  { current: 0, total: 0 },
                );
                task.progress = Math.min(100, Math.round((overallProgress.current / overallProgress.total) * 100));
              }
              this.getWebContentsSender().send('container-provider-registry:pullImage-onData', callbackId, event);
            },
            platform,
            abortController,
          );
          task.status = 'success';
        } catch (error: unknown) {
          const cancellationToken = cancellableTokenId
            ? cancellationTokenRegistry.getCancellationTokenSource(cancellableTokenId)?.token
            : undefined;
          if (cancellationToken?.isCancellationRequested) {
            task.status = 'canceled';
          } else {
            task.error = `Something went wrong while trying to pull ${imageName}: ${String(error)};`;
          }
          throw error;
        }
      },
    );

    ipcMainEvents.handle(
      'image-registry:checkImageUpdateStatus',
      async (
        _listener,
        imageReference: string,
        imageTag: string,
        localDigests: string[],
      ): Promise<ImageUpdateStatus> => {
        return imageRegistry.checkImageUpdateStatus(imageReference, imageTag, localDigests);
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:updateImages',
      async (_listener, images: ImageUpdateInfo[], cancellableTokenId?: number): Promise<ImageUpdateResult[]> => {
        const abortController = this.createAbortControllerOnCancellationToken(
          cancellationTokenRegistry,
          cancellableTokenId,
        );
        const task = taskManager.createTask({
          title: `Updating image${images.length > 1 ? 's' : ''}`,
          cancellable: cancellableTokenId !== undefined,
          cancellationTokenSourceId: cancellableTokenId,
        });

        try {
          const results = await containerProviderRegistry.updateImages(images, abortController?.signal);
          const failures = results.filter(result => result.status === 'error');
          const counts = {
            updated: results.filter(result => result.status === 'updated').length,
            'up to date': results.filter(result => result.status === 'normal').length,
            skipped: results.filter(result => result.status === 'skipped').length,
            failed: failures.length,
          };
          const summary = Object.entries(counts)
            .filter(([, count]) => count > 0)
            .map(([status, count]) => `${count} ${status}`)
            .join(', ');
          task.name = `Image update: ${summary || 'No images updated'}`;
          if (abortController?.signal.aborted) {
            task.status = 'canceled';
          } else if (failures.length > 0) {
            task.error = failures.map(result => `${result.imageRef}: ${result.message}`).join('\n');
          } else {
            task.status = 'success';
          }
          return results;
        } catch (error: unknown) {
          if (abortController?.signal.aborted) {
            task.status = 'canceled';
          } else {
            task.error = String(error);
          }
          throw error;
        }
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:pushImage',
      async (_listener, engine: string, imageId: string, callbackId: number): Promise<void> => {
        const msgName = 'container-provider-registry:pushImage-onData';
        const task = taskManager.createTask({
          title: `Push image '${imageId}'`,
        });
        return containerProviderRegistry
          .pushImage(engine, imageId, (name: string, data: string) => {
            this.getWebContentsSender().send(msgName, callbackId, name, data);
          })
          .then(() => {
            task.status = 'success';
          })
          .catch((error: unknown) => {
            task.error = String(error);
            this.getWebContentsSender().send(msgName, callbackId, 'error', String(error));
            this.getWebContentsSender().send(msgName, callbackId, 'end');
          });
      },
    );
    ipcMainEvents.handle(
      'container-provider-registry:logsContainer',
      async (
        _listener,
        logsParams: {
          engineId: string;
          containerId: string;
          onDataId: number;
          cancellableTokenId?: number;
          timestamps?: boolean;
          tail?: number;
          since?: string;
        },
      ): Promise<void> => {
        const abortController = this.createAbortControllerOnCancellationToken(
          cancellationTokenRegistry,
          logsParams.cancellableTokenId,
        );

        return containerProviderRegistry.logsContainer({
          engineId: logsParams.engineId,
          id: logsParams.containerId,
          callback: (name: string, data: string) => {
            this.getWebContentsSender().send(
              'container-provider-registry:logsContainer-onData',
              logsParams.onDataId,
              name,
              data,
            );
          },
          abortController,
          timestamps: logsParams.timestamps,
          tail: logsParams.tail,
          since: logsParams.since,
        });
      },
    );

    const containerProviderRegistryShellInContainerSendCallback = new Map<
      number,
      { write: (param: string) => void; resize: (w: number, h: number) => void }
    >();
    ipcMainEvents.handle(
      'container-provider-registry:shellInContainer',
      async (_listener, engine: string, containerId: string, onDataId: number): Promise<number> => {
        // provide the data content to the remote side
        const shellInContainerInvocation = await containerProviderRegistry.shellInContainer(
          engine,
          containerId,
          (content: Buffer) => {
            this.getWebContentsSender().send('container-provider-registry:shellInContainer-onData', onDataId, content);
          },
          (error: string) => {
            this.getWebContentsSender().send('container-provider-registry:shellInContainer-onError', onDataId, error);
          },
          () => {
            this.getWebContentsSender().send('container-provider-registry:shellInContainer-onEnd', onDataId);
            // delete the callback
            containerProviderRegistryShellInContainerSendCallback.delete(onDataId);
          },
        );
        // store the callback
        containerProviderRegistryShellInContainerSendCallback.set(onDataId, shellInContainerInvocation);
        return onDataId;
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:shellInContainerSend',
      async (_listener, onDataId: number, content: string): Promise<void> => {
        const callback = containerProviderRegistryShellInContainerSendCallback.get(onDataId);
        if (callback) {
          callback.write(content);
        }
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:shellInContainerResize',
      async (_listener, onDataId: number, width: number, height: number): Promise<void> => {
        const callback = containerProviderRegistryShellInContainerSendCallback.get(onDataId);
        if (callback) {
          callback.resize(width, height);
        }
      },
    );

    const providerRegistryShellInProviderConnectionSendCallback = new Map<
      number,
      {
        write: (param: string) => void;
        resize: (dimensions: containerDesktopAPI.ProviderConnectionShellDimensions) => void;
        close: () => void;
      }
    >();
    ipcMainEvents.handle(
      'provider-registry:shellInProviderConnection',
      async (
        _listener,
        internalProviderId: string,
        connectionInfo: ProviderConnectionInfo,
        onDataId: number,
      ): Promise<number> => {
        // provide the data content to the remote side
        const shellInProviderConnectionInvocation = await providerRegistry.shellInProviderConnection(
          internalProviderId,
          connectionInfo,
          (content: string) => {
            this.getWebContentsSender().send('provider-registry:shellInProviderConnection-onData', onDataId, content);
          },
          (error: string) => {
            this.getWebContentsSender().send('provider-registry:shellInProviderConnection-onError', onDataId, error);
          },
          () => {
            this.getWebContentsSender().send('provider-registry:shellInProviderConnection-onEnd', onDataId);
            // delete the callback
            providerRegistryShellInProviderConnectionSendCallback.delete(onDataId);
          },
        );
        // store the callback
        providerRegistryShellInProviderConnectionSendCallback.set(onDataId, shellInProviderConnectionInvocation);
        return onDataId;
      },
    );

    ipcMainEvents.handle(
      'provider-registry:shellInProviderConnectionSend',
      async (_listener, onDataId: number, content: string): Promise<void> => {
        const callback = providerRegistryShellInProviderConnectionSendCallback.get(onDataId);
        if (callback) {
          callback.write(content);
        }
      },
    );

    ipcMainEvents.handle(
      'provider-registry:shellInProviderConnectionResize',
      async (
        _listener,
        onDataId: number,
        dimensions: containerDesktopAPI.ProviderConnectionShellDimensions,
      ): Promise<void> => {
        const callback = providerRegistryShellInProviderConnectionSendCallback.get(onDataId);
        if (callback) {
          callback.resize(dimensions);
        }
      },
    );

    ipcMainEvents.handle(
      'provider-registry:shellInProviderConnectionClose',
      async (_listener, onDataId: number): Promise<void> => {
        const callback = providerRegistryShellInProviderConnectionSendCallback.get(onDataId);
        callback?.close();
      },
    );

    const containerProviderRegistryAttachContainerSendCallback = new Map<number, (param: string) => void>();
    ipcMainEvents.handle(
      'container-provider-registry:attachContainer',
      async (_listener, engine: string, containerId: string, onDataId: number): Promise<number> => {
        // provide the data content to the remote side
        const attachContainerInvocation = await containerProviderRegistry.attachContainer(
          engine,
          containerId,
          (content: string) => {
            this.getWebContentsSender().send('container-provider-registry:attachContainer-onData', onDataId, content);
          },
          (error: string) => {
            this.getWebContentsSender().send('container-provider-registry:attachContainer-onError', onDataId, error);
          },
          () => {
            this.getWebContentsSender().send('container-provider-registry:attachContainer-onEnd', onDataId);
            // delete the callback
            containerProviderRegistryAttachContainerSendCallback.delete(onDataId);
          },
        );
        // store the callback
        containerProviderRegistryAttachContainerSendCallback.set(onDataId, attachContainerInvocation);
        return onDataId;
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:attachContainerSend',
      async (_listener, onDataId: number, content: string): Promise<void> => {
        const callback = containerProviderRegistryAttachContainerSendCallback.get(onDataId);
        if (callback) {
          callback(content);
        }
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:buildImage',
      async (
        _listener,
        containerBuildContextDirectory: string,
        relativeContainerfilePath: string,
        imageName: string | undefined,
        platform: string,
        selectedProvider: ProviderContainerConnectionInfo,
        onDataCallbacksBuildImageId: number,
        cancellableTokenId?: number,
        buildargs?: { [key: string]: string },
        taskId?: number,
        target?: string,
        validateRegistries?: boolean,
      ): Promise<unknown> => {
        const titleArgs = ['Building image'];
        if (imageName) {
          titleArgs.push(imageName);
        }
        if (target) {
          titleArgs.push(`(${target})`);
          telemetry.track('build-image-intermediate-target');
        }

        // create task
        const task = taskManager.createTask({
          title: titleArgs.join(' '),
          action: {
            name: 'Go to task >',
            execute: () => {
              navigationManager.navigateToImageBuild(taskId).catch((err: unknown) => {
                console.error(`Something went wrong while trying to navigate to image build: ${String(err)}`);
              });
            },
          },
        });

        task.onUpdate(e => apiSender.send(`build-image-task-${e.action}`, taskId));

        const abortController = this.createAbortControllerOnCancellationToken(
          cancellationTokenRegistry,
          cancellableTokenId,
        );

        return containerProviderRegistry
          .buildImage(
            containerBuildContextDirectory,
            (eventName: string, data: string) => {
              this.getWebContentsSender().send(
                'container-provider-registry:buildImage-onData',
                onDataCallbacksBuildImageId,
                eventName,
                data,
              );
            },
            {
              containerFile: relativeContainerfilePath,
              tag: imageName,
              platform,
              provider: selectedProvider,
              abortController,
              buildargs,
              target,
              validateRegistries,
            },
          )
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to build image: ${String(err)}`;
            throw err;
          });
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:exportContainer',
      async (_listener, engine: string, options: ContainerExportOptions): Promise<void> => {
        // create task
        const containerId = options.id.startsWith('sha256:') ? options.id.substring('sha256:'.length) : options.id;
        const task = taskManager.createTask({
          title: `Exporting ${containerId.substring(0, 12) ?? 'container'}`,
          action: {
            name: 'Open folder',
            execute: (): void => {
              dialogRegistry.openDialog({ defaultUri: Uri.file(options.outputTarget) }).catch((error: unknown) => {
                console.error('Error opening dialog', error);
              });
            },
          },
        });
        // wrap the logic to handle potential error
        return containerProviderRegistry
          .exportContainer(engine, options)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to export container: ${String(err)}`;
            throw err;
          });
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:importContainer',
      async (_listener, options: ContainerImportOptions): Promise<void> => {
        // create task
        const task = taskManager.createTask({
          title: `Importing ${options.imageTag ?? 'container'}`,
        });
        // wrap the logic to handle potential error
        return containerProviderRegistry
          .importContainer(options)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to import container: ${String(err)}`;
            throw err;
          });
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:saveImages',
      async (_listener, options: ImagesSaveOptions): Promise<void> => {
        // create task
        const task = taskManager.createTask({
          title: `Saving image${options.images.length > 1 ? 's' : ''}`,
        });
        // wrap the logic to handle potential error
        return containerProviderRegistry
          .saveImages(options)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to save images: ${String(err)}`;
            throw err;
          });
      },
    );

    ipcMainEvents.handle(
      'container-provider-registry:loadImages',
      async (_listener, options: ImageLoadOptions): Promise<void> => {
        // create task
        const task = taskManager.createTask({
          title: `Loading image${options.archives.length > 1 ? 's' : ''}`,
        });
        // wrap the logic to handle potential error
        return containerProviderRegistry
          .loadImages(options)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to load images: ${String(err)}`;
            throw err;
          });
      },
    );

    ipcMainEvents.handle('status-bar:getStatusBarEntries', async (): Promise<StatusBarEntryDescriptor[]> => {
      return statusBarRegistry.getStatusBarEntries();
    });

    ipcMainEvents.handle(
      'status-bar:executeStatusBarEntryCommand',
      async (
        _,
        command: string,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        args: any[],
      ): Promise<void> => {
        await commandRegistry.executeCommand(command, args);
      },
    );

    ipcMainEvents.handle('app:update', async (): Promise<void> => {
      await commandRegistry.executeCommand('update');
    });

    ipcMainEvents.handle('app:update-available', async (): Promise<boolean> => {
      return podmanDesktopUpdater.updateAvailable();
    });

    ipcMainEvents.handle('app:get-release-notes', async (): Promise<ReleaseNotesInfo> => {
      return podmanDesktopUpdater.getReleaseNotes();
    });

    ipcMainEvents.handle('app:getTitleBarText', async (_listener): Promise<string> => {
      return product.name;
    });

    ipcMainEvents.handle('app:getAppRepository', async (_listener): Promise<string | undefined> => {
      return rootPackage.repository;
    });

    ipcMainEvents.handle('provider-registry:getProviderInfos', async (): Promise<ProviderInfo[]> => {
      return providerRegistry.getProviderInfos();
    });

    ipcMainEvents.handle(
      'provider-registry:cleanup',
      async (_listener, providerIds: string[], loggerId: string, tokenId: number): Promise<void> => {
        const logger = this.getLogHandler('provider-registry:cleanup-onData', loggerId);

        const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(tokenId);
        const token = tokenSource?.token;

        return providerRegistry.executeCleanupActions(logger, providerIds, token);
      },
    );

    ipcMainEvents.handle('cli-tool-registry:getCliToolInfos', async (): Promise<CliToolInfo[]> => {
      return cliToolRegistry.getCliToolInfos();
    });

    ipcMainEvents.handle(
      'troubleshooting:saveLogs',
      async (_listener, consoleLogs: { logType: LogType; message: string }[]): Promise<string[]> => {
        return troubleshooting.saveLogs(consoleLogs);
      },
    );

    ipcMainEvents.handle(
      'cli-tool-registry:selectCliToolVersionToUpdate',
      async (_listener, id: string): Promise<string> => {
        return cliToolRegistry.selectCliToolVersionToUpdate(id);
      },
    );

    ipcMainEvents.handle(
      'cli-tool-registry:updateCliTool',
      async (_listener, id: string, version: string, loggerId: string): Promise<void> => {
        const logger = this.getLogHandler('provider-registry:updateCliTool-onData', loggerId);
        const tool = cliToolRegistry.getCliToolInfos().find(tool => tool.id === id);
        if (!tool) throw new Error(`cannot find cli tool with id ${id}`);

        // create task
        const task = taskManager.createTask({
          title: `Updating ${tool.name} to v${version}`,
          action: {
            name: 'goto task >',
            execute: (): void => {
              navigationManager.navigateToCliTools().catch((err: unknown) => console.error(err));
            },
          },
        });

        return cliToolRegistry
          .updateCliTool(id, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((error: unknown) => {
            task.error = `Something went wrong while trying to update ${tool.name}: ${error}`;
            logger.error(error);
            throw error;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'cli-tool-registry:selectCliToolVersionToInstall',
      async (_listener, id: string, latest = true): Promise<string> => {
        return cliToolRegistry.selectCliToolVersionToInstall(id, latest);
      },
    );

    ipcMainEvents.handle(
      'cli-tool-registry:installCliTool',
      async (_listener, id: string, versionToInstall: string, loggerId: string): Promise<void> => {
        const logger = this.getLogHandler('provider-registry:installCliTool-onData', loggerId);
        const tool = cliToolRegistry.getCliToolInfos().find(tool => tool.id === id);
        if (!tool) throw new Error(`cannot find cli tool with id ${id}`);

        // create task
        const task = taskManager.createTask({
          title: `Installing ${tool.name} ${versionToInstall ? 'v' + versionToInstall : 'latest'}`,
          action: {
            name: 'goto task >',
            execute: (): void => {
              navigationManager.navigateToCliTools().catch((err: unknown) => console.error(err));
            },
          },
        });

        return cliToolRegistry
          .installCliTool(id, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((error: unknown) => {
            task.error = `Something went wrong while trying to install ${tool.name}: ${error}`;
            logger.error(error);
            throw error;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'cli-tool-registry:uninstallCliTool',
      async (_listener, id: string, loggerId: string): Promise<void> => {
        const logger = this.getLogHandler('provider-registry:installCliTool-onData', loggerId);
        const tool = cliToolRegistry.getCliToolInfos().find(tool => tool.id === id);
        if (!tool) throw new Error(`cannot find cli tool with id ${id}`);

        // create task
        const task = taskManager.createTask({
          title: `Uninstalling ${tool.name} v${tool.version}`,
          action: {
            name: 'goto task >',
            execute: (): void => {
              navigationManager.navigateToCliTools().catch((err: unknown) => console.error(err));
            },
          },
        });

        return cliToolRegistry
          .uninstallCliTool(id, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((error: unknown) => {
            task.error = `Something went wrong while trying to uninstall ${tool.name}: ${error}`;
            logger.error(error);
            throw error;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle('menu-registry:getContributedMenus', async (_, context: string): Promise<Menu[]> => {
      return menuRegistry.getContributedMenus(context);
    });

    ipcMainEvents.handle(
      'kube-generator-registry:getKubeGeneratorsInfos',
      async (_, selector?: KubernetesGeneratorSelector): Promise<KubernetesGeneratorInfo[]> => {
        return kubeGeneratorRegistry.getKubeGeneratorsInfos(selector);
      },
    );

    ipcMainEvents.handle(
      'command-registry:executeCommand',
      async (_, command: string, ...args: unknown[]): Promise<unknown> => {
        return commandRegistry.executeCommand(command, ...args);
      },
    );

    ipcMainEvents.handle('clipboard:writeText', async (_, text: string): Promise<void> => {
      return clipboard.writeText(text);
    });

    ipcMainEvents.handle(
      'provider-registry:onDidUpdateProviderStatus',
      async (_, providerInternalId: string, onDidUpdateProviderStatusCallbackIdnumber: number): Promise<void> => {
        return providerRegistry.onDidUpdateProviderStatus(providerInternalId, (providerInfo: ProviderInfo) => {
          this.getWebContentsSender().send(
            'provider-registry:onDidUpdateProviderStatus-onData',
            onDidUpdateProviderStatusCallbackIdnumber,
            providerInfo,
          );
        });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:getProviderDetectionChecks',
      async (_, providerInternalId: string): Promise<containerDesktopAPI.ProviderDetectionCheck[]> => {
        return providerRegistry.getProviderDetectionChecks(providerInternalId);
      },
    );

    ipcMainEvents.handle('provider-registry:updateProvider', async (_, providerInternalId: string): Promise<void> => {
      return providerRegistry.updateProvider(providerInternalId);
    });

    ipcMainEvents.handle('provider-registry:installProvider', async (_, providerInternalId: string): Promise<void> => {
      return providerRegistry.installProvider(providerInternalId);
    });

    ipcMainEvents.handle(
      'provider-registry:runInstallPreflightChecks',
      async (_, providerInternalId: string, callbackId: number): Promise<boolean> => {
        const callback: PreflightChecksCallback = {
          startCheck: status => {
            this.getWebContentsSender().send('provider-registry:installPreflightChecksUpdate', callbackId, {
              type: 'start',
              status,
            } as PreflightCheckEvent);
          },
          endCheck: status => {
            this.getWebContentsSender().send('provider-registry:installPreflightChecksUpdate', callbackId, {
              type: 'stop',
              status,
            } as PreflightCheckEvent);
          },
        };
        return providerRegistry.runPreflightChecks(providerInternalId, callback, false);
      },
    );

    ipcMainEvents.handle(
      'provider-registry:runUpdatePreflightChecks',
      async (_, providerInternalId: string, callbackId: number): Promise<boolean> => {
        const callback: PreflightChecksCallback = {
          startCheck: status => {
            this.getWebContentsSender().send('provider-registry:updatePreflightChecksUpdate', callbackId, {
              type: 'start',
              status,
            } as PreflightCheckEvent);
          },
          endCheck: status => {
            this.getWebContentsSender().send('provider-registry:updatePreflightChecksUpdate', callbackId, {
              type: 'stop',
              status,
            } as PreflightCheckEvent);
          },
        };
        return providerRegistry.runPreflightChecks(providerInternalId, callback, true);
      },
    );

    ipcMainEvents.handle('provider-registry:startProvider', async (_, providerInternalId: string): Promise<void> => {
      return providerRegistry.startProvider(providerInternalId);
    });

    ipcMainEvents.handle(
      'provider-registry:initializeProvider',
      async (_, providerInternalId: string): Promise<void> => {
        return providerRegistry.initializeProvider(providerInternalId);
      },
    );

    ipcMainEvents.handle('system:get-free-port', async (_, port: number): Promise<number> => {
      return getFreePort(port);
    });

    ipcMainEvents.handle('system:get-free-port-range', async (_, rangeSize: number): Promise<string> => {
      return getFreePortRange(rangeSize);
    });

    ipcMainEvents.handle('system:is-port-free', async (_, port: number): Promise<boolean> => {
      return isFreePort(port);
    });

    ipcMainEvents.handle(
      'provider-registry:startReceiveLogs',
      async (
        _listener,
        providerId: string,
        callbackId: number,
        connectionInfo?: ProviderContainerConnectionInfo | ProviderKubernetesConnectionInfo,
      ): Promise<void> => {
        let context;
        if (connectionInfo) {
          context = providerRegistry.getMatchingConnectionLifecycleContext(providerId, connectionInfo);
        } else {
          context = providerRegistry.getMatchingLifecycleContext(providerId);
        }
        context.log.setLogHandler({
          log: (...data: unknown[]) => {
            this.getWebContentsSender().send('provider-registry:startReceiveLogs-onData', callbackId, 'log', data);
          },
          warn: (...data: unknown[]) => {
            this.getWebContentsSender().send('provider-registry:startReceiveLogs-onData', callbackId, 'warn', data);
          },
          error: (...data: unknown[]) => {
            this.getWebContentsSender().send('provider-registry:startReceiveLogs-onData', callbackId, 'error', data);
          },
        });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:stopReceiveLogs',
      async (
        _listener,
        providerId: string,
        connectionInfo?: ProviderContainerConnectionInfo | ProviderKubernetesConnectionInfo,
      ): Promise<void> => {
        let context;
        if (connectionInfo) {
          context = providerRegistry.getMatchingConnectionLifecycleContext(providerId, connectionInfo);
        } else {
          context = providerRegistry.getMatchingLifecycleContext(providerId);
        }
        context.log.removeLogHandler();
      },
    );

    ipcMainEvents.handle(
      'showInputBox:value',
      async (_listener, id: number, value: string | undefined, error?: string): Promise<void> => {
        return inputQuickPickRegistry.onInputBoxValueEntered(id, value, error);
      },
    );

    ipcMainEvents.handle(
      'showQuickPick:values',
      async (_listener, id: number, indexes: number[] | undefined): Promise<void> => {
        return inputQuickPickRegistry.onQuickPickValuesSelected(id, indexes);
      },
    );

    ipcMainEvents.handle(
      'showInputBox:validate',
      async (
        _listener,
        id: number,
        value: string,
      ): Promise<string | containerDesktopAPI.InputBoxValidationMessage | undefined | null> => {
        return inputQuickPickRegistry.validate(id, value);
      },
    );

    ipcMainEvents.handle('showQuickPick:onSelect', async (_listener, id: number, selectedId: number): Promise<void> => {
      return inputQuickPickRegistry.onDidSelectQuickPickItem(id, selectedId);
    });

    ipcMainEvents.handle(
      'showMessageBox',
      async (_listener, options: MessageBoxOptions): Promise<MessageBoxReturnValue> => {
        return messageBox.showMessageBox(options);
      },
    );

    ipcMainEvents.handle(
      'showMessageBox:onSelect',
      async (_listener, id: number, index: number | undefined, dropdownIndex?: number): Promise<void> => {
        return messageBox.onDidSelectButton(id, index, dropdownIndex);
      },
    );

    ipcMainEvents.handle(
      'util:createHash',
      async (_listener, input: string, algorithm: string = 'sha512'): Promise<string> => {
        return createHash(algorithm, input);
      },
    );

    ipcMainEvents.handle('customPick:values', async (_listener, id: number, indexes: number[]): Promise<void> => {
      return customPickRegistry.onConfirmSelection(id, indexes);
    });

    ipcMainEvents.handle('customPick:close', async (_listener, id: number): Promise<void> => {
      return customPickRegistry.onClose(id);
    });

    ipcMainEvents.handle('image-registry:getRegistries', async (): Promise<readonly containerDesktopAPI.Registry[]> => {
      return imageRegistry.getRegistries();
    });

    ipcMainEvents.handle(
      'image-registry:getSuggestedRegistries',
      async (): Promise<containerDesktopAPI.RegistrySuggestedProvider[]> => {
        return imageRegistry.getSuggestedRegistries();
      },
    );

    ipcMainEvents.handle(
      'image-registry:hasAuthconfigForImage',
      async (_listener, imageName: string): Promise<boolean> => {
        if (imageName.indexOf(',') !== -1) {
          const allImageNames = imageName.split(',');
          let hasAuth = false;
          for (const imageName of allImageNames) {
            hasAuth = hasAuth || imageRegistry.getAuthconfigForImage(imageName) !== undefined;
          }
          return hasAuth;
        }
        const authconfig = imageRegistry.getAuthconfigForImage(imageName);
        return authconfig !== undefined;
      },
    );

    ipcMainEvents.handle('image-registry:getProviderNames', async (): Promise<string[]> => {
      return imageRegistry.getProviderNames();
    });

    ipcMainEvents.handle(
      'image-registry:unregisterRegistry',
      async (_listener, registry: containerDesktopAPI.Registry): Promise<void> => {
        return imageRegistry.unregisterRegistry(registry);
      },
    );

    // Check credentials for a registry
    ipcMainEvents.handle(
      'image-registry:checkCredentials',
      async (_listener, registryCreateOptions: containerDesktopAPI.RegistryCreateOptions): Promise<void> => {
        return imageRegistry.checkCredentials(
          registryCreateOptions.serverUrl,
          registryCreateOptions.username,
          registryCreateOptions.secret,
        );
      },
    );

    ipcMainEvents.handle(
      'image-registry:createRegistry',
      async (
        _listener,
        providerName: string,
        registryCreateOptions: containerDesktopAPI.RegistryCreateOptions,
      ): Promise<void> => {
        await imageRegistry.createRegistry(providerName, registryCreateOptions);
      },
    );

    ipcMainEvents.handle(
      'image-registry:updateRegistry',
      async (_listener, registry: containerDesktopAPI.Registry): Promise<void> => {
        await imageRegistry.updateRegistry(registry);
      },
    );

    ipcMainEvents.handle(
      'image-registry:searchImages',
      async (_listener, options: ImageSearchOptions): Promise<ImageSearchResult[]> => {
        return imageRegistry.searchImages(options);
      },
    );

    ipcMainEvents.handle(
      'image-registry:listImageTags',
      async (_listener, options: ImageTagsListOptions): Promise<string[]> => {
        return imageRegistry.listImageTags(options);
      },
    );

    ipcMainEvents.handle(
      'authentication-provider-registry:getAuthenticationProvidersInfo',
      async (): Promise<readonly AuthenticationProviderInfo[]> => {
        return authentication.getAuthenticationProvidersInfo();
      },
    );

    ipcMainEvents.handle(
      'authentication-provider-registry:requestAuthenticationProviderSignOut',
      async (_listener, providerId: string, sessionId): Promise<void> => {
        return authentication.signOut(providerId, sessionId);
      },
    );

    ipcMainEvents.handle(
      'authentication-provider-registry:requestAuthenticationProviderSignIn',
      async (_listener, requestId: string): Promise<void> => {
        await authentication.executeSessionRequest(requestId);
      },
    );

    ipcMainEvents.handle(
      'configuration-registry:getConfigurationProperties',
      async (): Promise<Record<string, IConfigurationPropertyRecordedSchema>> => {
        return configurationRegistry.getConfigurationProperties();
      },
    );
    ipcMainEvents.handle(
      'configuration-registry:getConfigurationValue',
      async <T>(
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        scope?: containerDesktopAPI.ConfigurationScope,
      ): Promise<T | undefined> => {
        // extract parent key with first name before first . notation
        const parentKey = key.substring(0, key.indexOf('.'));
        // extract child key with first name after first . notation
        const childKey = key.substring(key.indexOf('.') + 1);
        return configurationRegistry.getConfiguration(parentKey, scope).get(childKey);
      },
    );

    ipcMainEvents.handle(
      'list-organizer-registry:loadListConfig',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        availableColumns: string[],
      ): Promise<ListOrganizerItem[]> => {
        return listOrganizerRegistry.loadListConfig(key, availableColumns);
      },
    );

    ipcMainEvents.handle(
      'list-organizer-registry:saveListConfig',
      async (_listener: Electron.IpcMainInvokeEvent, key: string, items: ListOrganizerItem[]): Promise<void> => {
        return listOrganizerRegistry.saveListConfig(key, items);
      },
    );

    ipcMainEvents.handle(
      'list-organizer-registry:resetListConfig',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        availableColumns: string[],
      ): Promise<ListOrganizerItem[]> => {
        return listOrganizerRegistry.resetListConfig(key, availableColumns);
      },
    );

    ipcMainEvents.handle(
      'configuration-registry:updateConfigurationValue',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        value: unknown,
        scope?: containerDesktopAPI.ConfigurationScope | containerDesktopAPI.ConfigurationScope[],
      ): Promise<void> => {
        return configurationRegistry.updateConfigurationValue(key, value, scope);
      },
    );

    ipcMainEvents.handle(
      'experimental-configuration-manager:updateExperimentalConfigurationValue',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        value: unknown,
        scope?: containerDesktopAPI.ConfigurationScope | containerDesktopAPI.ConfigurationScope[],
      ): Promise<void> => {
        return experimentalConfigurationManager.updateExperimentalConfigurationValue(key, value, scope);
      },
    );

    ipcMainEvents.handle(
      'experimental-configuration-manager:isExperimentalConfigurationEnabled',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        scope?: containerDesktopAPI.ConfigurationScope | containerDesktopAPI.ConfigurationScope[],
      ): Promise<boolean> => {
        return experimentalConfigurationManager.isExperimentalConfigurationEnabled(key, scope);
      },
    );

    ipcMainEvents.handle(
      'experimental-configuration-manager:enableExperimentalConfiguration',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        scope?: containerDesktopAPI.ConfigurationScope | containerDesktopAPI.ConfigurationScope[],
      ): Promise<void> => {
        return experimentalConfigurationManager.enableExperimentalConfiguration(key, scope);
      },
    );

    ipcMainEvents.handle(
      'experimental-configuration-manager:disableExperimentalConfiguration',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        key: string,
        scope?: containerDesktopAPI.ConfigurationScope | containerDesktopAPI.ConfigurationScope[],
      ): Promise<void> => {
        return experimentalConfigurationManager.disableExperimentalConfiguration(key, scope);
      },
    );

    ipcMainEvents.handle('contributions:listContributions', async (): Promise<ContributionInfo[]> => {
      return contributionManager.listContributions();
    });

    ipcMainEvents.handle('extension-loader:listExtensions', async (): Promise<ExtensionInfo[]> => {
      return this.extensionLoader.listExtensions();
    });

    ipcMainEvents.handle('featured:getFeaturedExtensions', async (): Promise<FeaturedExtension[]> => {
      return featured.getFeaturedExtensions();
    });

    ipcMainEvents.handle('recommended:getExtensionBanners', async (): Promise<ExtensionBanner[]> => {
      return recommendationsRegistry.getExtensionBanners();
    });

    ipcMainEvents.handle('recommended:getRegistries', async (): Promise<RecommendedRegistry[]> => {
      return recommendationsRegistry.getRegistries();
    });

    ipcMainEvents.handle('catalog:getExtensions', async (): Promise<CatalogExtension[]> => {
      return extensionsCatalog.getExtensions();
    });

    ipcMainEvents.handle('catalog:refreshExtensions', async (): Promise<void> => {
      return extensionsCatalog.refreshCatalog();
    });

    ipcMainEvents.handle(
      'catalog:fetchReadme',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string): Promise<string> => {
        return extensionsCatalog.fetchReadme(extensionId);
      },
    );

    ipcMainEvents.handle('documentation:getItems', async (): Promise<DocumentationInfo[]> => {
      return documentationService.getDocumentationItems();
    });

    ipcMainEvents.handle('documentation:refresh', async (): Promise<void> => {
      return documentationService.refreshDocumentation();
    });

    ipcMainEvents.handle('commands:getCommandPaletteCommands', async (): Promise<CommandInfo[]> => {
      return commandRegistry.getCommandPaletteCommands();
    });

    ipcMainEvents.handle('commands:getCommandPaletteSearchOptions', async (): Promise<CommandPaletteSearchOption[]> => {
      return commandRegistry.getCommandPaletteSearchOptions();
    });

    ipcMainEvents.handle(
      'extension-loader:stopExtension',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string): Promise<void> => {
        return this.extensionLoader.stopExtension(extensionId);
      },
    );
    ipcMainEvents.handle(
      'extension-loader:startExtension',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string): Promise<void> => {
        return this.extensionLoader.startExtension(extensionId);
      },
    );
    ipcMainEvents.handle(
      'extension-updater:updateExtension',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string, ociUri: string): Promise<void> => {
        return extensionsUpdater.updateExtension(extensionId, ociUri);
      },
    );
    ipcMainEvents.handle(
      'extension-loader:removeExtension',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string): Promise<void> => {
        return this.extensionLoader.removeExtensionPerUserRequest(extensionId);
      },
    );

    ipcMainEvents.handle(
      'extension-loader:ensureExtensionIsEnabled',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string): Promise<void> => {
        return this.extensionLoader.ensureExtensionIsEnabled(extensionId);
      },
    );

    ipcMainEvents.handle(
      'extension-loader:setExtensionAutoUpdate',
      async (_listener: Electron.IpcMainInvokeEvent, extensionId: string, enabled: boolean): Promise<void> => {
        return this.extensionLoader.setExtensionAutoUpdate(extensionId, enabled);
      },
    );

    ipcMainEvents.handle(
      'shell:openExternal',
      async (_listener: Electron.IpcMainInvokeEvent, link: string): Promise<void> => {
        if (securityRestrictionCurrentHandler.handler) {
          await securityRestrictionCurrentHandler.handler(link);
        } else {
          await shell.openExternal(link);
        }
      },
    );

    ipcMainEvents.handle('os:getPlatform', async (): Promise<string> => {
      return os.platform();
    });
    ipcMainEvents.handle('os:getArch', async (): Promise<string> => {
      return os.arch();
    });
    ipcMainEvents.handle('os:getHostname', async (): Promise<string> => {
      return os.hostname();
    });
    ipcMainEvents.handle('os:getHostFreeDiskSize', async (): Promise<number> => {
      return (await checkDiskSpace(os.homedir())).free;
    });
    ipcMainEvents.handle('os:getHostMemory', async (): Promise<number> => {
      return os.totalmem();
    });
    ipcMainEvents.handle('os:getHostCpu', async (): Promise<number> => {
      return os.cpus().length;
    });

    ipcMainEvents.handle(
      'provider-registry:startProviderLifecycle',
      async (_listener: Electron.IpcMainInvokeEvent, providerId: string): Promise<void> => {
        return providerRegistry.startProviderLifecycle(providerId);
      },
    );

    ipcMainEvents.handle(
      'provider-registry:stopProviderLifecycle',
      async (_listener: Electron.IpcMainInvokeEvent, providerId: string): Promise<void> => {
        return providerRegistry.stopProviderLifecycle(providerId);
      },
    );

    ipcMainEvents.handle(
      'proxy:updateSettings',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        proxySettings: containerDesktopAPI.ProxySettings,
      ): Promise<void> => {
        return proxy.setProxy(proxySettings);
      },
    );

    ipcMainEvents.handle(
      'proxy:setState',
      async (_listener: Electron.IpcMainInvokeEvent, state: ProxyState): Promise<void> => {
        return proxy.setState(state);
      },
    );

    ipcMainEvents.handle('proxy:getSettings', async (): Promise<containerDesktopAPI.ProxySettings | undefined> => {
      return proxy.proxy;
    });

    ipcMainEvents.handle('proxy:getState', async (): Promise<ProxyState> => {
      return proxy.getState();
    });

    ipcMainEvents.handle(
      'provider-registry:startProviderConnectionLifecycle',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        providerId: string,
        providerConnectionInfo: ProviderConnectionInfo,
        loggerId: string,
      ): Promise<void> => {
        const task = taskManager.createTask({
          title: `Starting ${providerConnectionInfo.name}`,
          action: {
            name: 'Go to task >',
            execute: () => {
              navigationManager.navigateToProviderConnection(providerId, providerConnectionInfo);
            },
          },
        });

        const logger = this.getLogHandler('provider-registry:taskConnection-onData', loggerId);
        return providerRegistry
          .startProviderConnection(providerId, providerConnectionInfo, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while starting container provider: ${err}`;
            logger.error(err);
            throw err;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:stopProviderConnectionLifecycle',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        providerId: string,
        providerConnectionInfo: ProviderConnectionInfo,
        loggerId: string,
      ): Promise<void> => {
        const task = taskManager.createTask({
          title: `Stopping ${providerConnectionInfo.name}`,
          action: {
            name: 'Go to task >',
            execute: () => {
              navigationManager.navigateToProviderConnection(providerId, providerConnectionInfo);
            },
          },
        });

        const logger = this.getLogHandler('provider-registry:taskConnection-onData', loggerId);
        await providerRegistry
          .stopProviderConnection(providerId, providerConnectionInfo, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while stopping container provider: ${err}`;
            logger.error(err);
            throw err;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:restartProviderConnectionLifecycle',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        providerId: string,
        providerConnectionInfo: ProviderConnectionInfo,
        loggerId: string,
      ): Promise<void> => {
        const task = taskManager.createTask({
          title: `Restarting ${providerConnectionInfo.name}`,
          action: {
            name: 'Go to task >',
            execute: () => {
              navigationManager.navigateToProviderConnection(providerId, providerConnectionInfo);
            },
          },
        });

        const logger = this.getLogHandler('provider-registry:taskConnection-onData', loggerId);
        return providerRegistry
          .restartProviderConnection(providerId, providerConnectionInfo, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while restarting container provider: ${err}`;
            logger.error(err);
            throw err;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:editProviderConnectionLifecycle',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        providerId: string,
        providerConnectionInfo: ProviderConnectionInfo,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        params: { [key: string]: any },
        loggerId: string,
        tokenId: number | undefined,
        taskId: number | undefined,
      ): Promise<void> => {
        const logger = this.getLogHandler('provider-registry:taskConnection-onData', loggerId);
        let token;
        if (tokenId) {
          const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(tokenId);
          token = tokenSource?.token;
        }

        const task = taskManager.createTask({
          title: `Updating ${providerConnectionInfo.name} provider`,
          action: {
            name: 'Open task',
            execute: () => {
              navigationManager.navigateToProviderTask(providerId, taskId).catch((err: unknown) => console.error(err));
            },
          },
        });

        return providerRegistry
          .editProviderConnection(providerId, providerConnectionInfo, params, logger, token)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while updating container provider: ${err}`;
            logger.error(err);
            throw err;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:deleteProviderConnectionLifecycle',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        providerId: string,
        providerConnectionInfo: ProviderConnectionInfo,
        loggerId: string,
      ): Promise<void> => {
        const task = taskManager.createTask({
          title: `Deleting ${providerConnectionInfo.name}`,
          action: {
            name: 'Go to resources',
            execute: () => {
              navigationManager.navigateToResources().catch((err: unknown) => console.error(err));
            },
          },
        });

        const logger = this.getLogHandler('provider-registry:taskConnection-onData', loggerId);
        return providerRegistry
          .deleteProviderConnection(providerId, providerConnectionInfo, logger)
          .then(result => {
            task.status = 'success';
            return result;
          })
          .catch((err: unknown) => {
            task.error = `Something went wrong while trying to delete ${providerConnectionInfo.name}`;
            logger.error(err);
            throw err;
          })
          .finally(() => {
            logger.onEnd();
          });
      },
    );

    const taskConnectionUtils = new TaskConnectionUtils({
      getLogHandler: this.getLogHandler.bind(this),
      cancellationTokenRegistry,
      taskManager,
    });

    ipcMainEvents.handle(
      'provider-registry:createContainerProviderConnection',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        internalProviderId: string,
        params: { [key: string]: unknown },
        loggerId: string,
        tokenId: number | undefined,
        taskId: number | undefined,
      ): Promise<void> => {
        const providerName = providerRegistry.getProviderInfo(internalProviderId)?.name;
        return taskConnectionUtils.withTask({
          loggerId,
          tokenId,
          title: `Creating ${providerName ?? 'Container'} provider`,
          navigateToTask: () => navigationManager.navigateToProviderTask(internalProviderId, taskId),
          execute: (logger: LoggerWithEnd, token?: containerDesktopAPI.CancellationToken) =>
            providerRegistry.createContainerProviderConnection(internalProviderId, params, logger, token),
          executeErrorMsg: (err: unknown) => `Something went wrong while trying to create provider: ${err}`,
        });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:auditConnectionParameters',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        internalProviderId: string,
        params: containerDesktopAPI.AuditRequestItems,
      ): Promise<containerDesktopAPI.AuditResult> => {
        return await providerRegistry.auditConnectionParameters(internalProviderId, params);
      },
    );

    ipcMainEvents.handle(
      'provider-registry:createKubernetesProviderConnection',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        internalProviderId: string,
        params: { [key: string]: unknown },
        loggerId: string,
        tokenId: number | undefined,
        taskId: number | undefined,
      ): Promise<void> => {
        const providerName = providerRegistry.getProviderInfo(internalProviderId)?.name;
        return taskConnectionUtils.withTask({
          loggerId,
          tokenId,
          title: `Creating ${providerName ?? 'Kubernetes'} provider`,
          navigateToTask: () => navigationManager.navigateToProviderTask(internalProviderId, taskId),
          execute: (logger: LoggerWithEnd, token?: containerDesktopAPI.CancellationToken) =>
            providerRegistry.createKubernetesProviderConnection(internalProviderId, params, logger, token),
          executeErrorMsg: (err: unknown) => `Something went wrong while trying to create provider: ${err}`,
        });
      },
    );

    ipcMainEvents.handle(
      'provider-registry:createVmProviderConnection',
      async (
        _listener: Electron.IpcMainInvokeEvent,
        internalProviderId: string,
        params: { [key: string]: unknown },
        loggerId: string,
        tokenId: number | undefined,
        taskId: number | undefined,
      ): Promise<void> => {
        const providerName = providerRegistry.getProviderInfo(internalProviderId)?.name;
        return taskConnectionUtils.withTask({
          loggerId,
          tokenId,
          title: `Creating ${providerName ?? 'VM'} provider`,
          navigateToTask: () => navigationManager.navigateToProviderTask(internalProviderId, taskId),
          execute: (logger: LoggerWithEnd, token?: containerDesktopAPI.CancellationToken) =>
            providerRegistry.createVmProviderConnection(internalProviderId, params, logger, token),
          executeErrorMsg: (err: unknown) => `Something went wrong while trying to create provider: ${err}`,
        });
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:createPod',
      async (_listener, namespace: string, pod: V1Pod): Promise<V1Pod> => {
        return kubernetesClient.createPod(namespace, pod);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:createService',
      async (_listener, namespace: string, service: V1Service): Promise<V1Service> => {
        return kubernetesClient.createService(namespace, service);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:createIngress',
      async (_listener, namespace: string, ingress: V1Ingress): Promise<V1Ingress> => {
        return kubernetesClient.createIngress(namespace, ingress);
      },
    );

    ipcMainEvents.handle('kubernetes-client:listRoutes', async (): Promise<V1Route[]> => {
      return kubernetesClient.listRoutes();
    });

    ipcMainEvents.handle(
      'kubernetes-client:readPodLog',
      async (_listener, name: string, container: string, onDataId: number): Promise<void> => {
        return kubernetesClient.readPodLog(name, container, (name: string, data: string) => {
          this.getWebContentsSender().send('kubernetes-client:readPodLog-onData', onDataId, name, data);
        });
      },
    );

    ipcMainEvents.handle('kubernetes-client:deletePod', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deletePod(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteDeployment', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteDeployment(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteConfigMap', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteConfigMap(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteCronJob', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteCronJob(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteJob', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteJob(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteSecret', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteSecret(name);
    });

    ipcMainEvents.handle(
      'kubernetes-client:deletePersistentVolumeClaim',
      async (_listener, name: string): Promise<void> => {
        return kubernetesClient.deletePersistentVolumeClaim(name);
      },
    );

    ipcMainEvents.handle('kubernetes-client:deleteIngress', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteIngress(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteRoute', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteRoute(name);
    });

    ipcMainEvents.handle('kubernetes-client:deleteService', async (_listener, name: string): Promise<void> => {
      return kubernetesClient.deleteService(name);
    });

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedSecret',
      async (_listener, name: string, namespace: string): Promise<V1Secret | undefined> => {
        return kubernetesClient.readNamespacedSecret(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedCronJob',
      async (_listener, name: string, namespace: string): Promise<V1CronJob | undefined> => {
        return kubernetesClient.readNamespacedCronJob(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedJob',
      async (_listener, name: string, namespace: string): Promise<V1Job | undefined> => {
        return kubernetesClient.readNamespacedJob(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedPersistentVolumeClaim',
      async (_listener, name: string, namespace: string): Promise<V1PersistentVolumeClaim | undefined> => {
        return kubernetesClient.readNamespacedPersistentVolumeClaim(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedDeployment',
      async (_listener, name: string, namespace: string): Promise<V1Deployment | undefined> => {
        return kubernetesClient.readNamespacedDeployment(name, namespace);
      },
    );

    ipcMainEvents.handle('kubernetes-client:readNode', async (_listener, name: string): Promise<V1Node | undefined> => {
      return kubernetesClient.readNode(name);
    });

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedIngress',
      async (_listener, name: string, namespace: string): Promise<V1Ingress | undefined> => {
        return kubernetesClient.readNamespacedIngress(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedRoute',
      async (_listener, name: string, namespace: string): Promise<V1Route | undefined> => {
        return kubernetesClient.readNamespacedRoute(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedService',
      async (_listener, name: string, namespace: string): Promise<V1Service | undefined> => {
        return kubernetesClient.readNamespacedService(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:createResourcesFromFile',
      async (_listener, context: string, file: string, namespace: string): Promise<void> => {
        return kubernetesClient.createResourcesFromFile(context, file, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:applyResourcesFromFile',
      async (_listener, context: string, file: string, namespace?: string): Promise<KubernetesObject[]> => {
        return kubernetesClient.applyResourcesFromFile(context, file, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:applyResourcesFromYAML',
      async (_listener, context: string, yaml: string): Promise<KubernetesObject[]> => {
        return kubernetesClient.applyResourcesFromYAML(context, yaml);
      },
    );

    ipcMainEvents.handle('kubernetes-client:getPortForwards', async (_listener): Promise<ForwardConfig[]> => {
      return kubernetesClient.getPortForwards();
    });

    ipcMainEvents.handle(
      'kubernetes-client:createPortForward',
      async (_listener, options: ForwardOptions): Promise<ForwardConfig> => {
        return kubernetesClient.createPortForward(options);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:deletePortForward',
      async (_listener, config: ForwardConfig): Promise<void> => {
        return kubernetesClient.deletePortForward(config);
      },
    );

    ipcMainEvents.handle(
      'openshift-client:createRoute',
      async (_listener, namespace: string, route: V1Route): Promise<V1Route> => {
        return kubernetesClient.createOpenShiftRoute(namespace, route);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:listNamespacedPod',
      async (_listener, namespace: string, fieldSelector?: string, labelSelector?: string): Promise<V1PodList> => {
        return kubernetesClient.listNamespacedPod(namespace, fieldSelector, labelSelector);
      },
    );

    ipcMainEvents.handle('kubernetes-client:listNamespaces', async (): Promise<V1NamespaceList> => {
      return kubernetesClient.listNamespaces();
    });

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedPod',
      async (_listener, name: string, namespace: string): Promise<V1Pod | undefined> => {
        return kubernetesClient.readNamespacedPod(name, namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:readNamespacedConfigMap',
      async (_listener, name: string, namespace: string): Promise<V1ConfigMap | undefined> => {
        return kubernetesClient.readNamespacedConfigMap(name, namespace);
      },
    );

    ipcMainEvents.handle('kubernetes-client:isAPIGroupSupported', async (_listener, group): Promise<boolean> => {
      return kubernetesClient.isAPIGroupSupported(group);
    });

    ipcMainEvents.handle('kubernetes-client:getCurrentContextName', async (): Promise<string | undefined> => {
      return kubernetesClient.getCurrentContextName();
    });

    ipcMainEvents.handle('kubernetes-client:getContexts', async (): Promise<KubernetesContext[]> => {
      return kubernetesClient.getContexts();
    });

    ipcMainEvents.handle('kubernetes-client:getDetailedContexts', async (): Promise<KubeContext[]> => {
      return kubernetesClient.getDetailedContexts();
    });

    ipcMainEvents.handle('kubernetes-client:getClusters', async (): Promise<Cluster[]> => {
      return kubernetesClient.getClusters();
    });

    ipcMainEvents.handle('kubernetes-client:getUsers', async (): Promise<User[]> => {
      return kubernetesClient.getUsers();
    });

    ipcMainEvents.handle('kubernetes-client:getCurrentNamespace', async (): Promise<string | undefined> => {
      return kubernetesClient.getCurrentNamespace();
    });

    ipcMainEvents.handle(
      'kubernetes-client:setCurrentNamespace',
      async (_listener, namespace: string): Promise<void> => {
        return kubernetesClient.setCurrentNamespace(namespace);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:deleteContext',
      async (_listener, contextName: string): Promise<KubernetesContext[]> => {
        return kubernetesClient.deleteContext(contextName);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:duplicateContext',
      async (_listener, contextName: string): Promise<void> => {
        return kubernetesClient.duplicateContext(contextName);
      },
    );
    ipcMainEvents.handle(
      'kubernetes-client:updateContext',
      async (
        _listener,
        contextName: string,
        newContextName: string,
        newContextNamespace: string,
        newContextCluster: string,
        newContextUser: string,
      ): Promise<void> => {
        return kubernetesClient.updateContext(
          contextName,
          newContextName,
          newContextNamespace,
          newContextCluster,
          newContextUser,
        );
      },
    );

    ipcMainEvents.handle('kubernetes-client:setContext', async (_listener, contextName: string): Promise<void> => {
      return kubernetesClient.setContext(contextName);
    });

    ipcMainEvents.handle(
      'kubernetes-client:getContextsGeneralState',
      async (): Promise<Map<string, ContextGeneralState>> => {
        return kubernetesClient.getContextsGeneralState();
      },
    );

    ipcMainEvents.handle('kubernetes-client:getCurrentContextGeneralState', async (): Promise<ContextGeneralState> => {
      return kubernetesClient.getCurrentContextGeneralState();
    });

    ipcMainEvents.handle(
      'kubernetes-client:registerGetCurrentContextResources',
      async (_listener, resourceName: ResourceName): Promise<KubernetesObject[]> => {
        return kubernetesClient.registerGetCurrentContextResources(resourceName);
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:unregisterGetCurrentContextResources',
      async (_listener, resourceName: ResourceName): Promise<KubernetesObject[]> => {
        return kubernetesClient.unregisterGetCurrentContextResources(resourceName);
      },
    );

    ipcMainEvents.handle('kubernetes:getContextsHealths', async (_listener): Promise<ContextHealth[]> => {
      return kubernetesClient.getContextsHealths();
    });

    ipcMainEvents.handle('kubernetes:getContextsPermissions', async (_listener): Promise<ContextPermission[]> => {
      return kubernetesClient.getContextsPermissions();
    });

    ipcMainEvents.handle('kubernetes:getResourcesCount', async (_listener): Promise<ResourceCount[]> => {
      return kubernetesClient.getResourcesCount();
    });

    ipcMainEvents.handle('kubernetes:getActiveResourcesCount', async (_listener): Promise<ResourceCount[]> => {
      return kubernetesClient.getActiveResourcesCount();
    });

    ipcMainEvents.handle(
      'kubernetes:getResources',
      async (_listener, contextNames: string[], resourceName: string): Promise<KubernetesContextResources[]> => {
        return kubernetesClient.getResources(contextNames, resourceName);
      },
    );

    const kubernetesExecCallbackMap = new Map<
      number,
      { onStdIn: (data: string) => void; onResize: (columns: number, rows: number) => void }
    >();
    ipcMainEvents.handle(
      'kubernetes-client:execIntoContainer',
      async (_listener, podName: string, containerName: string, onDataId: number): Promise<number> => {
        const execInvocation = await kubernetesClient.execIntoContainer(
          podName,
          containerName,
          (stdOut: Buffer) => {
            this.getWebContentsSender().send('kubernetes-client:execIntoContainer-onData', onDataId, stdOut);
          },
          (stdErr: Buffer) => {
            this.getWebContentsSender().send('kubernetes-client:execIntoContainer-onError', onDataId, stdErr);
          },
          () => {
            this.getWebContentsSender().send('kubernetes-client:execIntoContainer-onClose', onDataId);
            kubernetesExecCallbackMap.delete(onDataId);
          },
        );
        kubernetesExecCallbackMap.set(onDataId, execInvocation);

        return onDataId;
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:execIntoContainerSend',
      async (_listener, onDataId: number, content: string): Promise<void> => {
        const callback = kubernetesExecCallbackMap.get(onDataId);
        if (callback) {
          callback.onStdIn(content);
        }
      },
    );

    ipcMainEvents.handle(
      'kubernetes-client:execIntoContainerResize',
      async (_listener, onDataId: number, width: number, height: number): Promise<void> => {
        const callback = kubernetesExecCallbackMap.get(onDataId);
        if (callback) {
          callback.onResize(width, height);
        }
      },
    );

    ipcMainEvents.handle('kubernetes-client:refreshContextState', async (_listener, context: string): Promise<void> => {
      return kubernetesClient.refreshContextState(context);
    });

    ipcMainEvents.handle('feedback:send', async (_listener, feedbackProperties: FeedbackProperties): Promise<void> => {
      return telemetry.sendFeedback(feedbackProperties);
    });

    ipcMainEvents.handle('feedback:GitHubPreview', async (_listener, properties: GitHubIssue): Promise<void> => {
      return feedback.openGitHubIssue(properties);
    });

    ipcMainEvents.handle(
      'feedback:getGitHubFeedbackLinks',
      async (_listener): Promise<{ [category: string]: string } | undefined> => {
        return feedback.getGitHubFeedbackLinks();
      },
    );

    ipcMainEvents.handle(
      'feedback:getFeedbackLinks',
      async (_listener): Promise<{ [category: string]: string } | undefined> => {
        return feedback.getFeedbackLinks();
      },
    );

    ipcMainEvents.handle('feedback:getFeedbackMessages', async (): Promise<FeedbackMessages> => {
      return feedback.getFeedbackMessages();
    });

    ipcMainEvents.handle('cancellableTokenSource:create', async (): Promise<number> => {
      return cancellationTokenRegistry.createCancellationTokenSource();
    });

    ipcMainEvents.handle('cancellableToken:cancel', async (_listener, id: number): Promise<void> => {
      const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(id);
      if (!tokenSource?.token.isCancellationRequested) {
        tokenSource?.dispose(true);
      }
    });

    ipcMainEvents.handle('telemetry:getTelemetryMessages', async (): Promise<TelemetryMessages> => {
      return telemetry.getTelemetryMessages();
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ipcMainEvents.handle(
      'telemetry:track',
      async (_listener, event: string, eventProperties?: FeedbackProperties): Promise<void> => {
        return telemetry.track(event, eventProperties);
      },
    );

    ipcMainEvents.handle('telemetry:page', async (_listener, name: string): Promise<void> => {
      return telemetry.track(EventType.PAGE, { name: name });
    });

    ipcMainEvents.handle('telemetry:configure', async (): Promise<void> => {
      return telemetry.configureTelemetry();
    });

    ipcMainEvents.handle('app:getVersion', async (): Promise<string> => {
      return app.getVersion();
    });

    ipcMainEvents.handle('iconRegistry:listIcons', async (): Promise<IconInfo[]> => {
      return iconRegistry.listIcons();
    });

    ipcMainEvents.handle('colorRegistry:listColors', async (_listener, themeId: string): Promise<ColorInfo[]> => {
      return colorRegistry.listColors(themeId);
    });

    ipcMainEvents.handle('colorRegistry:getThemeInfo', async (_listener, themeId: string): Promise<ThemeInfo> => {
      return colorRegistry.getThemeInfo(themeId);
    });

    ipcMainEvents.handle('viewRegistry:listViewsContributions', async (_listener): Promise<ViewInfoUI[]> => {
      return viewRegistry.listViewsContributions();
    });

    ipcMainEvents.handle('webview:devtools:register', async (_listener, webcontentId: number): Promise<void> => {
      return webviewRegistry.registerWebviewDevTools(webcontentId);
    });

    ipcMainEvents.handle('webview:devtools:cleanup', async (_listener, webcontentId: number): Promise<void> => {
      return webviewRegistry.cleanupWebviewDevTools(webcontentId);
    });

    ipcMainEvents.handle('webviewRegistry:listWebviews', async (_listener): Promise<WebviewInfo[]> => {
      return webviewRegistry.listWebviews();
    });
    ipcMainEvents.handle(
      'webviewRegistry:post-message',
      async (_listener, id: string, message: { data: unknown }): Promise<void> => {
        return webviewRegistry.postMessageToWebview(id, message);
      },
    );
    ipcMainEvents.handle(
      'webviewRegistry:update-state',
      async (_listener, id: string, state: unknown): Promise<void> => {
        return webviewRegistry.updateWebviewState(id, state);
      },
    );

    ipcMainEvents.handle(
      'webviewRegistry:makeDefaultWebviewVisible',
      async (_listener, webviewId: string): Promise<void> => {
        return webviewRegistry.makeDefaultWebviewVisible(webviewId);
      },
    );

    ipcMainEvents.handle(
      'viewRegistry:fetchViewsContributions',
      async (_listener, id: string): Promise<ViewInfoUI[]> => {
        return viewRegistry.fetchViewsContributions(id);
      },
    );

    ipcMainEvents.handle('window:minimize', async (): Promise<void> => {
      const window = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
      if (!window) {
        return;
      }
      window.minimize();
    });

    ipcMainEvents.handle('window:maximize', async (): Promise<void> => {
      const window = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
      if (!window) {
        return;
      }
      if (window.isMaximized()) {
        window.unmaximize();
        return;
      }
      window.maximize();
    });

    ipcMainEvents.handle('window:close', async (): Promise<void> => {
      const window = BrowserWindow.getAllWindows().find(w => !w.isDestroyed());
      if (!window) {
        return;
      }
      window.close();
    });

    ipcMainEvents.handle('welcome:getWelcomeMessages', async (): Promise<WelcomeMessages> => {
      return welcome.getWelcomeMessages();
    });

    ipcMainEvents.handle('product:getUrlProtocol', async (): Promise<string> => {
      return product.urlProtocol;
    });

    ipcMainEvents.handle(
      'navigation:navigateToRoute',
      async (_listener, routeId: string, ...args: unknown[]): Promise<void> => {
        return navigationManager.navigateToRoute(routeId, ...args);
      },
    );

    ipcMainEvents.handle(
      'navigation:navigateToHistoryEntry',
      async (_listener, extensionId: string, entryId: string): Promise<void> => {
        navigationManager.navigateToHistoryEntry(extensionId, entryId);
      },
    );

    ipcMainEvents.handle('navigation:getSearchableRoutes', async () => {
      return navigationManager.getSearchableRoutes();
    });

    ipcMainEvents.handle('onboardingRegistry:listOnboarding', async (): Promise<OnboardingInfo[]> => {
      return onboardingRegistry.listOnboarding();
    });

    ipcMainEvents.handle(
      'onboardingRegistry:getOnboarding',
      async (_listener, extension: string): Promise<OnboardingInfo | undefined> => {
        return onboardingRegistry.getOnboarding(extension);
      },
    );

    ipcMainEvents.handle(
      'onboardingRegistry:updateStepState',
      async (_listener, status: OnboardingStatus, extension: string, stepId?: string): Promise<void> => {
        return onboardingRegistry.updateStepState(status, extension, stepId);
      },
    );

    ipcMainEvents.handle(
      'onboardingRegistry:resetOnboarding',
      async (_listener, extensions: string[]): Promise<void> => {
        return onboardingRegistry.resetOnboarding(extensions);
      },
    );

    ipcMainEvents.handle('notificationRegistry:listNotifications', async (): Promise<NotificationCard[]> => {
      return notificationRegistry.getNotifications();
    });

    ipcMainEvents.handle(
      'notificationRegistry:addNotification',
      async (_listener, notification: NotificationCardOptions): Promise<void> => {
        notificationRegistry.addNotification(notification);
      },
    );

    ipcMainEvents.handle('notificationRegistry:removeNotification', async (_listener, id: number): Promise<void> => {
      return notificationRegistry.removeNotificationById(id);
    });

    ipcMainEvents.handle('notificationRegistry:clearNotificationsQueue', async (): Promise<void> => {
      return notificationRegistry.removeAll();
    });

    ipcMainEvents.handle('image-checker:getProviders', async (): Promise<ImageCheckerInfo[]> => {
      return imageChecker.getImageCheckerProviders();
    });

    ipcMainEvents.handle(
      'image-checker:check',
      async (
        _listener,
        id: string,
        engineId: string,
        imageId: string,
        tokenId?: number,
      ): Promise<containerDesktopAPI.ImageChecks | undefined> => {
        let token;
        if (tokenId) {
          const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(tokenId);
          token = tokenSource?.token;
        }
        const image = await containerProviderRegistry.getImageInfo(engineId, imageId);
        return imageChecker.check(id, image, token);
      },
    );

    ipcMainEvents.handle('image-files:getProviders', async (): Promise<ImageFilesInfo[]> => {
      return imageFiles.getImageFilesProviders();
    });

    ipcMainEvents.handle(
      'image-files:getFilesystemLayers',
      async (
        _listener,
        id: string,
        engineId: string,
        imageId: string,
        tokenId?: number,
      ): Promise<ImageFilesystemLayersUI | undefined> => {
        let token;
        if (tokenId) {
          const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(tokenId);
          token = tokenSource?.token;
        }
        const image = await containerProviderRegistry.getImageInfo(engineId, imageId);
        return imageFiles.getFilesystemLayers(id, image, token);
      },
    );

    ipcMainEvents.handle('webview:get-preload-script', async (): Promise<string> => {
      const preloadScriptPath = path.join(__dirname, '../../preload-webview/dist/index.cjs');
      return `file://${preloadScriptPath}`;
    });

    ipcMainEvents.handle('webview:get-registry-http-port', async (): Promise<number> => {
      return webviewRegistry.getRegistryHttpPort();
    });

    ipcMainEvents.handle('learning-center:listGuides', async () => {
      return downloadGuideList();
    });

    ipcMainEvents.handle('explore-features:listFeatures', async () => {
      return exploreFeatures.downloadFeaturesList();
    });

    ipcMainEvents.handle('explore-features:closeFeatureCard', async (_listener, featureId: string): Promise<void> => {
      return exploreFeatures.closeFeatureCard(featureId);
    });

    ipcMainEvents.handle(
      'dialog:openDialog',
      async (_listener, dialogId: string, options: containerDesktopAPI.OpenDialogOptions): Promise<void> => {
        dialogRegistry.openDialog(options, dialogId).catch((error: unknown) => {
          console.error('Error opening dialog', error);
        });
      },
    );
    ipcMainEvents.handle(
      'dialog:saveDialog',
      async (
        _listener,
        dialogId: string,
        options: containerDesktopAPI.SaveDialogOptions,
      ): Promise<containerDesktopAPI.Uri | undefined> => {
        return dialogRegistry.saveDialog(options, dialogId);
      },
    );
    ipcMainEvents.handle(
      'context:collectAllValues',
      async (): Promise<Record<string, unknown>> => context.collectAllValues(),
    );

    ipcMainEvents.handle(
      'docker-compatibility:getSystemDockerSocketMappingStatus',
      async (): Promise<DockerSocketMappingStatusInfo> => {
        return dockerCompatibility.getSystemDockerSocketMappingStatus();
      },
    );

    ipcMainEvents.handle('path:relative', async (_listener, from: string, to: string): Promise<string> => {
      return path.relative(from, to);
    });

    ipcMainEvents.handle(
      'extension-development-folders:getDevelopmentFolders',
      async (): Promise<ExtensionDevelopmentFolderInfo[]> => {
        return extensionDevelopmentFolders.getDevelopmentFolders();
      },
    );

    ipcMainEvents.handle(
      'extension-development-folders:addDevelopmentFolder',
      async (_listener: unknown, path: string): Promise<void> => {
        return extensionDevelopmentFolders.addDevelopmentFolder(path);
      },
    );

    ipcMainEvents.handle(
      'extension-development-folders:removeDevelopmentFolder',
      async (_listener: unknown, path: string): Promise<void> => {
        return extensionDevelopmentFolders.removeDevelopmentFolder(path);
      },
    );

    ipcMainEvents.handle(
      'extension-development:getExtensionDevelopmentDocsLink',
      async (_listener): Promise<string | undefined> => {
        return product.extensions.developmentDocumentation;
      },
    );

    ipcMainEvents.handle(
      'kubernetes:getTroubleshootingInformation',
      async (_listener: unknown): Promise<KubernetesTroubleshootingInformation> => {
        return kubernetesClient.getTroubleshootingInformation();
      },
    );

    ipcMainEvents.handle('statusbar:pin:get-options', async (): Promise<Array<PinOption>> => {
      return pinRegistry.getOptions();
    });

    ipcMainEvents.handle('statusbar:pin', async (_listener, optionId: string): Promise<void> => {
      return pinRegistry.pin(optionId);
    });

    ipcMainEvents.handle('statusbar:unpin', async (_listener, optionId: string): Promise<void> => {
      return pinRegistry.unpin(optionId);
    });

    const dockerDesktopInstallation = new DockerDesktopInstallation(
      apiSender,
      containerProviderRegistry,
      contributionManager,
      directories,
    );
    await dockerDesktopInstallation.init();

    const dockerExtensionAdapter = new DockerPluginAdapter(contributionManager, containerProviderRegistry);
    dockerExtensionAdapter.init();

    container.bind<ExtensionInstaller>(ExtensionInstaller).toSelf().inSingletonScope();
    const extensionInstaller = container.get(ExtensionInstaller);
    await extensionInstaller.init();

    container.bind<ExtensionsUpdater>(ExtensionsUpdater).toSelf().inSingletonScope();
    const extensionsUpdater = container.get(ExtensionsUpdater);

    await contributionManager.init();

    this.markAsReady();

    apiSender.send('starting-extensions', `${this.isReady}`);
    console.log('System ready. Loading extensions...');
    try {
      await this.extensionLoader.start();
      console.log('PluginSystem: initialization done.');
    } finally {
      apiSender.send('extensions-started');
      this.markAsExtensionsStarted();
    }
    extensionsUpdater.init().catch((err: unknown) => console.error('Unable to perform extension updates', err));
    autoStartEngine.start().catch((err: unknown) => console.error('Unable to perform autostart', err));
    await exploreFeatures.init();
    apiSender.send('explore-features-loaded');
    return this.extensionLoader;
  }

  markAsExtensionsStarted(): void {
    this.isExtensionsStarted = true;
    this.parentContainer.get<PromiseWithResolvers<void>>(ExtensionsStarted).resolve();
  }

  markAsReady(): void {
    this.isReady = true;
    this.parentContainer.get<PromiseWithResolvers<void>>(ExtensionSystemReady).resolve();
  }

  getLogHandler(channel: string, loggerId: string): LoggerWithEnd {
    const safeSend = (messageType: string, data?: unknown): void => {
      try {
        this.getWebContentsSender().send(channel, loggerId, messageType, data);
      } catch (err) {
        console.error('Failed to send log message to renderer:', err);
      }
    };

    return {
      log: (...data: unknown[]): void => safeSend('log', data),
      warn: (...data: unknown[]): void => safeSend('warn', data),
      error: (...data: unknown[]): void => safeSend('error', data),
      onEnd: (): void => safeSend('finish'),
    };
  }

  createAbortControllerOnCancellationToken(
    cancellationTokenRegistry: CancellationTokenRegistry,
    cancellableTokenId?: number,
  ): AbortController | undefined {
    if (!cancellableTokenId) {
      return undefined;
    }
    const abortController = new AbortController();
    const tokenSource = cancellationTokenRegistry.getCancellationTokenSource(cancellableTokenId);
    const token = tokenSource?.token;
    token?.onCancellationRequested(() => {
      // if the token is cancelled, we trigger the abort on the AbortController
      abortController.abort();
    });
    return abortController;
  }
}
