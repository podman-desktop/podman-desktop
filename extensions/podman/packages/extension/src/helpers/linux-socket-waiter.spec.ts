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

import { access } from 'node:fs/promises';

import type { Configuration, TelemetryLogger } from '@podman-desktop/api';
import { configuration } from '@podman-desktop/api';
import { Container } from 'inversify';
import { beforeEach, expect, test, vi } from 'vitest';

import { TelemetryLoggerSymbol } from '/@/inject/symbols';

import { LinuxSocketWaiter } from './linux-socket-waiter';

vi.mock(import('node:fs/promises'));
vi.mock(import('@podman-desktop/api'));

const SOCKET_PATH = '/run/user/1000/podman/podman.sock';

const telemetryLoggerMock: TelemetryLogger = {
  onDidChangeEnableStates: vi.fn(),
  isUsageEnabled: true,
  isErrorsEnabled: true,
  logError: vi.fn(),
  logUsage: vi.fn(),
  dispose: vi.fn(),
};

const config: Configuration = {
  get: vi.fn(),
  has: vi.fn(),
  update: vi.fn(),
};

let linuxSocketWaiter: LinuxSocketWaiter;

beforeEach(async () => {
  vi.resetAllMocks();
  vi.useFakeTimers();
  console.error = vi.fn();
  console.warn = vi.fn();
  vi.mocked(configuration.getConfiguration).mockReturnValue(config);
  // simulate an unset setting: get() returns the default value passed by the waiter, which is what the tests check
  vi.mocked(config.get).mockImplementation((_section: string, defaultValue?: unknown) => defaultValue);

  const container = new Container();
  container.bind(TelemetryLoggerSymbol).toConstantValue(telemetryLoggerMock);
  container.bind(LinuxSocketWaiter).toSelf();
  linuxSocketWaiter = await container.getAsync(LinuxSocketWaiter);
});

test('returns true without waiting when the socket already exists', async () => {
  vi.mocked(access).mockResolvedValue(undefined);

  await expect(linuxSocketWaiter.waitForSocket(SOCKET_PATH)).resolves.toBe(true);

  expect(access).toHaveBeenCalledOnce();
  expect(access).toHaveBeenCalledWith(SOCKET_PATH);
});

test('returns true when the socket appears before the timeout', async () => {
  vi.mocked(access)
    .mockRejectedValueOnce(new Error('ENOENT'))
    .mockRejectedValueOnce(new Error('ENOENT'))
    .mockResolvedValue(undefined);

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(200);

  await expect(promise).resolves.toBe(true);
  expect(access).toHaveBeenCalledTimes(3);
  expect(console.error).not.toHaveBeenCalled();
});

test('returns false and logs an error when the socket does not appear after 5s', async () => {
  vi.mocked(access).mockRejectedValue(new Error('ENOENT'));

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(5_000);

  await expect(promise).resolves.toBe(false);
  expect(access).toHaveBeenCalledTimes(50);
  expect(configuration.getConfiguration).toHaveBeenCalledWith('podman');
  expect(config.get).toHaveBeenCalledWith('linux.socketWaitTimeout', 5);
  expect(console.error).toHaveBeenCalledWith(
    'Podman extension:',
    `Could not find the socket at ${SOCKET_PATH} after 5s (setting podman.linux.socketWaitTimeout). The command podman system service --time=0 did not work to start the podman socket.`,
  );
});

test('waits for the timeout set in podman.linux.socketWaitTimeout', async () => {
  vi.mocked(config.get).mockReturnValue(30);
  vi.mocked(access).mockRejectedValue(new Error('ENOENT'));

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(30_000);

  await expect(promise).resolves.toBe(false);
  expect(access).toHaveBeenCalledTimes(300);
  expect(console.warn).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith('Podman extension:', expect.stringContaining('after 30s'));
});

test.each([0, -1, Number.NaN])('falls back to 5s when podman.linux.socketWaitTimeout is %s', async value => {
  vi.mocked(config.get).mockReturnValue(value);
  vi.mocked(access).mockRejectedValue(new Error('ENOENT'));

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(5_000);

  await expect(promise).resolves.toBe(false);
  expect(access).toHaveBeenCalledTimes(50);
  expect(console.warn).toHaveBeenCalledWith(
    'Podman extension:',
    `Ignoring invalid value ${String(value)} for podman.linux.socketWaitTimeout, using 5s.`,
  );
});

test('reports the wait duration to telemetry when the socket is found', async () => {
  vi.mocked(access)
    .mockRejectedValueOnce(new Error('ENOENT'))
    .mockRejectedValueOnce(new Error('ENOENT'))
    .mockResolvedValue(undefined);

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(200);
  await promise;

  expect(telemetryLoggerMock.logUsage).toHaveBeenCalledOnce();
  expect(telemetryLoggerMock.logUsage).toHaveBeenCalledWith('podman.linux.socketWait', {
    found: true,
    durationMs: 200,
  });
});

test('reports the wait duration to telemetry when the socket is not found', async () => {
  vi.mocked(access).mockRejectedValue(new Error('ENOENT'));

  const promise = linuxSocketWaiter.waitForSocket(SOCKET_PATH);
  await vi.advanceTimersByTimeAsync(5_000);
  await promise;

  expect(telemetryLoggerMock.logUsage).toHaveBeenCalledOnce();
  expect(telemetryLoggerMock.logUsage).toHaveBeenCalledWith('podman.linux.socketWait', {
    found: false,
    durationMs: 5_000,
  });
});
