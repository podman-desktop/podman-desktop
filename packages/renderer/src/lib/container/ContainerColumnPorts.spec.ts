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

import '@testing-library/jest-dom/vitest';

import { fireEvent } from '@testing-library/dom';
import { render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';

import ContainerColumnPorts from './ContainerColumnPorts.svelte';
import { ContainerGroupInfoTypeUI, type ContainerGroupInfoUI, type ContainerInfoUI } from './ContainerInfoUI';

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(window.openExternal).mockResolvedValue(undefined);
});

const container: ContainerInfoUI = {
  id: 'sha256:1234567890123',
  image: 'sha256:123',
  engineId: 'podman',
  engineName: 'podman',
  shortId: '',
  name: 'my-container',
  shortImage: '',
  engineType: 'podman',
  state: 'RUNNING',
  uptime: '',
  startedAt: '',
  ports: [],
  portsAsString: '',
  displayPort: '',
  hasPublicPort: false,
  groupInfo: {
    name: '',
    type: ContainerGroupInfoTypeUI.STANDALONE,
    id: 'sha256:1234567890123',
    engineId: 'podman',
    engineName: 'podman',
    engineType: 'podman',
  },
  selected: false,
  created: 0,
  labels: {},
  imageBase64RepoTag: '',
  imageId: 'sha256:123',
  names: ['/my-container'],
};

const group: ContainerGroupInfoUI = {
  type: ContainerGroupInfoTypeUI.POD,
  expanded: false,
  selected: false,
  allContainersCount: 0,
  containers: [],
  name: 'my-pod',
  engineType: ContainerGroupInfoTypeUI.PODMAN,
  engineId: 'engineId',
  id: 'pod-id',
  engineName: 'podman',
};

test('renders published ports as clickable links and exposed ports as text', async () => {
  const containerWithPorts: ContainerInfoUI = {
    ...container,
    ports: [
      { IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { IP: '::', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' },
      { IP: '0.0.0.0', PrivatePort: 443, PublicPort: 0, Type: 'tcp' },
    ],
    hasPublicPort: true,
  };

  render(ContainerColumnPorts, { object: containerWithPorts });

  const portLink = screen.getByText('8080');
  expect(portLink).toBeInTheDocument();
  expect(portLink.closest('[data-testid="tooltip-trigger"]')).toBeInTheDocument();
  expect(screen.getByText('-> 80/tcp')).toBeInTheDocument();
  expect(screen.getByText('443/tcp')).toBeInTheDocument();

  fireEvent.click(portLink);

  expect(window.openExternal).toHaveBeenCalledWith('http://localhost:8080');
});

test('renders nothing when the container has no ports', () => {
  const { container: rendered } = render(ContainerColumnPorts, { object: container });
  expect(rendered.textContent).toBe('');
});

test('does not make ports clickable when the container is not running', () => {
  const stoppedContainer: ContainerInfoUI = {
    ...container,
    state: 'EXITED',
    ports: [{ IP: '0.0.0.0', PrivatePort: 80, PublicPort: 8080, Type: 'tcp' }],
    hasPublicPort: true,
  };

  render(ContainerColumnPorts, { object: stoppedContainer });

  expect(screen.getByText('8080')).toBeInTheDocument();
  expect(screen.getByText('-> 80/tcp')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

test('renders nothing for a group row', () => {
  const { container: rendered } = render(ContainerColumnPorts, { object: group });
  expect(rendered.textContent).toBe('');
});
