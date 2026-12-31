/**********************************************************************
 * Copyright (C) 2024-2025 Red Hat, Inc.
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

import { render, waitFor } from '@testing-library/svelte';
import { FitAddon } from '@xterm/addon-fit';
/* eslint-disable import/no-duplicates */
import { tick } from 'svelte';
import { get } from 'svelte/store';
/* eslint-enable import/no-duplicates */
import { router } from 'tinro';
import { beforeAll, beforeEach, expect, test, vi } from 'vitest';

import KubernetesTerminal from '/@/lib/kube/pods/terminal/KubernetesTerminal.svelte';
import { terminalStates } from '/@/stores/kubernetes-terminal-state-store';

const getConfigurationValueMock = vi.fn();
const kubernetesExecMock = vi.fn();
const kubernetesExecResizeMock = vi.fn();
const kubernetesExecSendMock = vi.fn();

vi.mock(import('@xterm/addon-fit'));

beforeAll(() => {
  Object.defineProperty(window, 'getConfigurationValue', { value: getConfigurationValueMock });
  Object.defineProperty(window, 'kubernetesExec', { value: kubernetesExecMock });
  Object.defineProperty(window, 'kubernetesExecResize', { value: kubernetesExecResizeMock });
  Object.defineProperty(window, 'kubernetesExecSend', { value: kubernetesExecSendMock });
});

beforeEach(() => {
  vi.resetAllMocks();
  getConfigurationValueMock.mockImplementation((key: string) => {
    if (key === 'terminal.integrated.scrollback') {
      return 1000;
    }
    return undefined;
  });
  kubernetesExecResizeMock.mockResolvedValue(undefined);
  kubernetesExecSendMock.mockResolvedValue(undefined);
});

test('Test should render the terminal and being able to reconnect', async () => {
  let onStdOutCallback: (data: Buffer) => void = () => {};
  const sendCallbackId = 1;
  kubernetesExecMock.mockImplementation(
    (
      _podName: string,
      _containerName: string,
      onStdOut: (data: Buffer) => void,
      _onStdErr: (data: Buffer) => void,
      _onClose: () => void,
    ) => {
      onStdOutCallback = onStdOut;
      return sendCallbackId;
    },
  );

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'containerName' });
  await tick();
  await waitFor(() => expect(kubernetesExecMock).toHaveBeenCalled());

  onStdOutCallback(Buffer.from('hello\nworld'));

  await waitFor(() => {
    const terminalLinesLiveRegion = renderObject.container.querySelector('div[aria-live="assertive"]');
    expect(terminalLinesLiveRegion).toHaveTextContent('hello world');
  });

  const terminals = get(terminalStates);
  expect(terminals.size).toBe(0);

  renderObject.unmount();
  const terminalsAfterDestroy = get(terminalStates);
  expect(terminalsAfterDestroy.size).toBe(1);

  render(KubernetesTerminal, { podName: 'podName', containerName: 'containerName' });

  await waitFor(() => {
    // Called twice because we now create the terminal each session when we reconnect in order
    // to ensure that we have a fresh terminal with the previous history shown.
    expect(kubernetesExecMock).toHaveBeenCalledTimes(2);
  });
});

test('resize listener is removed when the terminal is destroyed', async () => {
  kubernetesExecMock.mockResolvedValue(1);
  router.goto('/pods/kubernetes/podName/default/k8s-terminal');

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'containerName' });
  await waitFor(() => expect(kubernetesExecResizeMock).toHaveBeenCalled());

  vi.mocked(FitAddon.prototype.fit).mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).toHaveBeenCalled();

  renderObject.unmount();
  vi.mocked(FitAddon.prototype.fit).mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).not.toHaveBeenCalled();
});

test('terminal is not set up when destroyed before the configuration is loaded', async () => {
  const { promise, resolve } = Promise.withResolvers<number | undefined>();
  getConfigurationValueMock.mockReturnValueOnce(promise).mockReturnValueOnce(promise).mockReturnValueOnce(promise);
  router.goto('/pods/kubernetes/podName/default/k8s-terminal');

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'otherContainer' });
  await waitFor(() => expect(getConfigurationValueMock).toHaveBeenCalled());

  expect(() => renderObject.unmount()).not.toThrow();
  resolve(undefined);
  await waitFor(() => expect(getConfigurationValueMock).toHaveBeenCalledTimes(3));

  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).not.toHaveBeenCalled();
  expect(kubernetesExecMock).not.toHaveBeenCalled();
  expect(get(terminalStates).has('podName-otherContainer')).toBeFalsy();
});

test('terminal is not set up when destroyed while the exec session is opening', async () => {
  const { promise, resolve } = Promise.withResolvers<number>();
  kubernetesExecMock.mockReturnValueOnce(promise);
  router.goto('/pods/kubernetes/podName/default/k8s-terminal');

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'execContainer' });
  await waitFor(() => expect(kubernetesExecMock).toHaveBeenCalled());

  expect(() => renderObject.unmount()).not.toThrow();
  resolve(1);
  // let the pending exec promise settle
  await new Promise(resolveTimeout => setTimeout(resolveTimeout, 0));

  window.dispatchEvent(new Event('resize'));
  expect(FitAddon.prototype.fit).not.toHaveBeenCalled();
  expect(kubernetesExecResizeMock).not.toHaveBeenCalled();
  expect(get(terminalStates).has('podName-execContainer')).toBeFalsy();
});

test('does not reconnect when the exec session closes after the terminal is destroyed', async () => {
  let onCloseCallback: () => void = () => {};
  kubernetesExecMock.mockImplementation(
    (
      _podName: string,
      _containerName: string,
      _onStdOut: (data: Buffer) => void,
      _onStdErr: (data: Buffer) => void,
      onClose: () => void,
    ) => {
      onCloseCallback = onClose;
      return Promise.resolve(1);
    },
  );

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'reconnectContainer' });
  await waitFor(() => expect(kubernetesExecResizeMock).toHaveBeenCalled());

  renderObject.unmount();
  onCloseCallback();

  expect(kubernetesExecMock).toHaveBeenCalledOnce();
});
