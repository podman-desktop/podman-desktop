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

import type { IDisposable, NotificationCard } from '@desktop-framework/api';
import { type IConfigurationNode, IConfigurationRegistry } from '@desktop-framework/api/configuration';
import { inject, injectable, preDestroy } from 'inversify';
import { coerce, satisfies } from 'semver';
import { z } from 'zod';

import { ExtensionApiVersion } from '/@/plugin/extension/extension-api-version.js';
import { ExtensionPlatformService } from '/@/plugin/extension/extension-platform.js';
import { NotificationRegistry } from '/@/plugin/tasks/notification-registry.js';
import product from '/@product.json' with { type: 'json' };

const SECTION = 'dashboard';
const ENABLED_KEY = 'remoteNotifications.enabled';
const URL_KEY = 'remoteNotifications.url';
const DISMISSED_KEY = 'remoteNotifications.dismissed';

const EXTENSION_ID_PREFIX = 'remote-notification:';

// the user can turn off each category. They are listed by priority, as only a few notifications are displayed
const CATEGORIES = ['critical', 'announcement', 'community'] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_SETTINGS: Record<Category, { displayName: string; description: string }> = {
  critical: { displayName: 'Critical issues', description: 'Show security advisories and critical bugs' },
  announcement: { displayName: 'Announcements', description: 'Show general announcements' },
  community: { displayName: 'Community', description: 'Show community news and events' },
};

function categoryKey(category: Category): string {
  return `remoteNotifications.categories.${category}`;
}

const RemoteNotificationSchema = z.object({
  // stable identifier, used to remember that the user dismissed the notification
  id: z.string().min(1),
  category: z.enum(CATEGORIES).default('announcement'),
  type: z.enum(['info', 'warn', 'error']),
  title: z.string().min(1),
  body: z.string().optional(),
  link: z.object({ title: z.string().min(1), url: z.url({ protocol: /^https$/ }) }).optional(),
  // semver range of the application versions concerned, all versions if not set
  podmanDesktopVersion: z.string().optional(),
  // platforms concerned, in the same format as in the extensions catalog, all platforms if not set
  targetPlatforms: z.array(z.string()).optional(),
  // the notification is no longer displayed after this date
  expirationDate: z.coerce.date().optional(),
});

type RemoteNotification = z.output<typeof RemoteNotificationSchema>;

// entries are validated one by one, so an invalid entry does not hide the others
const RemoteNotificationsFeedSchema = z.object({
  notifications: z.array(z.unknown()),
});

/**
 * Displays on the dashboard the notifications published in an online JSON file,
 * to reach users without waiting for a new release.
 */
@injectable()
export class RemoteNotifications implements IDisposable {
  static readonly FETCH_TIMEOUT = 10_000;
  static readonly REFRESH_INTERVAL = 1000 * 60 * 60 * 4; // 4 hours
  // the dashboard displays 3 notifications, keep room for the ones of the extensions
  static readonly MAX_DISPLAYED = 2;

  private displayed = new Map<string, { content: string; card: IDisposable }>();
  private disposables: IDisposable[] = [];
  private interval: NodeJS.Timeout | undefined;

  constructor(
    @inject(IConfigurationRegistry)
    private configurationRegistry: IConfigurationRegistry,
    @inject(NotificationRegistry)
    private notificationRegistry: NotificationRegistry,
    @inject(ExtensionApiVersion)
    private extensionApiVersion: ExtensionApiVersion,
    @inject(ExtensionPlatformService)
    private extensionPlatformService: ExtensionPlatformService,
  ) {}

  init(): void {
    const configuration: IConfigurationNode = {
      id: 'preferences.dashboard',
      title: 'Dashboard',
      type: 'object',
      properties: {
        [`${SECTION}.${ENABLED_KEY}`]: {
          displayName: 'Remote notifications',
          description: `Show announcements and advisories published by ${product.name} on the dashboard`,
          type: 'boolean',
          default: true,
        },
        ...Object.fromEntries(
          CATEGORIES.map(category => [
            `${SECTION}.${categoryKey(category)}`,
            { ...CATEGORY_SETTINGS[category], type: 'boolean' as const, default: true },
          ]),
        ),
        [`${SECTION}.${URL_KEY}`]: {
          description: 'URL of the dashboard notifications',
          type: 'string',
          default: product.notifications.url,
          hidden: true,
        },
        [`${SECTION}.${DISMISSED_KEY}`]: {
          description: 'Identifiers of the dashboard notifications dismissed by the user',
          type: 'array',
          default: [],
          hidden: true,
        },
      },
    };
    this.configurationRegistry.registerConfigurations([configuration]);

    const settingsToWatch = [ENABLED_KEY, URL_KEY, ...CATEGORIES.map(categoryKey)].map(key => `${SECTION}.${key}`);
    this.disposables.push(
      this.notificationRegistry.onDidDismissNotification(notification => {
        this.onDismiss(notification).catch((error: unknown) => {
          console.error('Unable to save the dismissed notification', error);
        });
      }),
      this.configurationRegistry.onDidChangeConfiguration(({ key }) => {
        if (settingsToWatch.includes(key)) {
          this.refreshAndLogError();
        }
      }),
    );

    this.interval = setInterval(() => this.refreshAndLogError(), RemoteNotifications.REFRESH_INTERVAL);
    this.refreshAndLogError();
  }

