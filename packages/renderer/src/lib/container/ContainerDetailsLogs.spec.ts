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
import { Terminal } from '@xterm/xterm';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

import { openLogView } from '/@/lib/terminal/ghostty-log-view';
import { containerLogsClearTimestamps } from '/@/stores/container-logs';

import ContainerDetailsLogs from './ContainerDetailsLogs.svelte';
import type { ContainerInfoUI } from './ContainerInfoUI';

vi.mock(import('@xterm/addon-search'));
vi.mock(import('@xterm/xterm'));
vi.mock(import('/@/lib/terminal/ghostty-log-view'), () => ({ openLogView: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
});

beforeAll(() => {
  Object.defineProperty(global, 'window', {
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      logsContainer: vi.fn(),
      getConfigurationValue: vi.fn(),
      getComputedStyle: vi.fn(),
      dispatchEvent: vi.fn(),
    },
    writable: true,
  });
});

beforeEach(() => {
  vi.resetAllMocks();

  // Mock returned values with fake ones
  const mockComputedStyle: CSSStyleDeclaration = {
    getPropertyValue: vi.fn().mockReturnValue('#ffffff'),
  } as unknown as CSSStyleDeclaration;

  vi.mocked(window.getComputedStyle).mockReturnValue(mockComputedStyle);
  vi.mocked(Terminal.prototype.open).mockImplementation((div: HTMLElement) => {
    // create a dummy div element
    const h = document.createElement('H1');
    const t = document.createTextNode('dummy element');
    h.appendChild(t);
    div.appendChild(h);
  });
});

const container: ContainerInfoUI = {
  id: 'foo',
} as unknown as ContainerInfoUI;

containerLogsClearTimestamps.set({ foo: '2025-07-31T21:10:35.000Z' });

test('Render container logs ', async () => {
  // Mock compose has no containers, so expect No Log to appear
  render(ContainerDetailsLogs, { container });

  // expect a call to logsContainer
  await vi.waitFor(() => {
    expect(window.logsContainer).toHaveBeenCalledWith({
      engineId: container.engineId,
      containerId: container.id,
      callback: expect.any(Function),
      since: '2025-07-31T21:10:35.000Z',
    });
  });
  // now, get the callback of the method
  const params = vi.mocked(window.logsContainer).mock.calls[0][0];
  // call the callback with an empty array
  params.callback('data', 'hello world');

  // expect logs to have been called
  await vi.waitFor(() => {
    expect(Terminal.prototype.write).toHaveBeenCalled();
  });

  // expect the button to clear
  const clearButton = screen.getByRole('button', { name: 'Clear logs' });
  expect(clearButton).toBeInTheDocument();
});

test('log data is written as-is, without stripping a multiplexed header', async () => {
  render(ContainerDetailsLogs, { container });

  await vi.waitFor(() => {
    expect(window.logsContainer).toHaveBeenCalled();
  });
  const params = vi.mocked(window.logsContainer).mock.calls[0][0];

  // wait for the terminal to be bound before pushing data into the callback
  await vi.waitFor(() => {
    expect(Terminal.prototype.open).toHaveBeenCalled();
  });

  // the main process demuxes the stream, so the renderer never receives frame headers.
  // a payload that happens to look like one (0x01 0x00 0x00 0x00 + a big-endian size
  // matching the rest of the line) must not have its first 8 characters cut off.
  const payload = 'abcdefghij';
  const fakeHeader = `\u0001\u0000\u0000\u0000\u0000\u0000\u0000${String.fromCharCode(payload.length)}`;
  params.callback('data', `${fakeHeader}${payload}`);

  await vi.waitFor(() => {
    expect(Terminal.prototype.write).toHaveBeenCalledWith(`${fakeHeader}${payload}\r`);
  });
});

test('opt-in log view ignores stale container callbacks and stops on unmount', async () => {
  vi.stubEnv('VITE_PODMAN_LOG_ENGINE', 'ghostty');
  const view = { write: vi.fn(), clear: vi.fn(), findNext: vi.fn(), findPrevious: vi.fn() };
  vi.mocked(openLogView).mockResolvedValue(view);
  const { rerender, unmount } = render(ContainerDetailsLogs, { container });
  await vi.waitFor(() => expect(window.logsContainer).toHaveBeenCalledTimes(1));
  expect(vi.mocked(openLogView).mock.calls[0][0]).toHaveAttribute('aria-label', 'Container logs');
  const first = vi.mocked(window.logsContainer).mock.calls[0][0];
  first.callback('data', 'first');
  expect(view.write).toHaveBeenCalledWith('first\r');
  expect(Terminal.prototype.open).not.toHaveBeenCalled();

  await rerender({ container: { ...container, id: 'second' } });
  await vi.waitFor(() => expect(window.logsContainer).toHaveBeenCalledTimes(2));
  const second = vi.mocked(window.logsContainer).mock.calls[1][0];
  expect(second.containerId).toBe('second');
  first.callback('data', 'stale');
  second.callback('data', 'current');
  unmount();
  expect(vi.mocked(openLogView).mock.calls[0][1].aborted).toBe(true);
  second.callback('data', 'late');
  expect(view.write.mock.calls).toEqual([['first\r'], ['current\r']]);
});

test('falls back to xterm and subscribes once if the opt-in renderer cannot start', async () => {
  vi.stubEnv('VITE_PODMAN_LOG_ENGINE', 'ghostty');
  vi.mocked(openLogView).mockRejectedValue(new Error('WASM unavailable'));
  render(ContainerDetailsLogs, { container });
  await vi.waitFor(() => expect(window.logsContainer).toHaveBeenCalledTimes(1));
  expect(openLogView).toHaveBeenCalledOnce();
  expect(Terminal.prototype.open).toHaveBeenCalledOnce();
  vi.mocked(window.logsContainer).mock.calls[0][0].callback('data', 'fallback');
  expect(Terminal.prototype.write).toHaveBeenCalledWith('fallback\r');
});
