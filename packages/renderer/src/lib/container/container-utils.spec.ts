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

import type { ContainerInfo, ContainerStatsInfo, ViewInfoUI } from '@desktop-framework/api';
import { ContainerIcon } from '@podman-desktop/ui-svelte/icons';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ContextUI } from '/@/lib/context/context';

import { ContainerUtils } from './container-utils';
import { ContainerGroupInfoTypeUI, type ContainerGroupInfoUI, type ContainerInfoUI } from './ContainerInfoUI';

let containerUtils: ContainerUtils;

beforeEach(() => {
  vi.clearAllMocks();
  containerUtils = new ContainerUtils();
});

test('should expect valid memory usage', async () => {
  const size = containerUtils.getMemoryPercentageUsageTitle(4, 1000000);
  expect(size).toBe('4.00% (1 MB)');
});

test('should expect short image for sha256', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node@sha256:61b92f38dff6ccc29969e7aa154d34e38b89443af1a2c14e6cfbd2df6419c66f',
  } as unknown as ContainerInfo;
  const image = containerUtils.getShortImage(containerInfo);
  expect(image).toBe('docker.io/kindest/node@sha256:61b92f3');
});

test('should expect full name for images', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
  } as unknown as ContainerInfo;
  const image = containerUtils.getShortImage(containerInfo);
  expect(image).toBe('docker.io/kindest/node:foobar');
});

test('should expect empty string when there are no public ports', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
  } as unknown as ContainerInfo;
  const ports = containerUtils.getPortsAsString(containerInfo);
  expect(ports).toBe('');
});

test('should expect port as string when there is one public ports', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
    Ports: [
      {
        PublicPort: 80,
      },
    ],
  } as unknown as ContainerInfo;
  const ports = containerUtils.getPortsAsString(containerInfo);
  expect(ports).toBe('80');
});

test('should expect ports as string when there are multiple public ports', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
    Ports: [
      {
        PublicPort: 80,
      },
      {
        PublicPort: 8022,
      },
    ],
  } as unknown as ContainerInfo;
  const ports = containerUtils.getPortsAsString(containerInfo);
  expect(ports).toBe('80, 8022');
});

test('should expect no opening URL when there are no public ports', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
    Ports: [{ PrivatePort: 80 }],
  } as unknown as ContainerInfo;
  expect(containerUtils.getOpeningUrls(containerInfo)).toEqual([]);
});

test('should expect one opening URL per public port', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
    Ports: [{ PublicPort: 8080 }, { PrivatePort: 22 }, { PublicPort: 9090 }],
  } as unknown as ContainerInfo;
  expect(containerUtils.getOpeningUrls(containerInfo)).toEqual(['http://localhost:8080', 'http://localhost:9090']);
});

test('should expect a port bound on IPv4 and IPv6 to have a single opening URL', async () => {
  const containerInfo = {
    Image: 'docker.io/kindest/node:foobar',
    Ports: [
      { IP: '0.0.0.0', PublicPort: 8080 },
      { IP: '::', PublicPort: 8080 },
    ],
  } as unknown as ContainerInfo;
  expect(containerUtils.getOpeningUrls(containerInfo)).toEqual(['http://localhost:8080']);
});

test('should expect getContainerInfoUI to list the public ports', async () => {
  const containerInfo = {
    Id: 'id123',
    Names: ['/web'],
    Image: 'docker.io/library/nginx:latest',
    State: 'running',
    Ports: [
      { IP: '0.0.0.0', PrivatePort: 22 },
      { IP: '0.0.0.0', PublicPort: 8080, PrivatePort: 80 },
      { IP: '0.0.0.0', PublicPort: 9090, PrivatePort: 90 },
    ],
    engineId: 'engine',
    engineName: 'podman',
  } as unknown as ContainerInfo;

  const containerUI = containerUtils.getContainerInfoUI(containerInfo);

  expect(containerUI.hasPublicPort).toBe(true);
  expect(containerUI.openingUrls).toStrictEqual(['http://localhost:8080', 'http://localhost:9090']);
});

test('should expect getContainerInfoUI to have no opening URL without public ports', async () => {
  const containerInfo = {
    Id: 'id123',
    Names: ['/web'],
    Image: 'docker.io/library/nginx:latest',
    State: 'running',
    Ports: [],
    engineId: 'engine',
    engineName: 'podman',
  } as unknown as ContainerInfo;

  const containerUI = containerUtils.getContainerInfoUI(containerInfo);

  expect(containerUI.hasPublicPort).toBe(false);
  expect(containerUI.openingUrls).toStrictEqual([]);
});

