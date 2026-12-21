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

import type { ApiSenderType } from '@desktop-framework/api/api-sender';
import type { IConfigurationChangeEvent, IConfigurationRegistry } from '@desktop-framework/api/configuration';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { ExtensionApiVersion } from '/@/plugin/extension/extension-api-version.js';
import { ExtensionPlatformService } from '/@/plugin/extension/extension-platform.js';
import { NotificationRegistry } from '/@/plugin/tasks/notification-registry.js';
import type { TaskManager } from '/@/plugin/tasks/task-manager.js';

import { RemoteNotifications } from './remote-notifications.js';

const FEED_URL = 'https://example.com/notifications.json';

const settings = new Map<string, unknown>();
const onDidChangeConfigurationMock = vi.fn();

const configurationRegistry = {
  registerConfigurations: vi.fn(),
  onDidChangeConfiguration: onDidChangeConfigurationMock,
  getConfiguration: vi.fn(),
  updateConfigurationValue: vi.fn(),
} as unknown as IConfigurationRegistry;

const extensionApiVersion = { getApiVersion: vi.fn() } as unknown as ExtensionApiVersion;

let notificationRegistry: NotificationRegistry;
let remoteNotifications: RemoteNotifications;

function publish(...notifications: unknown[]): void {
  vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify({ notifications })));
}

function displayedTitles(): string[] {
  return notificationRegistry.getNotifications().map(notification => notification.title);
}

const advisory = { id: 'advisory', type: 'warn', title: 'Advisory' };
const news = { id: 'news', type: 'info', title: 'News' };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', vi.fn());
  vi.spyOn(console, 'warn').mockImplementation(() => {});

  settings.clear();
  settings.set('dashboard.remoteNotifications.url', FEED_URL);
  vi.mocked(configurationRegistry.getConfiguration).mockImplementation(
    section =>
      ({
        get: (key: string, defaultValue?: unknown) => settings.get(`${section}.${key}`) ?? defaultValue,
      }) as ReturnType<IConfigurationRegistry['getConfiguration']>,
  );
  vi.mocked(configurationRegistry.updateConfigurationValue).mockImplementation(async (key, value) => {
    settings.set(key, value);
  });
  onDidChangeConfigurationMock.mockReturnValue({ dispose: vi.fn() });
  vi.mocked(extensionApiVersion.getApiVersion).mockReturnValue('1.20.0');

  const extensionPlatformService = new ExtensionPlatformService();
  vi.spyOn(extensionPlatformService, 'getCurrentPlatform').mockReturnValue('darwin/arm64');

  notificationRegistry = new NotificationRegistry({ send: vi.fn() } as unknown as ApiSenderType, {} as TaskManager);
  remoteNotifications = new RemoteNotifications(
    configurationRegistry,
    notificationRegistry,
    extensionApiVersion,
    extensionPlatformService,
  );
});

