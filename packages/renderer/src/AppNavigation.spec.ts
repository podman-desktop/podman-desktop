/**********************************************************************
 * Copyright (C) 2023-2026 Red Hat, Inc.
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

import '@testing-library/jest-dom/vitest';

import type { ContextGeneralState, ContributionInfo, ForwardConfig } from '@desktop-framework/api';
import { AppearanceSettings } from '@desktop-framework/api/appearance';
import { type DragDropEventHandlers, type DragDropManager, DragDropProvider } from '@dnd-kit/svelte';
import { createSortable, isSortable } from '@dnd-kit/svelte/sortable';
import type { KubernetesObject } from '@kubernetes/client-node';
import { render, screen, within } from '@testing-library/svelte';
import { readable } from 'svelte/store';
import type { TinroRouteMeta } from 'tinro';
import { beforeEach, expect, test, vi } from 'vitest';

import * as kubeContextStore from '/@/stores/kubernetes-contexts-state';

import AppNavigation from './AppNavigation.svelte';
import { onDidChangeConfiguration } from './stores/configurationProperties';
import { contributions } from './stores/contribs';
import type { NavigationRegistryEntry } from './stores/navigation/navigation-registry';
import {
  fetchNavigationRegistries,
  navigationItemOrder,
  navigationRegistry,
} from './stores/navigation/navigation-registry';

const callbacks = new Map<string, (arg: unknown) => void>();

vi.mock(import('/@/stores/kubernetes-contexts-state'), async () => {
  return {};
});

vi.mock(import('@dnd-kit/svelte'));
vi.mock(import('@dnd-kit/svelte/sortable'));

// fake the window object
beforeEach(async () => {
  vi.resetAllMocks();
  vi.mocked(DragDropProvider).mockImplementation((anchor, props) => {
    // The anchor is required to render a snippet but is not part of its public type.
    const children = props.children as unknown as ((anchor: unknown) => void) | undefined;
    children?.(anchor);
    return {};
  });
  vi.mocked(createSortable).mockReturnValue({
    attach: vi.fn(),
  } as unknown as ReturnType<typeof createSortable>);
  vi.mocked(isSortable).mockReturnValue(true);
  vi.mocked(window.getConfigurationValue).mockResolvedValue(undefined);
  vi.mocked(window.getConfigurationProperties).mockResolvedValue({});
  vi.mocked(window.updateConfigurationValue).mockResolvedValue(undefined);
  onDidChangeConfiguration.addEventListener = vi.fn().mockImplementation((message: string, callback: () => void) => {
    callbacks.set(message, callback);
  });
  // Start from the default order so an earlier test cannot leak its order into this one.
  navigationItemOrder.set([]);
  await fetchNavigationRegistries();
});

test('Test rendering of the navigation bar with empty items', async (_arg: unknown) => {
  const meta = {
    url: '/',
  } as unknown as TinroRouteMeta;

  // mock no kubernetes resources
  vi.mocked(kubeContextStore).kubernetesCurrentContextDeployments = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextPods = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextServices = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextIngresses = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextRoutes = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextNodes = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextConfigMaps = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextSecrets = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextPersistentVolumeClaims = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextPortForwards = readable<ForwardConfig[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextState = readable<ContextGeneralState>({} as ContextGeneralState);
  vi.mocked(kubeContextStore).kubernetesCurrentContextCronJobs = readable<KubernetesObject[]>([]);
  vi.mocked(kubeContextStore).kubernetesCurrentContextJobs = readable<KubernetesObject[]>([]);

  // init navigation registry
  await fetchNavigationRegistries();

  render(AppNavigation, {
    meta,
    exitSettingsCallback: () => {},
  });

  const navigationBar = screen.getByRole('navigation', { name: 'AppNavigation' });
  expect(navigationBar).toBeInTheDocument();

  const dasboard = screen.getByRole('link', { name: 'Dashboard' });
  expect(dasboard).toBeInTheDocument();
  const containers = screen.getByRole('link', { name: 'Containers' });
  expect(containers).toBeInTheDocument();
  const pods = screen.getByRole('link', { name: 'Pods' });
  expect(pods).toBeInTheDocument();
  const images = screen.getByRole('link', { name: 'Images' });
  expect(images).toBeInTheDocument();
  const volumes = screen.getByRole('link', { name: 'Volumes' });
  expect(volumes).toBeInTheDocument();
  const settings = screen.getByRole('link', { name: 'Settings' });
  expect(settings).toBeInTheDocument();
});

test('Test contributions', () => {
  const meta = {
    url: '/',
  } as unknown as TinroRouteMeta;

  contributions.set([
    {
      id: 'dashboard-tab',
      name: 'foo1',
      extensionId: 'my.extension1',
    } as unknown as ContributionInfo,
    {
      id: 'dashboard-tab',
      name: 'foo2',
      extensionId: 'my.extension2',
    } as unknown as ContributionInfo,
  ]);

  render(AppNavigation, {
    meta,
    exitSettingsCallback: () => {},
  });

  const navigationBar = screen.getByRole('navigation', { name: 'AppNavigation' });
  expect(navigationBar).toBeInTheDocument();
});

test('Navigation bar shows title when expanded', async () => {
  const meta = {
    url: '/',
  } as unknown as TinroRouteMeta;

  await fetchNavigationRegistries();

  render(AppNavigation, {
    meta,
    exitSettingsCallback: () => {},
  });

  // Default width is 160px (expanded) — title should be in the DOM
  const dashboardTitle = screen.getByLabelText('Dashboard title');
  await vi.waitFor(() => expect(dashboardTitle).toHaveTextContent('Dashboard'));
});

test('Navigation bar width updates on configuration change', async () => {
  const NAV_BAR_WIDTH_KEY = `${AppearanceSettings.SectionName}.${AppearanceSettings.NavigationBarWidth}`;
  const meta = {
    url: '/',
  } as unknown as TinroRouteMeta;

  await fetchNavigationRegistries();

  render(AppNavigation, {
    meta,
    exitSettingsCallback: () => {},
  });

  // Default width is 160px (expanded) — titles visible
  await vi.waitFor(() => screen.getByLabelText('Dashboard title'));

  // Simulate width change to expanded (200px) — title still visible
  callbacks.get(NAV_BAR_WIDTH_KEY)?.({ detail: { key: NAV_BAR_WIDTH_KEY, value: 200 } });
  await vi.waitFor(() => screen.getByLabelText('Dashboard title'));

  // Simulate width change to collapsed (below threshold of 70)
  callbacks.get(NAV_BAR_WIDTH_KEY)?.({ detail: { key: NAV_BAR_WIDTH_KEY, value: 60 } });
  await vi.waitFor(() => expect(screen.queryByLabelText('Dashboard title')).not.toBeInTheDocument());
});

test('Expanded threshold controls text visibility', async () => {
  const NAV_BAR_WIDTH_KEY = `${AppearanceSettings.SectionName}.${AppearanceSettings.NavigationBarWidth}`;
  const meta = {
    url: '/',
  } as unknown as TinroRouteMeta;

  await fetchNavigationRegistries();

  render(AppNavigation, {
    meta,
    exitSettingsCallback: () => {},
  });

  // Default is 160px (expanded)
  await vi.waitFor(() => screen.getByLabelText('Dashboard title'));

  // Shrink to 80px — still above threshold (70), should stay expanded
  callbacks.get(NAV_BAR_WIDTH_KEY)?.({ detail: { key: NAV_BAR_WIDTH_KEY, value: 80 } });
  await vi.waitFor(() => screen.getByLabelText('Dashboard title'));

  // Shrink below 70px — should collapse (text removed from DOM)
  callbacks.get(NAV_BAR_WIDTH_KEY)?.({ detail: { key: NAV_BAR_WIDTH_KEY, value: 60 } });
  await vi.waitFor(() => expect(screen.queryByLabelText('Dashboard title')).not.toBeInTheDocument());

  // Grow above threshold — should expand again
  callbacks.get(NAV_BAR_WIDTH_KEY)?.({ detail: { key: NAV_BAR_WIDTH_KEY, value: 135 } });
  await vi.waitFor(() => screen.getByLabelText('Dashboard title'));
});

test('resize handle captures pointer and persists width on drag end', async () => {
  const NAV_BAR_WIDTH_KEY = `${AppearanceSettings.SectionName}.${AppearanceSettings.NavigationBarWidth}`;
  const meta = { url: '/' } as unknown as TinroRouteMeta;

  // Use a non-default width so waiting for it proves onMount finished (avoids mid-drag overwrite)
  vi.mocked(window.getConfigurationValue).mockResolvedValue(150);

  await fetchNavigationRegistries();
  render(AppNavigation, {
    meta,
    exitSettingsCallback: (): void => {},
  });

  const handle = screen.getByRole('separator', { name: 'Resize navigation bar' });
  const setPointerCapture = vi.fn();
  handle.setPointerCapture = setPointerCapture;
  await vi.waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '150'));

  handle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 150, pointerId: 1 }));
  expect(setPointerCapture).toHaveBeenCalledWith(1);

  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 180, pointerId: 1 }));
  await vi.waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '180'));

  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  await vi.waitFor(() => expect(window.updateConfigurationValue).toHaveBeenCalledWith(NAV_BAR_WIDTH_KEY, 180));
});

type DragStartEvent = Parameters<NonNullable<DragDropEventHandlers['onDragStart']>>[0];
type DragOverEvent = Parameters<NonNullable<DragDropEventHandlers['onDragOver']>>[0];
type DragEndEvent = Parameters<NonNullable<DragDropEventHandlers['onDragEnd']>>[0];

const manager = {} as DragDropManager;

function dragOver(from: number, to: number): DragOverEvent {
  return { operation: { source: { index: from }, target: { index: to } } } as unknown as DragOverEvent;
}

function dragEnd(from: number, to: number, canceled = false): DragEndEvent {
  return { canceled, operation: { source: { initialIndex: from, index: to } } } as unknown as DragEndEvent;
}

function dragHandlers(): DragDropEventHandlers {
  const props = vi.mocked(DragDropProvider).mock.lastCall?.[1];
  if (!props) throw new Error('DragDropProvider is not rendered');
  return props;
}

function navNames(): string[] {
  const list = screen.getByRole('region', { name: 'Scrollable navigation list' });
  return within(list)
    .getAllByRole('link')
    .map(link => link.getAttribute('aria-label') ?? '');
}

async function renderNavigation(): Promise<string[]> {
  render(AppNavigation, { meta: { url: '/' } as TinroRouteMeta, exitSettingsCallback: (): void => {} });
  return navNames();
}

test('entries are listed in the saved order, then the ones not in it', async () => {
  const names = await renderNavigation();

  navigationItemOrder.set([names[2], names[0]]);
  await vi.waitFor(() => expect(navNames()).toEqual([names[2], names[0], names[1], ...names.slice(3)]));
});

// Extensions push entries into the registry after it was rendered for the first time.
test('entries added after the initial render are listed', async () => {
  await renderNavigation();

  const extension: NavigationRegistryEntry = {
    name: 'Late item',
    link: '/late',
    tooltip: 'Late item',
    icon: {},
    counter: 0,
    destinations: [],
    type: 'entry',
  };
  navigationRegistry.update(items => [...items, extension]);

  await vi.waitFor(() => expect(navNames()).toContain('Late item'));
});

test('entries sharing the same name are all listed', async () => {
  await renderNavigation();

  const duplicate: NavigationRegistryEntry = {
    name: 'Containers',
    link: '/webviews/duplicate',
    tooltip: 'Containers',
    icon: {},
    counter: 0,
    destinations: [],
    type: 'entry',
  };
  navigationRegistry.update(items => [...items, duplicate]);

  await vi.waitFor(() => expect(navNames().filter(name => name === 'Containers')).toHaveLength(2));
});

test('the grabbed entry is marked with an insertion line on its top edge', async () => {
  await renderNavigation();
  const list = screen.getByRole('region', { name: 'Scrollable navigation list' });
  const entriesWrapper = within(list).getAllByRole('link')[0].parentElement;

  expect(entriesWrapper).toHaveClass(
    '[&_[aria-grabbed=true]>div]:shadow-[inset_0_2px_0_var(--pd-global-nav-icon-selected-highlight)]',
  );
});

test('dragging an entry over another moves it there, and dropping it saves the order', async () => {
  const names = await renderNavigation();
  const { onDragStart, onDragOver, onDragEnd } = dragHandlers();
  const moved = [names[1], names[2], names[0], ...names.slice(3)];

  onDragStart?.({} as DragStartEvent, manager);
  onDragOver?.(dragOver(0, 2), manager);
  await vi.waitFor(() => expect(navNames()).toEqual(moved));

  onDragEnd?.(dragEnd(0, 2), manager);
  await vi.waitFor(() => expect(navNames()).toEqual(moved));
  expect(window.updateConfigurationValue).toHaveBeenCalledWith('navbar.itemOrder', moved);
});

test('canceling a drag goes back to the saved order', async () => {
  const names = await renderNavigation();
  const { onDragStart, onDragOver, onDragEnd } = dragHandlers();

  onDragStart?.({} as DragStartEvent, manager);
  onDragOver?.(dragOver(0, 2), manager);
  onDragEnd?.(dragEnd(0, 2, true), manager);
  await vi.waitFor(() => expect(navNames()).toEqual(names));

  expect(window.updateConfigurationValue).not.toHaveBeenCalledWith('navbar.itemOrder', expect.anything());
});

test('dropping an entry where it started does not save the order', async () => {
  await renderNavigation();
  const { onDragStart, onDragEnd } = dragHandlers();

  onDragStart?.({} as DragStartEvent, manager);
  onDragEnd?.(dragEnd(1, 1), manager);

  expect(window.updateConfigurationValue).not.toHaveBeenCalledWith('navbar.itemOrder', expect.anything());
});