test('should keep exposed-only ports in ContainerInfoUI ports without making them openable', async () => {
  const containerInfo = {
    Id: 'id123',
    Names: ['/web'],
    Image: 'docker.io/library/nginx:latest',
    State: 'running',
    Ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 0, Type: 'tcp' },
      { IP: '0.0.0.0', PrivatePort: 53, PublicPort: 5353, Type: 'udp' },
      { PrivatePort: 443, Type: 'tcp' },
    ],
    engineId: 'engine',
    engineName: 'podman',
  } as unknown as ContainerInfo;

  const containerUI = containerUtils.getContainerInfoUI(containerInfo);

  expect(containerUI.ports).toStrictEqual([
    { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 0, Type: 'tcp' },
    { IP: '0.0.0.0', PrivatePort: 53, PublicPort: 5353, Type: 'udp' },
    { PrivatePort: 443, Type: 'tcp' },
  ]);
  expect(containerUI.hasPublicPort).toBe(true);
  expect(containerUI.openingUrls).toStrictEqual(['http://localhost:5353']);
  expect(containerUI.displayPort).toBe('PORTS 80/tcp, 5353 -> 53/udp, 443/tcp');
  expect(containerUI.portsAsString).toBe('5353');
});

test('should deduplicate IPv4 and IPv6 bindings and include exposed ports in the display port', async () => {
  const containerInfo = {
    Image: 'docker.io/library/nginx:latest',
    Ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { IP: '::', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { IP: '0.0.0.0', PrivatePort: 443, PublicPort: 0, Type: 'tcp' },
    ],
  } as unknown as ContainerInfo;

  expect(containerUtils.getDisplayPort(containerInfo)).toBe('PORTS 8080 -> 80/tcp, 443/tcp');
});

test('should use singular port label for a single published mapping', async () => {
  const containerInfo = {
    Image: 'docker.io/library/nginx:latest',
    Ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
  } as unknown as ContainerInfo;

  expect(containerUtils.getDisplayPort(containerInfo)).toBe('PORT 8080 -> 80/tcp');
});

test('should deduplicate exposed-only ports that are also published', async () => {
  const containerInfo = {
    Image: 'docker.io/library/nginx:latest',
    Ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { PrivatePort: 80, Type: 'tcp' },
      { PrivatePort: 443, Type: 'tcp' },
      { PrivatePort: 443, Type: 'tcp' },
    ],
  } as unknown as ContainerInfo;

  const ports = containerUtils.getPorts(containerInfo);

  expect(ports).toStrictEqual([
    { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
    { PrivatePort: 443, Type: 'tcp' },
  ]);
});

test('container group status should be running when all compose containers are running', async () => {
  const groupName = 'compose-group';
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Labels: { 'com.docker.compose.project': groupName },
    Names: ['container1'],
    State: 'RUNNING',
    ImageID: 'sha256:dummy-sha256',
  } as unknown as ContainerInfo;
  const containerInfo2 = {
    Id: 'container2',
    Image: 'docker.io/kindest/node:foobar',
    Labels: { 'com.docker.compose.project': groupName },
    Names: ['container2'],
    State: 'RUNNING',
    ImageID: 'sha256:dummy-sha256',
  } as unknown as ContainerInfo;
  const groups = containerUtils.getContainerGroups([
    containerUtils.getContainerInfoUI(containerInfo),
    containerUtils.getContainerInfoUI(containerInfo2),
  ]);
  expect(groups).toHaveLength(1);
  const group = groups[0];
  expect(group.name).toBe(groupName);
  expect(group.type).toBe(ContainerGroupInfoTypeUI.COMPOSE);
  expect(group.status).toBe('RUNNING');
});

test('same group name but different engine is should results in two groups', async () => {
  const groupName = 'compose-group';
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Labels: { 'com.docker.compose.project': groupName },
    Names: ['container1'],
    State: 'RUNNING',
    ImageID: 'sha256:dummy-sha256',
    engineId: 'docker',
  } as unknown as ContainerInfo;

  const groups = containerUtils.getContainerGroups([
    containerUtils.getContainerInfoUI({
      ...containerInfo,
      engineId: 'podman-1',
    }),
    containerUtils.getContainerInfoUI({
      ...containerInfo,
      engineId: 'podman-2',
    }),
  ]);
  expect(groups).toHaveLength(2);
  const [groupA, groupB] = groups;

  expect(groupA.name).toBe(groupName);
  expect(groupB.name).toBe(groupName);

  expect(groupA.id).not.eq(groupB.id);
});

