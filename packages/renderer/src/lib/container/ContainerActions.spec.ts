/**********************************************************************
 * Copyright (C) 2023 Red Hat, Inc.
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

import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { router } from 'tinro';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import ContributionActions from '/@/lib/actions/ContributionActions.svelte';
import { ContextUI } from '/@/lib/context/context';
import {
  containersInfos,
  fetchContainers,
  pendingContainerStarts,
  setContainerActionError,
  setContainerStatus,
} from '/@/stores/containers';
import { context } from '/@/stores/context';

import ContainerActions from './ContainerActions.svelte';
import type { ContainerInfoUI } from './ContainerInfoUI';

// ContainerActions reads the container from $containersInfos (to compute the fallback
// state/error when clearing the in-progress flag) and writes through setContainerStatus /
// setContainerActionError. Keep the real store (so the component's lookup works and the
// store advances between the "start" and "end" calls of the same action) but spy on the
// two write helpers so we can assert what the component calls them with.
// fetchContainers needs the engine, so it is mocked.
vi.mock(import('/@/stores/containers'), async importOriginal => {
  const actual = await importOriginal();
  return {
    ...actual,
    setContainerStatus: vi.fn(actual.setContainerStatus),
    setContainerActionError: vi.fn(actual.setContainerActionError),
    fetchContainers: vi.fn(),
  };
});

class ContainerInfoUIImpl {
  #actionError: string = '';
  constructor(
    public id: string,
    public engineId: string,
  ) {}
  set actionError(error: string) {
    this.#actionError = error;
  }
  get actionError(): string {
    return this.#actionError;
  }
}

const container: ContainerInfoUI = new ContainerInfoUIImpl(
  'container-id',
  'container-engine-id',
) as unknown as ContainerInfoUI;

const getContributedMenusMock = vi.fn();

vi.mock(import('/@/lib/actions/ContributionActions.svelte'));

beforeAll(() => {
  Object.defineProperty(window, 'startContainer', { value: vi.fn() });
  Object.defineProperty(window, 'unpauseContainer', { value: vi.fn() });
  Object.defineProperty(window, 'stopContainer', { value: vi.fn() });
  Object.defineProperty(window, 'restartContainer', { value: vi.fn() });
  Object.defineProperty(window, 'deleteContainer', { value: vi.fn() });

  Object.defineProperty(window, 'getContributedMenus', { value: getContributedMenusMock });
});

beforeEach(() => {
  pendingContainerStarts.clear();
  vi.mocked(fetchContainers).mockResolvedValue();
  getContributedMenusMock.mockResolvedValue([]);
  containersInfos.set([
    {
      id: 'container-id',
      engineId: 'container-engine-id',
      state: 'STOPPED',
      actionInProgress: false,
      actionError: '',
    } as ContainerInfoUI,
  ]);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.clearAllMocks();
});

test('Expect no error and status starting container', async () => {
  render(ContainerActions, { container });

  // click on start button
  const startButton = screen.getByRole('button', { name: 'Start Container' });
  await fireEvent.click(startButton);

  expect(setContainerStatus).toHaveBeenNthCalledWith(1, container.engineId, container.id, 'STARTING', true, '');
  // once the action resolves, the in-progress flag is cleared while the state is kept
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenNthCalledWith(2, container.engineId, container.id, 'STARTING', false, ''),
  );
  expect(setContainerActionError).not.toHaveBeenCalled();
});

test('Expect no error and status stopping container', async () => {
  render(ContainerActions, { container });

  // click on stop button
  const stopButton = screen.getByRole('button', { name: 'Stop Container' });
  await fireEvent.click(stopButton);

  expect(setContainerStatus).toHaveBeenNthCalledWith(1, container.engineId, container.id, 'STOPPING', true, '');
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenNthCalledWith(2, container.engineId, container.id, 'STOPPING', false, ''),
  );
  expect(setContainerActionError).not.toHaveBeenCalled();
});

test('Expect no error and status starting for paused container', async () => {
  // set container state to paused
  container.state = 'PAUSED';
  render(ContainerActions, { container });

  // click on start button
  const startButton = screen.getByRole('button', { name: 'Start Container' });
  await fireEvent.click(startButton);

  expect(setContainerStatus).toHaveBeenNthCalledWith(1, container.engineId, container.id, 'STARTING', true, '');
  expect(window.unpauseContainer).toHaveBeenCalled();
  expect(window.startContainer).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenNthCalledWith(2, container.engineId, container.id, 'STARTING', false, ''),
  );
  expect(setContainerActionError).not.toHaveBeenCalled();
});

test('Expect error and status error for unpausing container', async () => {
  // set container state to paused
  container.state = 'PAUSED';
  const error = new Error('unpause failed');
  render(ContainerActions, { container });

  vi.mocked(window.unpauseContainer).mockRejectedValue(error);

  // click on start button
  const startButton = screen.getByRole('button', { name: 'Start Container' });
  await fireEvent.click(startButton);

  expect(window.unpauseContainer).toHaveBeenCalled();
  expect(window.startContainer).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(setContainerActionError).toHaveBeenCalledWith(
      container.engineId,
      container.id,
      expect.stringContaining('unpause failed'),
    ),
  );
  // the finally block re-applies the ERROR state set by handleError, without clearing the message
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenLastCalledWith(
      container.engineId,
      container.id,
      'ERROR',
      false,
      expect.stringContaining('unpause failed'),
    ),
  );
});

test('Expect no error and status restarting container', async () => {
  render(ContainerActions, { container });

  // click on restart button
  const restartButton = screen.getByRole('button', { name: 'Restart Container' });
  await fireEvent.click(restartButton);

  expect(setContainerStatus).toHaveBeenNthCalledWith(1, container.engineId, container.id, 'RESTARTING', true, '');
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenNthCalledWith(2, container.engineId, container.id, 'RESTARTING', false, ''),
  );
  expect(setContainerActionError).not.toHaveBeenCalled();
});

test('Expect no error and status deleting container', async () => {
  // Mock the showMessageBox to return 'Delete' (confirmed)
  vi.mocked(window.showMessageBox).mockResolvedValue({ response: 'Delete' });
  render(ContainerActions, { container });

  // click on delete button
  const deleteButton = screen.getByRole('button', { name: 'Delete Container' });
  await fireEvent.click(deleteButton);

  // Wait for confirmation modal to disappear after clicking on delete
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  expect(setContainerStatus).toHaveBeenNthCalledWith(1, container.engineId, container.id, 'DELETING', true, '');
  await waitFor(() =>
    expect(setContainerStatus).toHaveBeenNthCalledWith(2, container.engineId, container.id, 'DELETING', false, ''),
  );
  expect(setContainerActionError).not.toHaveBeenCalled();
});

test('Expect exportContainerInfo is filled and user redirected to export container page', async () => {
  const goToMock = vi.spyOn(router, 'goto');

  render(ContainerActions, { container });
  const exportButton = screen.getByRole('button', { name: 'Export Container' });
  await fireEvent.click(exportButton);

  expect(goToMock).toBeCalledWith('/containers/container-id/export');
});

test('Expect Deploy to Kubernetes to redirect to expected page', async () => {
  const goToMock = vi.spyOn(router, 'goto');

  render(ContainerActions, { container });
  const deployButton = screen.getByRole('button', { name: 'Deploy to Kubernetes' });
  await fireEvent.click(deployButton);

  expect(goToMock).toBeCalledWith(`/deploy-to-kube/container-id/container-engine-id`);
});

test('Expect Generate Kube to redirect to expected page', async () => {
  const goToMock = vi.spyOn(router, 'goto');

  render(ContainerActions, { container });
  const deployButton = screen.getByRole('button', { name: 'Generate Kube' });
  await fireEvent.click(deployButton);

  expect(goToMock).toBeCalledWith(`/containers/container-id/kube`);
});

test('Expect ContributionsAction component is created with a contextUI containing containerImageName', async () => {
  const contributionActionsMock = vi.mocked(ContributionActions);
  const containerWithImageName = new ContainerInfoUIImpl(
    'container-id',
    'container-engine-id',
  ) as unknown as ContainerInfoUI;
  containerWithImageName.image = 'quay.io/user/my-image';
  const ctx = new ContextUI();
  ctx.setValue('key1', 'value1');
  context.set(ctx);
  render(ContainerActions, { container: containerWithImageName });
  await vi.waitFor(() => {
    expect(contributionActionsMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        contextUI: {
          _value: {
            containerImageName: 'quay.io/user/my-image',
            key1: 'value1',
          },
        },
      }),
    );
  });
});

test('Expect kebab menu to render the Open Browser port group of a multi-port container', async () => {
  const multiPortContainer = {
    id: 'container-id',
    engineId: 'container-engine-id',
    state: 'RUNNING',
    hasPublicPort: true,
    openingUrls: ['http://localhost:8080', 'http://localhost:9090'],
  } as unknown as ContainerInfoUI;
  render(ContainerActions, { container: multiPortContainer, dropdownMenu: true });

  await fireEvent.click(screen.getByRole('button', { name: 'kebab menu' }));

  const group = screen.getByRole('group', { name: 'Open Browser' });
  expect(within(group).getAllByRole('button')).toHaveLength(2);
});
describe('start request', () => {
  const stoppedContainer = {
    id: 'container-id',
    engineId: 'container-engine-id',
    state: 'STOPPED',
  } as unknown as ContainerInfoUI;

  let resolveStart: () => void;
  let resolveRefresh: () => void;

  function spinnerOf(button: HTMLElement): HTMLElement {
    return within(button).getByLabelText('spinner');
  }

  beforeEach(() => {
    vi.mocked(window.startContainer).mockReturnValue(
      new Promise<void>(resolve => {
        resolveStart = resolve;
      }),
    );
    vi.mocked(fetchContainers).mockReturnValue(
      new Promise<void>(resolve => {
        resolveRefresh = resolve;
      }),
    );
  });

  test('Expect the Start button to show a spinner and ignore further clicks while the request is pending', async () => {
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);
    await fireEvent.click(startButton);

    expect(window.startContainer).toHaveBeenCalledOnce();
    expect(spinnerOf(startButton)).not.toHaveClass('hidden');
  });

  test('Expect the Start button to stay blocked until the containers are refreshed once the request is done', async () => {
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);

    // the request is done, but the containers store still has to be refreshed from the engine
    resolveStart();
    await waitFor(() => expect(fetchContainers).toHaveBeenCalledOnce());
    expect(spinnerOf(startButton)).not.toHaveClass('hidden');
    await fireEvent.click(startButton);
    expect(window.startContainer).toHaveBeenCalledOnce();

    resolveRefresh();
    await waitFor(() => expect(spinnerOf(startButton)).toHaveClass('hidden'));
  });

  test('Expect the Start button to stay blocked when a container event resets the store', async () => {
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);

    // a container event refreshes the store with data coming from the engine: no in-progress flag anymore
    containersInfos.set([
      {
        id: 'container-id',
        engineId: 'container-engine-id',
        state: 'STOPPED',
        actionInProgress: false,
      } as ContainerInfoUI,
    ]);

    await fireEvent.click(startButton);

    expect(window.startContainer).toHaveBeenCalledOnce();
    expect(spinnerOf(startButton)).not.toHaveClass('hidden');
  });

  test('Expect the Start button to stay blocked when the component is recreated', async () => {
    const { unmount } = render(ContainerActions, { container: stoppedContainer });
    await fireEvent.click(screen.getByRole('button', { name: 'Start Container' }));

    // the containers list recreates its rows, and so this component, when the store is updated
    unmount();
    render(ContainerActions, { container: { ...stoppedContainer } });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    expect(spinnerOf(startButton)).not.toHaveClass('hidden');
    await fireEvent.click(startButton);
    expect(window.startContainer).toHaveBeenCalledOnce();

    resolveStart();
    await waitFor(() => expect(fetchContainers).toHaveBeenCalledOnce());
    resolveRefresh();
    await waitFor(() => expect(spinnerOf(startButton)).toHaveClass('hidden'));
  });

  test('Expect the spinner to be removed when the refresh of the containers is too long, and its late failure logged', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const consoleErrorMock = vi.spyOn(console, 'error').mockImplementation(() => {});
    let rejectRefresh: (error: Error) => void = () => {};
    vi.mocked(fetchContainers).mockReturnValue(
      new Promise<void>((_, reject) => {
        rejectRefresh = reject;
      }),
    );
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);
    resolveStart();
    await waitFor(() => expect(fetchContainers).toHaveBeenCalledOnce());
    expect(spinnerOf(startButton)).not.toHaveClass('hidden');

    await vi.advanceTimersByTimeAsync(5_000);

    await waitFor(() => expect(spinnerOf(startButton)).toHaveClass('hidden'));

    const error = new Error('refresh failed');
    rejectRefresh(error);
    await waitFor(() => expect(consoleErrorMock).toHaveBeenCalledWith('Unable to refresh the containers', error));
    expect(setContainerActionError).not.toHaveBeenCalled();
    consoleErrorMock.mockRestore();
    vi.useRealTimers();
  });

  test('Expect no error when the refresh of the containers fails', async () => {
    vi.mocked(fetchContainers).mockRejectedValue(new Error('refresh failed'));
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);
    resolveStart();

    await waitFor(() => expect(spinnerOf(startButton)).toHaveClass('hidden'));
    expect(setContainerActionError).not.toHaveBeenCalled();
  });

  test('Expect the Start button to be usable again, without refresh, once the start request failed', async () => {
    vi.mocked(window.startContainer).mockRejectedValue(new Error('start failed'));
    render(ContainerActions, { container: stoppedContainer });

    const startButton = screen.getByRole('button', { name: 'Start Container' });
    await fireEvent.click(startButton);
    await waitFor(() => expect(spinnerOf(startButton)).toHaveClass('hidden'));
    expect(setContainerActionError).toHaveBeenCalledWith(
      stoppedContainer.engineId,
      stoppedContainer.id,
      expect.stringContaining('start failed'),
    );
    expect(fetchContainers).not.toHaveBeenCalled();

    await fireEvent.click(startButton);
    expect(window.startContainer).toHaveBeenCalledTimes(2);
  });

  test('Expect the containers to be refreshed once a paused container is unpaused', async () => {
    vi.mocked(window.unpauseContainer).mockResolvedValue();
    vi.mocked(fetchContainers).mockResolvedValue();
    render(ContainerActions, { container: { ...stoppedContainer, state: 'PAUSED' } as ContainerInfoUI });

    await fireEvent.click(screen.getByRole('button', { name: 'Start Container' }));

    await waitFor(() => expect(fetchContainers).toHaveBeenCalledOnce());
    expect(window.unpauseContainer).toHaveBeenCalledOnce();
  });
});
