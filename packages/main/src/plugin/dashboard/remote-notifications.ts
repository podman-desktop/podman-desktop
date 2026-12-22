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
import { coerce, satisfies, valid } from 'semver';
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
  // the notification is removed at the first refresh after this date, so it can stay displayed for up to 4 hours more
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

  // last notifications fetched, filtered again when the settings change
  private published: RemoteNotification[] = [];
  // incremented by each refresh, so only the most recent one is applied
  private refreshCount = 0;
  private cards: IDisposable[] = [];
  // the notifications displayed by the cards, in order
  private displayedSignature = '[]';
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

    const categoryKeys = CATEGORIES.map(category => `${SECTION}.${categoryKey(category)}`);
    this.disposables.push(
      this.notificationRegistry.onDidDismissNotification(notification => {
        this.onDismiss(notification).catch((error: unknown) => {
          console.error('Unable to save the dismissed notification', error);
        });
      }),
      this.configurationRegistry.onDidChangeConfiguration(({ key }) => {
        if (key === `${SECTION}.${ENABLED_KEY}` || key === `${SECTION}.${URL_KEY}`) {
          this.refreshAndLogError();
        } else if (categoryKeys.includes(key)) {
          // no need to fetch again, and it must work offline
          this.display();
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
    const refreshCount = ++this.refreshCount;
    const url = this.getUrl();
    let published: RemoteNotification[] | undefined;
    try {
      published = url ? await this.fetchNotifications(url) : [];
    } finally {
      // ignore the response if a more recent refresh happened while fetching, for example after a change of the settings
      if (refreshCount === this.refreshCount) {
        // if the fetch failed, keep the last notifications but check again which ones can still be displayed,
        // for example the ones which expired
        this.published = published ?? this.published;
        this.display();
      }
    }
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
    const apiVersion = this.extensionApiVersion.getApiVersion();
    const version = valid(apiVersion) ?? coerce(apiVersion)?.version;
    // a prerelease is older than its release, so `<1.32.0` includes `1.32.0-next`
    return !!version && satisfies(version, podmanDesktopVersion, { includePrerelease: true });
  }

  // the notifications to display, the most important first
  private selectNotifications(): RemoteNotification[] {
    const dismissed = new Set(this.getDismissed());
    const applicable = this.published.filter(
      notification => !dismissed.has(notification.id) && this.isApplicable(notification),
    );
    const byPriority = applicable.toSorted((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
    // if an identifier is used several times, keep the most important one
    const selected = new Map<string, RemoteNotification>();
    for (const notification of byPriority) {
      if (selected.size === RemoteNotifications.MAX_DISPLAYED) {
        break;
      }
      if (!selected.has(notification.id)) {
        selected.set(notification.id, notification);
      }
    }
    return [...selected.values()];
  }

  private display(): void {
    const notifications = this.selectNotifications();
    const signature = JSON.stringify(notifications);
    if (signature === this.displayedSignature) {
      return;
    }
    this.displayedSignature = signature;

    // all the cards are replaced, so they always follow the order of the priority
    this.cards.forEach(card => card.dispose());
    // the latest card is displayed first, so add them in reverse
    this.cards = notifications.toReversed().map(({ id, type, title, body, link }) =>
      this.notificationRegistry.addDashboardNotification({
        extensionId: `${EXTENSION_ID_PREFIX}${id}`,
        type,
        title,
        body,
        link,
        plainTextBody: true,
        highlight: true,
      }),
    );
  }

  private async onDismiss({ extensionId }: NotificationCard): Promise<void> {
    if (!extensionId.startsWith(EXTENSION_ID_PREFIX)) {
      return;
    }
    const id = extensionId.substring(EXTENSION_ID_PREFIX.length);
    await this.configurationRegistry.updateConfigurationValue(`${SECTION}.${DISMISSED_KEY}`, [
      ...this.getDismissed(),
      id,
    ]);
  }
}