test('container group status should be stopped when any compose container is stopped', async () => {
  const groupName = 'compose-group';
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Labels: { 'com.docker.compose.project': groupName },
    Names: ['container1'],
    State: 'RUNNING',
    ImageID: 'sha256:dummy-sha256',
    engineName: 'podman',
  } as unknown as ContainerInfo;
  const containerInfo2 = {
    Id: 'container2',
    Image: 'docker.io/kindest/node:foobar',
    Labels: { 'com.docker.compose.project': groupName },
    Names: ['container2'],
    State: 'STOPPED',
    ImageID: 'sha256:dummy-sha256',
    engineName: 'podman',
  } as unknown as ContainerInfo;
  const groups = containerUtils.getContainerGroups([
    containerUtils.getContainerInfoUI(containerInfo),
    containerUtils.getContainerInfoUI(containerInfo2),
  ]);

  const group = groups[0];
  expect(group.name).toBe(groupName);
  expect(group.type).toBe(ContainerGroupInfoTypeUI.COMPOSE);
  expect(group.status).toBe('STOPPED');
  expect(group.engineName).toBe('podman');
});

test('container group status should be running when the pod status is running', async () => {
  const groupName = 'pod-group';
  const pod = {
    id: 'podId',
    name: groupName,
    status: 'RUNNING',
  };
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'RUNNING',
    pod: pod,
    ImageID: 'sha256:dummy-sha256',
    engineName: 'podman',
  } as unknown as ContainerInfo;
  const containerInfo2 = {
    Id: 'container2',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container2'],
    State: 'RUNNING',
    pod: pod,
    ImageID: 'sha256:dummy-sha256',
    engineName: 'podman',
  } as unknown as ContainerInfo;
  const groups = containerUtils.getContainerGroups([
    containerUtils.getContainerInfoUI(containerInfo),
    containerUtils.getContainerInfoUI(containerInfo2),
  ]);
  const group = groups[0];
  expect(group.name).toBe(groupName);
  expect(group.type).toBe(ContainerGroupInfoTypeUI.POD);
  expect(group.status).toBe('RUNNING');
  expect(group.engineName).toBe('podman');
});

test('container group status should be degraded when the pod status is degraded', async () => {
  const groupName = 'pod-group';
  const pod = {
    id: 'podId',
    name: groupName,
    status: 'DEGRADED',
  };
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'RUNNING',
    pod: pod,
    ImageID: 'sha256:dummy-sha256',
  } as unknown as ContainerInfo;
  const containerInfo2 = {
    Id: 'container2',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container2'],
    State: 'STOPPED',
    pod: pod,
    ImageID: 'sha256:dummy-sha256',
  } as unknown as ContainerInfo;
  const groups = containerUtils.getContainerGroups([
    containerUtils.getContainerInfoUI(containerInfo),
    containerUtils.getContainerInfoUI(containerInfo2),
  ]);

  const group = groups[0];
  expect(group.name).toBe(groupName);
  expect(group.type).toBe(ContainerGroupInfoTypeUI.POD);
  expect(group.status).toBe('DEGRADED');
});

test('containers in same named compose project on two different engine should have different group id', async () => {
  const COMPOSE_CONTAINER: ContainerInfo = {
    engineId: '',
    engineName: '',
    engineType: 'podman',
    Id: 'container1',
    Image: 'registry.k8s.io/pause:3.7',
    Labels: {
      'com.docker.compose.project': 'compose',
      'com.docker.compose.service': 'compose_container',
    },
    Names: ['/compose-compose_container-1'],
    State: 'RUNNING',
  } as unknown as ContainerInfo;

  const foo = containerUtils.getContainerGroup({
    ...COMPOSE_CONTAINER,
    engineId: 'foo',
  });

  const bar = containerUtils.getContainerGroup({
    ...COMPOSE_CONTAINER,
    engineId: 'bar',
  });

  expect(foo.id).not.eq(bar.id);
});

test('should expect icon to be undefined if no context/view is passed', async () => {
  const containerInfoUI = {
    image: 'docker.io/kindest/node:foobar',
    Ports: [
      {
        PublicPort: 80,
      },
      {
        PublicPort: 8022,
      },
    ],
  } as unknown as ContainerInfoUI;
  const icon = containerUtils.iconClass(containerInfoUI);
  expect(icon).toBe(undefined);
});

