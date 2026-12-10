/**********************************************************************
 * Copyright (C) 2022-2024 Red Hat, Inc.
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

import { ContainerIcon } from '@podman-desktop/ui-svelte/icons';
import { SvelteSet } from 'svelte/reactivity';
import { type Writable, writable } from 'svelte/store';

import { ContainerUtils } from '/@/lib/container/container-utils';
import type { ContainerInfoUI } from '/@/lib/container/ContainerInfoUI';

import { EventStore } from './event-store';

const windowEvents = [
  'extension-started',
  'container-stopped-event',
  'container-die-event',
  'container-kill-event',
  'container-init-event',
  'container-created-event',
  'container-started-event',
  'container-paused-event',
  'container-unpaused-event',
  'container-removed-event',
  'provider-change',
  'provider-container-connection-update-status',
  'pod-event',
  'extensions-started',
];
const windowListeners = ['tray:update-provider', 'extensions-already-started'];

let readyToUpdate = false;

async function checkForUpdate(eventName: string): Promise<boolean> {
  if ('extensions-already-started' === eventName) {
    readyToUpdate = true;
  }

  // do not fetch until extensions are all started
  return readyToUpdate;
}

export const containersInfos: Writable<ContainerInfoUI[]> = writable([]);

// pending start requests, as `engineId:containerId`. Kept outside of the components because the containers list
// recreates its rows, and so their components, each time the store is updated
export const pendingContainerStarts = new SvelteSet<string>();

const containerUtils = new ContainerUtils();

export function setContainerStatus(
  engineId: string,
  containerId: string,
  state: string,
  actionInProgress: boolean = true,
  actionError?: string,
): void {
  containersInfos.update(containers =>
    containers.map(container =>
      container.id === containerId && container.engineId === engineId
        ? { ...container, state, actionInProgress: actionInProgress, actionError: actionError ?? '' }
        : container,
    ),
  );
}

export function clearContainerActionInProgress(engineId: string, containerId: string): void {
  containersInfos.update(containers =>
    containers.map(container =>
      container.id === containerId && container.engineId === engineId
        ? { ...container, actionInProgress: false }
        : container,
    ),
  );
}

export function setContainerActionError(engineId: string, containerId: string, error: string): void {
  containersInfos.update(containers =>
    containers.map(container =>
      container.id === containerId && container.engineId === engineId
        ? { ...container, actionError: error, actionInProgress: false, state: 'ERROR' }
        : container,
    ),
  );
}

// use helper here as window methods are initialized after the store in tests
const listContainers = async (): Promise<ContainerInfoUI[]> => {
  return (await window.listContainers()).map(containerInfo => containerUtils.getContainerInfoUI(containerInfo));
};

export const containersEventStore = new EventStore<ContainerInfoUI[]>(
  'containers',
  containersInfos,
  checkForUpdate,
  windowEvents,
  windowListeners,
  listContainers,
  ContainerIcon,
);
const containersEventStoreInfo = containersEventStore.setupWithDebounce();

// force a refresh of the containers from the engine, without waiting for the debounced events
export const fetchContainers = async (): Promise<void> => {
  await containersEventStoreInfo.fetch();
};
