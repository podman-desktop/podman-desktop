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
import { Terminal } from '@xterm/xterm';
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

beforeAll(() => {
  getConfigurationValueMock.mockImplementation((key: string) => {
    if (key === 'terminal.integrated.scrollback') {
      return 1000;
    }
    return undefined;
  });
  Object.defineProperty(window, 'getConfigurationValue', { value: getConfigurationValueMock });
  Object.defineProperty(window, 'kubernetesExec', { value: kubernetesExecMock });
  Object.defineProperty(window, 'kubernetesExecResize', { value: kubernetesExecResizeMock });
  Object.defineProperty(window, 'kubernetesExecSend', { value: vi.fn().mockResolvedValue(undefined) });
});

beforeEach(() => {
  getConfigurationValueMock.mockClear();
  kubernetesExecMock.mockClear();
  kubernetesExecResizeMock.mockClear();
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
  const fitSpy = vi.spyOn(FitAddon.prototype, 'fit').mockReturnValue(undefined);
  kubernetesExecMock.mockResolvedValue(1);
  router.goto('/pods/kubernetes/podName/default/k8s-terminal');

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'containerName' });
  await waitFor(() => expect(kubernetesExecResizeMock).toHaveBeenCalled());

  fitSpy.mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(fitSpy).toHaveBeenCalled();

  renderObject.unmount();
  fitSpy.mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(fitSpy).not.toHaveBeenCalled();

  fitSpy.mockRestore();
});

test('terminal is not set up when destroyed before the configuration is loaded', async () => {
  const fitSpy = vi.spyOn(FitAddon.prototype, 'fit').mockReturnValue(undefined);
  const { promise, resolve } = Promise.withResolvers<number | undefined>();
  getConfigurationValueMock.mockReturnValueOnce(promise).mockReturnValueOnce(promise).mockReturnValueOnce(promise);
  router.goto('/pods/kubernetes/podName/default/k8s-terminal');

  const renderObject = render(KubernetesTerminal, { podName: 'podName', containerName: 'otherContainer' });
  await waitFor(() => expect(getConfigurationValueMock).toHaveBeenCalled());

  expect(() => renderObject.unmount()).not.toThrow();
  resolve(undefined);
  await waitFor(() => expect(getConfigurationValueMock).toHaveBeenCalledTimes(3));

  window.dispatchEvent(new Event('resize'));
  expect(fitSpy).not.toHaveBeenCalled();
  expect(kubernetesExecMock).not.toHaveBeenCalled();
  expect(get(terminalStates).has('podName-otherContainer')).toBeFalsy();

  fitSpy.mockRestore();
});

test('terminal is not set up when destroyed while the exec session is opening', async () => {
  const fitSpy = vi.spyOn(FitAddon.prototype, 'fit').mockReturnValue(undefined);
  const openSpy = vi.spyOn(Terminal.prototype, 'open');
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
  expect(fitSpy).not.toHaveBeenCalled();
  expect(openSpy).not.toHaveBeenCalled();
  expect(kubernetesExecResizeMock).not.toHaveBeenCalled();
  expect(get(terminalStates).has('podName-execContainer')).toBeFalsy();

  fitSpy.mockRestore();
  openSpy.mockRestore();
});