test('should expect icon to be valid value with context/view set', async () => {
  const context = new ContextUI();
  const view: ViewInfoUI = {
    extensionId: 'extension',
    viewId: 'id',
    value: {
      icon: '${kind-icon}',
      when: 'io.x-k8s.kind.cluster in containerLabelKeys',
    },
  };
  const containerInfoUI = {
    image: 'docker.io/kindest/node:foobar',
    labels: {
      'io.x-k8s.kind.cluster': 'ok',
    },
  } as unknown as ContainerInfoUI;
  const icon = containerUtils.iconClass(containerInfoUI, context, [view]);
  expect(icon).toBe('podman-desktop-icon-kind-icon');
});

test('should expect icon to be valid value with context/view set with containerImageName', async () => {
  const context = new ContextUI();
  const view: ViewInfoUI = {
    extensionId: 'extension',
    viewId: 'id',
    value: {
      icon: '${kind-icon}',
      when: 'containerImageName == docker.io/kindest/node:foobar',
    },
  };
  const containerInfoUI = {
    image: 'docker.io/kindest/node:foobar',
  } as unknown as ContainerInfoUI;
  const icon = containerUtils.iconClass(containerInfoUI, context, [view]);
  expect(icon).toBe('podman-desktop-icon-kind-icon');
});

test('should expect icon to be ContainerIcon if no context/view is passed', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'STOPPED',
    ImageID: 'sha256:dummy-sha256',
  } as unknown as ContainerInfo;
  const containerUI = containerUtils.getContainerInfoUI(containerInfo);
  expect(containerUI.icon).toBeDefined();
  expect(typeof containerUI.icon !== 'string').toBe(true);
});

test('check parsing of container info without names', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'registry.k8s.io/pause:3.7',
    Labels: {
      'io.cri-containerd.kind': 'sandbox',
    },
    Names: '',
    State: 'RUNNING',
  } as unknown as ContainerInfo;
  const name = containerUtils.getName(containerInfo);
  expect(name).toBe('');
});

test('check that if a container is part of compose, it will use the Names field for output WITHOUT the project name even if there is a name for service', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'registry.k8s.io/pause:3.7',
    Labels: {
      'com.docker.compose.project': 'compose',
      'com.docker.compose.service': 'compose_container',
    },
    Names: ['/compose-compose_container-1'],
    State: 'RUNNING',
  } as unknown as ContainerInfo;
  const name = containerUtils.getName(containerInfo);
  expect(name).toBe('compose_container-1');
});

test('test that if a container is part of compose, and that container_name has been specified, that means that the Names[0] should be used without the project name', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'registry.k8s.io/pause:3.7',
    Labels: {
      'com.docker.compose.project': 'compose',
      'com.docker.compose.service': 'container_name',
    },
    // If container_name was specified in the compose file, this should be used (without the project name).
    Names: ['/container_name'],
    State: 'RUNNING',
  } as unknown as ContainerInfo;
  const name = containerUtils.getName(containerInfo);
  expect(name).toBe('container_name');
});

test('check parsing of container info without labels', async () => {
  const context = new ContextUI();
  const containerInfoUI = {
    id: 'container1',
    image: 'registry.k8s.io/pause:3.7',
    labels: '',
    name: 'container1',
    state: 'RUNNING',
  } as unknown as ContainerInfoUI;
  containerUtils.adaptContextOnContainer(context, containerInfoUI);
});

test('should expect imageHref to use image tag', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'STOPPED',
    ImageID: 'sha256:dummy-sha256',
    engineId: 'dummy-engine-id',
    ImageBase64RepoTag: 'ZHVtbXktYmFzZS02NA==', //dummy-base-64
  } as unknown as ContainerInfo;
  const containerUI = containerUtils.getContainerInfoUI(containerInfo);
  expect(containerUI.imageHref).toBe('/images/sha256:dummy-sha256/dummy-engine-id/ZHVtbXktYmFzZS02NA==/summary');
});

test('should expect imageHref to not use image tag', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'STOPPED',
    ImageID: 'sha256:dummy-sha256',
    engineId: 'dummy-engine-id',
    ImageBase64RepoTag: 'c2hhMjU2OmFiYzEyMw==', //sha256:abc123
  } as unknown as ContainerInfo;
  const containerUI = containerUtils.getContainerInfoUI(containerInfo);
  expect(containerUI.imageHref).toBe('/images/sha256:dummy-sha256/dummy-engine-id');
});

