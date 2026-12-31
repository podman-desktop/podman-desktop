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

import {
  type ContainerInfo,
  type ContainerStatsInfo,
  isViewContributionIcon,
  type ViewInfoUI,
} from '@desktop-framework/api';
import type { Port } from '@desktop-framework/extension-api';
import { ContainerIcon } from '@podman-desktop/ui-svelte/icons';
// eslint-disable-next-line unicorn/prefer-node-protocol
import { Buffer } from 'buffer';
import { filesize } from 'filesize';
import humanizeDuration from 'humanize-duration';
import moment from 'moment';

import type { ContextUI } from '/@/lib/context/context';
import { ContextKeyExpr } from '/@/lib/context/contextKey';

import { formatPort } from './container-ports';
import type { ContainerGroupInfoUI, ContainerGroupPartInfoUI, ContainerInfoUI } from './ContainerInfoUI';
import { ContainerGroupInfoTypeUI } from './ContainerInfoUI';

export class ContainerUtils {
  getName(containerInfo: ContainerInfo): string {
    // If the container has no name, return an empty string.
    if (containerInfo.Names.length === 0) {
      return '';
    }

    // Safely determine if this is a compose project or not by checking the project label.
    const composeProject = containerInfo.Labels?.['com.docker.compose.project'];

    /*
      When deploying with compose, the container name will be <project>-<service-name>-<container-number> under Names[0].
      This is added to the container name to make it unique.
      HOWEVER, if you specify container_name in the compose file, the container name will be whatever is set to and
      will not have either the project or service number.
      Thus the easier way to show the correct name is to get the  containerInfo.Labels?.['com.docker.compose.project'] label
      remove it from the Names[0] and return the result.
      */
    if (composeProject) {
      return containerInfo.Names[0].replace(/^\//, '').replace(`${composeProject}-`, '');
    }
    return containerInfo.Names[0].replace(/^\//, '');
  }

  getState(containerInfo: ContainerInfo): string {
    return (containerInfo.State ?? '').toUpperCase();
  }

  getUptime(containerInfo: ContainerInfo): string {
    if (containerInfo.State?.toUpperCase() !== 'RUNNING' || !containerInfo.StartedAt) {
      return '';
    }

    // make it human friendly
    return this.humanizeUptime(containerInfo.StartedAt);
  }

  humanizeUptime(started: string): string {
    // get start time in ms
    const uptimeInMs = moment().diff(started);
    // make it human friendly
    return humanizeDuration(uptimeInMs, { round: true, largest: 1 });
  }

  getUpDate(containerInfoUI: ContainerInfoUI): Date | undefined {
    if (containerInfoUI.state !== 'RUNNING' || !containerInfoUI.startedAt) {
      return undefined;
    }
    return moment(containerInfoUI.startedAt).toDate();
  }

  getImage(containerInfo: ContainerInfo): string {
    return containerInfo.Image;
  }

  getShortImage(containerInfo: ContainerInfo): string {
    // if image has a digest, keep only first 7 digits
    const image = containerInfo.Image;
    const shaIndex = image.indexOf('@sha256:');
    if (shaIndex > 0) {
      return image.substring(0, shaIndex + 15);
    }
    return image;
  }

  // All ports reported by the engine, including ports that are only exposed
  // (not published to the host). Duplicate entries are removed.
  getPorts(containerInfo: ContainerInfo): Port[] {
    const ports = containerInfo.Ports ?? [];
    const publishedKeys = new Set(
      ports.filter(port => port.PublicPort > 0).map(port => `${port.PrivatePort}/${port.Type}`),
    );
    const seen = new Set<string>();
    return ports.filter(port => {
      const key = `${port.IP ?? ''}/${port.PrivatePort}/${port.PublicPort ?? 0}/${port.Type ?? ''}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      if (port.PublicPort > 0) {
        return true;
      }
      // Some engines report both a published mapping and an exposed-only entry
      // for the same container port. Keep only the published mapping.
      return !publishedKeys.has(`${port.PrivatePort}/${port.Type}`);
    });
  }

  // Ports published to the host (have a host/public port).
  getPublishedPorts(containerInfo: ContainerInfo): Port[] {
    return this.getPorts(containerInfo).filter(port => port.PublicPort > 0);
  }

  getDisplayPort(containerInfo: ContainerInfo): string {
    // Collapse duplicate mappings (e.g. the same port published on IPv4 and IPv6)
    // and include exposed-only ports so the container list shows the full picture.
    const portLabels = [...new Set(this.getPorts(containerInfo).map(formatPort).filter(Boolean))];
    if (portLabels.length === 0) {
      return '';
    }
    return `PORT${portLabels.length > 1 ? 'S' : ''} ${portLabels.join(', ')}`;
  }

  hasPublicPort(containerInfo: ContainerInfo): boolean {
    const publicPorts = this.getPublishedPorts(containerInfo).map(port => port.PublicPort);

    return publicPorts && publicPorts.length > 0;
  }

  // one URL per published host port; a port bound on both IPv4 and IPv6 is listed once
  getOpeningUrls(containerInfo: ContainerInfo): string[] {
    return [...new Set(this.getPublishedPorts(containerInfo).map(port => `http://localhost:${port.PublicPort}`))];
  }

  getEngineId(containerInfo: ContainerInfo): string {
    return containerInfo.engineId;
  }

  getEngineName(containerInfo: ContainerInfo): string {
    return containerInfo.engineName;
  }

  getImageHref(containerInfo: ContainerInfo): string {
    const repoTag = containerInfo.ImageBase64RepoTag
      ? Buffer.from(containerInfo.ImageBase64RepoTag, 'base64').toString()
      : '';
    const shortUrl = `/images/${containerInfo.ImageID}/${containerInfo.engineId}`;
    if (repoTag.startsWith('sha256:') || repoTag === '') {
      return shortUrl;
    } else {
      return `${shortUrl}/${containerInfo.ImageBase64RepoTag}/summary`;
    }
  }

  // The icon is deliberately not resolved here: extension-contributed icons need the
  // context and the view contributions, which are component-level stores. The containers
  // store calls this converter, so the icon is overlaid by ContainerList instead.
  getContainerInfoUI(containerInfo: ContainerInfo): ContainerInfoUI {
    return {
      id: containerInfo.Id,
      shortId: containerInfo.Id.substring(0, 8),
      name: this.getName(containerInfo),
      image: this.getImage(containerInfo),
      shortImage: this.getShortImage(containerInfo),
      state: this.getState(containerInfo),
      startedAt: containerInfo.StartedAt,
      uptime: this.getUptime(containerInfo),
      engineId: this.getEngineId(containerInfo),
      engineName: this.getEngineName(containerInfo),
      engineType: containerInfo.engineType,
      command: containerInfo.Command,
      ports: this.getPorts(containerInfo),
      portsAsString: this.getPortsAsString(containerInfo),
      displayPort: this.getDisplayPort(containerInfo),
      hasPublicPort: this.hasPublicPort(containerInfo),
      openingUrls: this.getOpeningUrls(containerInfo),
      groupInfo: this.getContainerGroup(containerInfo),
      selected: false,
      created: containerInfo.Created,
      labels: containerInfo.Labels,
      isInfra: containerInfo.IsInfra,
      icon: ContainerIcon,
      imageBase64RepoTag: containerInfo.ImageBase64RepoTag,
      imageHref: this.getImageHref(containerInfo),
      imageId: containerInfo.ImageID,
      names: containerInfo.Names,
    };
  }

  getContainerGroup(containerInfo: ContainerInfo): ContainerGroupPartInfoUI {
    // compose metatadata ?
    const composeProject = containerInfo.Labels?.['com.docker.compose.project'];
    if (composeProject) {
      return {
        name: composeProject,
        id: `${containerInfo.engineId}:${composeProject}`, // the ID must be unique per engineId, so let's concatenate the engineId and the compose project
        type: ContainerGroupInfoTypeUI.COMPOSE,
        engineId: containerInfo.engineId,
        engineType: containerInfo.engineType,
        engineName: containerInfo.engineName,
      };
    }

    // pod ?
    const podInfo = containerInfo.pod;
    if (podInfo) {
      return {
        name: podInfo.name,
        type: ContainerGroupInfoTypeUI.POD,
        id: podInfo.id,
        status: (podInfo.status ?? '').toUpperCase(),
        engineId: containerInfo.engineId,
        engineType: containerInfo.engineType,
        engineName: containerInfo.engineName,
      };
    }

    // else, standalone
    return {
      name: this.getName(containerInfo),
      type: ContainerGroupInfoTypeUI.STANDALONE,
      status: (containerInfo.Status ?? '').toUpperCase(),
      engineId: containerInfo.engineId,
      engineType: containerInfo.engineType,
      id: containerInfo.Id, // since the container is standalone, let's use its ID as groupInfo#id
      engineName: containerInfo.engineName,
    };
  }

  getContainerGroups(containerInfos: ContainerInfoUI[]): ContainerGroupInfoUI[] {
    // create a map from containers having the same group field
    const groups = new Map<string, ContainerGroupInfoUI>();
    containerInfos.forEach(containerInfo => {
      const group = containerInfo.groupInfo;
      if (group.type === ContainerGroupInfoTypeUI.STANDALONE) {
        // standalone group, insert with id as key
        groups.set(containerInfo.id, {
          ...group,
          containers: [containerInfo],
          expanded: true,
          selected: false,
          allContainersCount: 1,
        });
      } else {
        if (!groups.has(group.id)) {
          groups.set(group.id, {
            selected: false,
            expanded: true,
            name: group.name,
            type: group.type,
            id: group.id,
            status: group.status,
            engineId: group.engineId,
            engineType: group.engineType,
            engineName: group.engineName,
            allContainersCount: 0,
            containers: [],
          });
        }
        groups.get(group.id)?.containers.push(containerInfo);
      }
    });
    groups.forEach(group => (group.allContainersCount = group.containers.length));

    Array.from(groups.values())
      .filter(group => group.type === ContainerGroupInfoTypeUI.COMPOSE)
      .forEach(group => (group.status = group.containers.every(c => c.state === 'RUNNING') ? 'RUNNING' : 'STOPPED'));

    return Array.from(groups.values());
  }

  getMemoryPercentageUsageTitle(memoryUsagePercentage: number, usedMemory: number): string {
    return `${memoryUsagePercentage.toFixed(2)}% (${filesize(usedMemory)})`;
  }

  getMemoryUsageTitle(usedMemory: number): string {
    return `${filesize(usedMemory)}`;
  }

  // percentage of one CPU (can go over 100% with several CPUs) used between two readings
  getCpuUsagePercentage(current: ContainerStatsInfo['cpu_stats'], previous: ContainerStatsInfo['cpu_stats']): number {
    const cpuDelta = current.cpu_usage.total_usage - previous.cpu_usage.total_usage;
    const systemCpuDelta = current.system_cpu_usage - (previous.system_cpu_usage ?? 0);
    const numberCpus = current.online_cpus || current.cpu_usage.percpu_usage?.length || 1;
    return (cpuDelta / systemCpuDelta) * numberCpus * 100;
  }

  getCpuUsageTitle(cpuPercentage: number): string {
    return `${cpuPercentage.toFixed(1)}%`;
  }

  getUsedMemory(memoryStats: ContainerStatsInfo['memory_stats']): number {
    return memoryStats.usage - (memoryStats.stats?.cache ?? 0);
  }

  getPortsAsString(containerInfo: ContainerInfo): string {
    const ports = this.getPublishedPorts(containerInfo).map(port => port.PublicPort);
    if (ports.length > 1) {
      return `${ports.join(', ')}`;
    } else if (ports.length === 1) {
      return `${ports[0]}`;
    } else {
      return '';
    }
  }

  iconClass(container: ContainerInfoUI, context?: ContextUI, viewContributions?: ViewInfoUI[]): string | undefined {
    if (!context || !viewContributions) {
      return undefined;
    }

    let icon;
    // loop over all contribution for this view
    for (const contribution of viewContributions) {
      if (isViewContributionIcon(contribution.value)) {
        // adapt the context to work with containers (e.g save container labels into the context)
        this.adaptContextOnContainer(context, container);
        // deserialize the when clause
        const whenDeserialized = ContextKeyExpr.deserialize(contribution.value.when);
        // if the when clause has to be applied to this container
        if (whenDeserialized?.evaluate(context)) {
          // handle ${} in icon class
          // and interpret the value and replace with the class-name
          const match = contribution.value.icon.match(/\$\{(.*)\}/);
          if (match?.length === 2) {
            const className = match[1];
            icon = contribution.value.icon.replace(match[0], `podman-desktop-icon-${className}`);
            return icon;
          }
        }
      }
    }
    return icon;
  }

  adaptContextOnContainer(context: ContextUI, container: ContainerInfoUI): void {
    context.setValue('containerLabelKeys', container.labels ? Object.keys(container.labels) : []);
    context.setValue('containerImageName', container.image);
  }

  filterResetRunning(f: string): string {
    return f
      .split(' ')
      .filter(part => !part.startsWith('is:running') && !part.startsWith('is:stopped'))
      .join(' ');
  }

  filterSetRunning(f: string): string {
    const parts = f.split(' ').filter(part => !part.startsWith('is:running') && !part.startsWith('is:stopped'));
    parts.push('is:running');
    return parts.join(' ');
  }

  filterSetStopped(f: string): string {
    const parts = f.split(' ').filter(part => !part.startsWith('is:running') && !part.startsWith('is:stopped'));
    parts.push('is:stopped');
    return parts.join(' ');
  }

  filterResetSearchTerm(f: string): string {
    return f
      .split(' ')
      .filter(part => part.startsWith('is:'))
      .join(' ');
  }

  filterIsRunning(f: string): boolean {
    return f.split(' ').includes('is:running');
  }

  filterIsStopped(f: string): boolean {
    return f.split(' ').includes('is:stopped');
  }

  filterIsAll(f: string): boolean {
    return !this.filterIsRunning(f) && !this.filterIsStopped(f);
  }

  filterSearchTerm(f: string): string {
    return f
      .split(' ')
      .filter(part => !part.startsWith('is:'))
      .join(' ');
  }

  isContainerGroupInfoUI(object: ContainerInfoUI | ContainerGroupInfoUI): object is ContainerGroupInfoUI {
    return 'type' in object && typeof object.type === 'string';
  }

  isContainerInfoUI(object: ContainerInfoUI | ContainerGroupInfoUI): object is ContainerInfoUI {
    return 'state' in object && typeof object.state === 'string';
  }
}