  @preDestroy()
  dispose(): void {
    clearInterval(this.interval);
    this.disposables.forEach(disposable => disposable.dispose());
    this.disposables = [];
  }

  async refresh(): Promise<void> {
    const url = this.getUrl();
    const notifications = url ? await this.fetchNotifications(url) : [];
    // the settings may have changed while fetching
    if (url !== this.getUrl()) {
      return;
    }
    const dismissed = new Set(this.getDismissed());
    const applicable = notifications.filter(
      notification => !dismissed.has(notification.id) && this.isApplicable(notification),
    );
    const byPriority = applicable.toSorted((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
    this.display(byPriority.slice(0, RemoteNotifications.MAX_DISPLAYED));
  }

  private refreshAndLogError(): void {
    this.refresh().catch((error: unknown) => {
      console.warn(`Unable to fetch the dashboard notifications: ${String(error)}`);
    });
  }

  // returns undefined if there is nothing to fetch
  private getUrl(): string | undefined {
    const configuration = this.configurationRegistry.getConfiguration(SECTION);
    if (!configuration.get<boolean>(ENABLED_KEY, true)) {
      return undefined;
    }
    return configuration.get<string>(URL_KEY, product.notifications.url) || undefined;
  }

  private getDismissed(): string[] {
    return this.configurationRegistry.getConfiguration(SECTION).get<string[]>(DISMISSED_KEY, []) ?? [];
  }

  private async fetchNotifications(url: string): Promise<RemoteNotification[]> {
    const response = await fetch(url, { signal: AbortSignal.timeout(RemoteNotifications.FETCH_TIMEOUT) });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const feed = RemoteNotificationsFeedSchema.parse(await response.json());
    return feed.notifications.flatMap(entry => {
      const result = RemoteNotificationSchema.safeParse(entry);
      if (!result.success) {
        console.warn(`Ignoring invalid dashboard notification: ${z.prettifyError(result.error)}`);
        return [];
      }
      return [result.data];
    });
  }

  private isApplicable(notification: RemoteNotification): boolean {
    const { category, expirationDate, podmanDesktopVersion, targetPlatforms } = notification;
    if (!this.configurationRegistry.getConfiguration(SECTION).get<boolean>(categoryKey(category), true)) {
      return false;
    }
    if (expirationDate && expirationDate.getTime() <= Date.now()) {
      return false;
    }
    // returns the reason why the current platform is not concerned
    if (this.extensionPlatformService.checkPlatform({ targetPlatforms })) {
      return false;
    }
    if (!podmanDesktopVersion) {
      return true;
    }
    const version = coerce(this.extensionApiVersion.getApiVersion());
    return !!version && satisfies(version, podmanDesktopVersion);
  }

  private display(notifications: RemoteNotification[]): void {
    const contents = new Map(notifications.map(notification => [notification.id, JSON.stringify(notification)]));

    // remove the cards which are no longer published or whose content changed
    for (const [id, { content, card }] of this.displayed) {
      if (contents.get(id) !== content) {
        card.dispose();
        this.displayed.delete(id);
      }
    }

    // the latest card is displayed first, so add them in reverse to keep the published order
    for (const notification of notifications.toReversed()) {
      const { id, type, title, body, link } = notification;
      if (this.displayed.has(id)) {
        continue;
      }
      const card = this.notificationRegistry.addDashboardNotification({
        extensionId: `${EXTENSION_ID_PREFIX}${id}`,
        type,
        title,
        body,
        link,
        plainTextBody: true,
        highlight: true,
      });
      this.displayed.set(id, { content: JSON.stringify(notification), card });
    }
  }

  private async onDismiss({ extensionId }: NotificationCard): Promise<void> {
    if (!extensionId.startsWith(EXTENSION_ID_PREFIX)) {
      return;
    }
    const id = extensionId.substring(EXTENSION_ID_PREFIX.length);
    this.displayed.delete(id);
    await this.configurationRegistry.updateConfigurationValue(`${SECTION}.${DISMISSED_KEY}`, [
      ...this.getDismissed(),
      id,
    ]);
  }
}
