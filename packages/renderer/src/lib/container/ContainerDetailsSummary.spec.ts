/**********************************************************************
 * Copyright (C) 2024 Red Hat, Inc.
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

import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';

import ContainerDetailsSummary from './ContainerDetailsSummary.svelte';
import { ContainerGroupInfoTypeUI, type ContainerInfoUI } from './ContainerInfoUI';

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(window.openExternal).mockResolvedValue(undefined);
});

const fakePodContainer: ContainerInfoUI = {
  id: 'fakeId1',
  shortId: 'FID1',
  name: 'fakePodContainer',
  image: 'image1',
  shortImage: 'img1',
  engineId: 'Podman.podman',
  engineName: 'Podman',
  engineType: 'podman',
  state: 'RUNNING',
  uptime: '3 days',
  startedAt: '2024-06-18T15:17:03.000Z',
  ports: [],
  portsAsString: '',
  displayPort: '',
  hasPublicPort: false,
  groupInfo: {
    name: 'group1',
    type: ContainerGroupInfoTypeUI.POD,
    id: 'pod1',
    engineId: 'Podman.podman',
    engineName: 'Podman',
    engineType: 'podman',
    status: 'RUNNING',
    created: '2024-06-18T17:39:46.000Z',
  },
  selected: false,
  created: 1234,
  labels: { label1: 'label1' },
  imageBase64RepoTag: 'fakeRepoTag',
  imageId: 'fakeImageID1',
  names: ['/fakePodContainer'],
};

const fakeStandaloneContainer: ContainerInfoUI = {
  id: 'fakeId2',
  shortId: 'FID2',
  name: 'fakeStandaloneContainer',
  image: 'image2',
  shortImage: 'img2',
  engineId: 'Podman.podman',
  engineName: 'Podman',
  engineType: 'podman',
  state: 'RUNNING',
  uptime: '3 days',
  startedAt: '2024-06-18T17:39:46.000Z',
  ports: [],
  portsAsString: '',
  displayPort: '',
  hasPublicPort: false,
  groupInfo: {
    name: 'group2',
    type: ContainerGroupInfoTypeUI.STANDALONE,
    id: 'fakeId2',
    engineId: 'Podman.podman',
    engineName: 'podman',
    engineType: 'podman',
  },
  selected: false,
  created: 1234,
  labels: {},
  imageBase64RepoTag: 'fakeRepoTag',
  imageId: 'fakeImageID2',
  names: ['/fakeStandaloneContainer'],
};

// Test render ContainerDetailsSummary with ContainerInfoUI object with a pod group
test('ContainerDetailsSummary renders with ContainerInfoUI object with a pod group', async () => {
  // Render
  render(ContainerDetailsSummary, { container: fakePodContainer });

  // Check that the rendered text is correct
  expect(screen.getByText('fakePodContainer')).toBeInTheDocument();
  expect(screen.getByText('image1')).toBeInTheDocument();
  expect(screen.getAllByText(new Date(fakePodContainer.startedAt).toString())[0]).toBeInTheDocument();
  expect(screen.getByText('N/A')).toBeInTheDocument();
  expect(screen.getByText('pod')).toBeInTheDocument();
  expect(screen.getAllByText('running')[0]).toBeInTheDocument();
  expect(screen.getByText('group1')).toBeInTheDocument();
  expect(screen.getByText('pod1')).toBeInTheDocument();
});

// Test render ContainerDetailsSummary with standalone ContainerInfoUI object
test('ContainerDetailsSummary renders with standalone ContainerInfoUI object', async () => {
  // Render
  render(ContainerDetailsSummary, { container: fakeStandaloneContainer });

  // Check that the rendered text is correct
  expect(screen.getByText('fakeStandaloneContainer')).toBeInTheDocument();
  expect(screen.getByText('image2')).toBeInTheDocument();
  expect(screen.getByText(new Date(fakeStandaloneContainer.startedAt).toString())).toBeInTheDocument();
  expect(screen.getByText('N/A')).toBeInTheDocument();
  expect(screen.getByText('standalone')).toBeInTheDocument();
  expect(screen.getByText('running')).toBeInTheDocument();
  expect(screen.getByText('group2')).toBeInTheDocument();
});

test('clicking a port opens the browser via openExternal', async () => {
  const containerWithPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
    portsAsString: '8080',
    hasPublicPort: true,
  };

  render(ContainerDetailsSummary, { container: containerWithPorts });

  const portLink = screen.getByText('8080');
  expect(portLink).toBeInTheDocument();

  await userEvent.click(portLink);

  expect(window.openExternal).toHaveBeenCalledWith('http://localhost:8080');
});

test('port link shows tooltip with full URL and external link icon', async () => {
  const containerWithPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 3000, Type: 'tcp' }],
    portsAsString: '3000',
    hasPublicPort: true,
  };

  render(ContainerDetailsSummary, { container: containerWithPorts });

  const portLink = screen.getByText('3000');
  expect(portLink).toBeInTheDocument();

  const tooltipTrigger = portLink.closest('[data-testid="tooltip-trigger"]');
  expect(tooltipTrigger).toBeInTheDocument();
});

test('renders the container port mapping next to a published port', async () => {
  const containerWithPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
    portsAsString: '8080',
    hasPublicPort: true,
  };

  render(ContainerDetailsSummary, { container: containerWithPorts });

  expect(screen.getByText('8080')).toBeInTheDocument();
  expect(screen.getByText('-> 80/tcp')).toBeInTheDocument();
});

test('does not make the port clickable when the container is not running', async () => {
  const containerWithPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    state: 'EXITED',
    ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
    portsAsString: '8080',
    hasPublicPort: true,
  };

  render(ContainerDetailsSummary, { container: containerWithPorts });

  const port = screen.getByText('8080');
  expect(port).toBeInTheDocument();
  expect(port.closest('[data-testid="tooltip-trigger"]')).not.toBeInTheDocument();

  await userEvent.click(port);
  expect(window.openExternal).not.toHaveBeenCalled();
});

test('renders exposed-only ports even when not published to the host', async () => {
  const containerWithExposedPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 0, Type: 'tcp' },
      { IP: '', PrivatePort: 443, PublicPort: 0, Type: 'tcp' },
    ],
    hasPublicPort: false,
  };

  render(ContainerDetailsSummary, { container: containerWithExposedPorts });

  expect(screen.getByText('80/tcp')).toBeInTheDocument();
  expect(screen.getByText('443/tcp')).toBeInTheDocument();
  expect(screen.queryByText('N/A')).not.toBeInTheDocument();
});

test('renders both published and exposed-only ports', async () => {
  const containerWithMixedPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { IP: '0.0.0.0', PrivatePort: 9090, PublicPort: 0, Type: 'tcp' },
    ],
    portsAsString: '8080',
    hasPublicPort: true,
  };

  render(ContainerDetailsSummary, { container: containerWithMixedPorts });

  expect(screen.getByText('8080')).toBeInTheDocument();
  expect(screen.getByText('-> 80/tcp')).toBeInTheDocument();
  expect(screen.getByText('9090/tcp')).toBeInTheDocument();
});

test('should display infra container banner when isInfra is true', async () => {
  const infraContainer: ContainerInfoUI = {
    ...fakePodContainer,
    isInfra: true,
  };

  render(ContainerDetailsSummary, { container: infraContainer });

  expect(screen.getByText(/This is an infra container that manages the pod's shared namespaces./)).toBeInTheDocument();
  expect(screen.getByText('Learn more')).toBeInTheDocument();
});

test('should not display infra container banner when isInfra is false', async () => {
  const nonInfraContainer: ContainerInfoUI = {
    ...fakePodContainer,
    isInfra: false,
  };

  render(ContainerDetailsSummary, { container: nonInfraContainer });

  expect(
    screen.queryByText(/This is an infra container that manages the pod's shared namespaces./),
  ).not.toBeInTheDocument();
});

test('renders duplicate public ports on different host IPs without key collision', async () => {
  const containerWithDuplicatedPublicPorts: ContainerInfoUI = {
    ...fakeStandaloneContainer,
    ports: [
      { IP: '127.0.0.1', PrivatePort: 53, PublicPort: 53, Type: 'udp' },
      { IP: '127.0.0.1', PrivatePort: 53, PublicPort: 53, Type: 'tcp' },
      { IP: '203.0.113.10', PrivatePort: 53, PublicPort: 53, Type: 'udp' },
      { IP: '203.0.113.10', PrivatePort: 53, PublicPort: 53, Type: 'tcp' },
    ],
    portsAsString: '53',
    hasPublicPort: true,
  };

  const { getAllByText } = render(ContainerDetailsSummary, { container: containerWithDuplicatedPublicPorts });

  expect(getAllByText('53')).toHaveLength(4);
});