afterEach(() => {
  remoteNotifications.dispose();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('init registers the settings and displays the published notifications', async () => {
  publish(advisory);

  remoteNotifications.init();

  expect(configurationRegistry.registerConfigurations).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(displayedTitles()).toEqual(['Advisory']));
});

test('notifications are displayed as plain text dashboard cards, in the published order', async () => {
  const link = { title: 'Read more', url: 'https://example.com/advisory' };
  publish({ ...advisory, body: 'Please upgrade', link }, news);

  await remoteNotifications.refresh();

  expect(fetch).toHaveBeenCalledWith(FEED_URL, { signal: expect.any(AbortSignal) });
  expect(displayedTitles()).toEqual(['Advisory', 'News']);
  expect(notificationRegistry.getNotifications()[0]).toMatchObject({
    type: 'warn',
    body: 'Please upgrade',
    link,
    plainTextBody: true,
    highlight: true,
  });
});

test.each([
  { name: 'missing id', entry: { type: 'info', title: 'Invalid' } },
  { name: 'unknown type', entry: { id: 'invalid', type: 'critical', title: 'Invalid' } },
  { name: 'unknown category', entry: { ...news, id: 'invalid', category: 'marketing' } },
  {
    name: 'link not using https',
    entry: { ...news, id: 'invalid', link: { title: 'Open', url: 'podman-desktop://extension' } },
  },
  { name: 'invalid expiration date', entry: { ...news, id: 'invalid', expirationDate: 'tomorrow' } },
])('invalid entry is ignored: $name', async ({ entry }) => {
  publish(entry, advisory);

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory']);
  expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Ignoring invalid dashboard notification'));
});

test('expired notifications are not displayed', async () => {
  publish({ ...news, expirationDate: '2000-01-01' }, { ...advisory, expirationDate: '2999-01-01' });

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory']);
});

test('notifications targeting other versions are not displayed', async () => {
  publish({ ...news, podmanDesktopVersion: '<1.20.0' }, { ...advisory, podmanDesktopVersion: '>=1.20.0' });

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory']);
});

test('notifications targeting other platforms are not displayed', async () => {
  publish(
    { ...news, targetPlatforms: ['windows/amd64', 'windows/arm64'] },
    { ...advisory, targetPlatforms: ['darwin/arm64'] },
  );

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory']);
});

test('only a few notifications are displayed, the most important categories first', async () => {
  publish(
    { ...news, id: 'community', title: 'Community', category: 'community' },
    { ...news, id: 'announcement', title: 'Announcement' },
    { ...advisory, category: 'critical' },
  );

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory', 'Announcement']);
});

test.each([
  { category: 'critical', expected: ['Announcement', 'Community'] },
  { category: 'announcement', expected: ['Critical', 'Community'] },
  { category: 'community', expected: ['Critical', 'Announcement'] },
])('notifications of the $category category can be turned off', async ({ category, expected }) => {
  publish(
    { ...news, id: '1', title: 'Critical', category: 'critical' },
    { ...news, id: '2', title: 'Announcement', category: 'announcement' },
    { ...news, id: '3', title: 'Community', category: 'community' },
  );
  settings.set(`dashboard.remoteNotifications.categories.${category}`, false);

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(expected);
});

test('a notification dismissed by the user is saved and not displayed again', async () => {
  publish(advisory, news);
  remoteNotifications.init();
  await vi.waitFor(() => expect(displayedTitles()).toEqual(['Advisory', 'News']));

  notificationRegistry.dismissNotification(notificationRegistry.getNotifications()[0]!.id);

  expect(configurationRegistry.updateConfigurationValue).toHaveBeenCalledWith(
    'dashboard.remoteNotifications.dismissed',
    ['advisory'],
  );
  await remoteNotifications.refresh();
  expect(displayedTitles()).toEqual(['News']);
});

test('dismissing a notification of another source is ignored', async () => {
  remoteNotifications.init();
  notificationRegistry.addDashboardNotification({ extensionId: 'my.extension', type: 'info', title: 'Other' });

  notificationRegistry.dismissNotification(notificationRegistry.getNotifications()[0]!.id);

  expect(configurationRegistry.updateConfigurationValue).not.toHaveBeenCalled();
});

test('refresh removes the withdrawn notifications and updates the modified ones', async () => {
  publish(advisory, news);
  await remoteNotifications.refresh();

  publish({ ...advisory, title: 'Advisory updated' });
  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Advisory updated']);
});

test('refresh does not post an unchanged notification again', async () => {
  publish(advisory);
  await remoteNotifications.refresh();
  const id = notificationRegistry.getNotifications()[0]?.id;

  await remoteNotifications.refresh();

  expect(notificationRegistry.getNotifications()).toEqual([expect.objectContaining({ id })]);
});

test.each([
  { name: 'network error', response: (): Promise<Response> => Promise.reject(new Error('offline')) },
  { name: 'HTTP error', response: async (): Promise<Response> => new Response('', { status: 404 }) },
  { name: 'unexpected content', response: async (): Promise<Response> => new Response('{}') },
])('displayed notifications are kept in case of $name', async ({ response }) => {
  publish(advisory);
  await remoteNotifications.refresh();
  vi.mocked(fetch).mockImplementation(response);

  await expect(remoteNotifications.refresh()).rejects.toThrow();

  expect(displayedTitles()).toEqual(['Advisory']);
});

test('a notification which expired is removed even if the notifications cannot be fetched', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  publish({ ...advisory, expirationDate: '2026-01-01T01:00:00Z' }, news);
  await remoteNotifications.refresh();
  expect(displayedTitles()).toEqual(['Advisory', 'News']);

  vi.setSystemTime(new Date('2026-01-01T02:00:00Z'));
  vi.mocked(fetch).mockRejectedValue(new Error('offline'));
  await expect(remoteNotifications.refresh()).rejects.toThrow('offline');

  expect(displayedTitles()).toEqual(['News']);
});

test('only the notifications displayed are selected in a large feed', async () => {
  const notifications = Array.from({ length: 5000 }, (_, index) => ({ ...news, id: `id-${index}`, title: `${index}` }));
  publish(...notifications);

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['0', '1']);
});