test('should expect imageHref to not use image tag when there is no tag', async () => {
  const containerInfo = {
    Id: 'container1',
    Image: 'docker.io/kindest/node:foobar',
    Names: ['container1'],
    State: 'STOPPED',
    ImageID: 'sha256:dummy-sha256',
    engineId: 'dummy-engine-id',
  } as unknown as ContainerInfo;
  const containerUI = containerUtils.getContainerInfoUI(containerInfo);
  expect(containerUI.imageHref).toBe('/images/sha256:dummy-sha256/dummy-engine-id');
});

test('should be able to identify container groups', async () => {
  const containerGroupInfo = {
    id: 'my-pod',
    name: 'My pod',
    type: ContainerGroupInfoTypeUI.POD,
  } as unknown as ContainerGroupInfoUI;
  expect(containerUtils.isContainerGroupInfoUI(containerGroupInfo)).toBe(true);
  expect(containerUtils.isContainerInfoUI(containerGroupInfo)).toBe(false);
});

test('should be able to identify containers', async () => {
  const containerInfo = {
    id: 'container1',
    name: 'a container',
    state: 'RUNNING',
  } as unknown as ContainerInfoUI;
  expect(containerUtils.isContainerInfoUI(containerInfo)).toBe(true);
  expect(containerUtils.isContainerGroupInfoUI(containerInfo)).toBe(false);
});

test('should expect getContainerInfoUI to carry the raw image id and names', async () => {
  const containerInfo = {
    Id: 'id123',
    Names: ['/myproject-web-1', '/web-alias'],
    Image: 'docker.io/library/nginx:latest',
    ImageID: 'sha256:abcdef0123456789',
    State: 'running',
    Labels: {
      'com.docker.compose.project': 'myproject',
    },
    engineId: 'engine',
    engineName: 'podman',
  } as unknown as ContainerInfo;

  const containerUI = containerUtils.getContainerInfoUI(containerInfo);

  // both fields are optional on the type, but the converter always populates them
  expect(containerUI.imageId).toBe('sha256:abcdef0123456789');
  expect(containerUI.names).toStrictEqual(['/myproject-web-1', '/web-alias']);

  // names stays raw where name does not: the leading slash and the compose project
  // prefix survive, which is what alias matching and the navigation label rely on
  expect(containerUI.name).toBe('web-1');
});

test('should expect getContainerInfoUI to default the icon, leaving contributions to the caller', async () => {
  const containerInfo = {
    Id: 'id123',
    Names: ['/container'],
    Image: 'docker.io/kindest/node:foobar',
    State: 'running',
    Labels: {
      'io.x-k8s.kind.cluster': 'ok',
    },
  } as unknown as ContainerInfo;

  // the converter takes one argument now: it cannot see the context or the view
  // contributions, so an extension icon is never resolved here
  expect(containerUtils.getContainerInfoUI(containerInfo).icon).toBe(ContainerIcon);
});

describe('getCpuUsagePercentage', () => {
  function cpuStats(totalUsage: number, systemCpuUsage: number, onlineCpus: number): ContainerStatsInfo['cpu_stats'] {
    return {
      cpu_usage: { total_usage: totalUsage, percpu_usage: [], usage_in_kernelmode: 0, usage_in_usermode: 0 },
      system_cpu_usage: systemCpuUsage,
      online_cpus: onlineCpus,
      throttling_data: { periods: 0, throttled_periods: 0, throttled_time: 0 },
    };
  }

  test('should compute the percentage from the delta between two readings', () => {
    const percentage = containerUtils.getCpuUsagePercentage(cpuStats(300, 3000, 2), cpuStats(100, 1000, 2));
    expect(percentage).toBe(20);
  });

  test('should fall back to the number of per-cpu usages when online cpus is missing', () => {
    const current = cpuStats(300, 3000, 0);
    current.cpu_usage.percpu_usage = [1, 1, 1, 1];
    const percentage = containerUtils.getCpuUsagePercentage(current, cpuStats(100, 1000, 0));
    expect(percentage).toBe(40);
  });
});

describe('getUsedMemory', () => {
  test('should subtract the cache from the memory usage', () => {
    const memoryStats = { usage: 1000, limit: 4000, stats: { cache: 200 } } as ContainerStatsInfo['memory_stats'];
    expect(containerUtils.getUsedMemory(memoryStats)).toBe(800);
  });

  test('should return the memory usage when there are no detailed stats', () => {
    const memoryStats = { usage: 1000, limit: 4000 } as ContainerStatsInfo['memory_stats'];
    expect(containerUtils.getUsedMemory(memoryStats)).toBe(1000);
  });
});

test('should format the CPU usage with one decimal', () => {
  expect(containerUtils.getCpuUsageTitle(12.345)).toBe('12.3%');
});