test.each([
  { name: 'disabled', key: 'dashboard.remoteNotifications.enabled', value: false },
  { name: 'without URL', key: 'dashboard.remoteNotifications.url', value: '' },
])('nothing is fetched or displayed when $name', async ({ key, value }) => {
  publish(advisory);
  await remoteNotifications.refresh();
  vi.mocked(fetch).mockClear();

  settings.set(key, value);
  await remoteNotifications.refresh();

  expect(fetch).not.toHaveBeenCalled();
  expect(displayedTitles()).toEqual([]);
});

// returns the function resolving the response of the next fetch, which stays pending until then
function delayNextFetch(): (notifications: unknown[]) => void {
  let resolve!: (response: Response) => void;
  vi.mocked(fetch).mockReturnValueOnce(new Promise<Response>(r => (resolve = r)));
  return notifications => resolve(new Response(JSON.stringify({ notifications })));
}

test('response is ignored if the notifications are disabled while fetching', async () => {
  const respond = delayNextFetch();
  const pendingRefresh = remoteNotifications.refresh();

  // what the change of the setting triggers
  settings.set('dashboard.remoteNotifications.enabled', false);
  await remoteNotifications.refresh();
  respond([advisory]);
  await pendingRefresh;

  expect(displayedTitles()).toEqual([]);
});

test('response is ignored if a more recent refresh already happened', async () => {
  const respond = delayNextFetch();
  const pendingRefresh = remoteNotifications.refresh();

  publish(news);
  await remoteNotifications.refresh();
  respond([advisory]);
  await pendingRefresh;

  expect(displayedTitles()).toEqual(['News']);
});

test('notifications are refreshed when the URL or the enabled setting changes', async () => {
  publish(advisory);
  remoteNotifications.init();
  await vi.waitFor(() => expect(displayedTitles()).toEqual(['Advisory']));
  const listener = onDidChangeConfigurationMock.mock.calls[0]![0] as (event: IConfigurationChangeEvent) => void;

  settings.set('dashboard.remoteNotifications.enabled', false);
  listener({ key: 'dashboard.remoteNotifications.enabled', value: false, scope: 'DEFAULT' });

  await vi.waitFor(() => expect(displayedTitles()).toEqual([]));
});

test('a category turned off applies immediately, even if the notifications cannot be fetched', async () => {
  publish(advisory, { ...news, category: 'community' });
  remoteNotifications.init();
  await vi.waitFor(() => expect(displayedTitles()).toEqual(['Advisory', 'News']));
  const listener = onDidChangeConfigurationMock.mock.calls[0]![0] as (event: IConfigurationChangeEvent) => void;
  vi.mocked(fetch).mockClear();
  vi.mocked(fetch).mockRejectedValue(new Error('offline'));

  settings.set('dashboard.remoteNotifications.categories.community', false);
  listener({ key: 'dashboard.remoteNotifications.categories.community', value: false, scope: 'DEFAULT' });

  expect(displayedTitles()).toEqual(['Advisory']);
  expect(fetch).not.toHaveBeenCalled();
});

test('a notification identifier used several times is displayed once, with the most important category', async () => {
  publish(
    { ...news, id: 'duplicate', title: 'Announcement' },
    { ...news, id: 'duplicate', title: 'Critical', category: 'critical' },
    advisory,
  );

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Critical', 'Advisory']);
});

test('the order of the priority is kept when the content of a notification changes', async () => {
  const critical = { ...advisory, id: 'critical', title: 'Critical', category: 'critical' };
  publish(critical, news);
  await remoteNotifications.refresh();

  publish(critical, { ...news, title: 'News updated' });
  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(['Critical', 'News updated']);
});

test.each([
  { version: '1.32.0-next', range: '<1.32.0', displayed: true },
  { version: '1.32.0-next', range: '>=1.31.0', displayed: true },
  { version: '1.32.0-next', range: '>=1.32.0', displayed: false },
  { version: '1.32.0', range: '<1.32.0', displayed: false },
])('notification for $range is displayed: $displayed with $version', async ({ version, range, displayed }) => {
  vi.mocked(extensionApiVersion.getApiVersion).mockReturnValue(version);
  publish({ ...advisory, podmanDesktopVersion: range });

  await remoteNotifications.refresh();

  expect(displayedTitles()).toEqual(displayed ? ['Advisory'] : []);
});

test('notifications are fetched periodically until disposed', async () => {
  vi.useFakeTimers();
  publish(advisory);
  remoteNotifications.init();
  expect(fetch).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(RemoteNotifications.REFRESH_INTERVAL);
  expect(fetch).toHaveBeenCalledTimes(2);

  remoteNotifications.dispose();
  await vi.advanceTimersByTimeAsync(RemoteNotifications.REFRESH_INTERVAL);
  expect(fetch).toHaveBeenCalledTimes(2);
});
