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
import { homedir } from 'node:os';
import { join } from 'node:path';

import * as extensionApi from '@podman-desktop/api';
import { generatePrivateKey } from 'sshpk';
import { beforeEach, expect, test, vi } from 'vitest';

import { SshHostKeyVerifier } from './ssh-known-hosts';

vi.mock(import('node:fs/promises'));
vi.mock(import('node:os'));

let publicKey: string;
let key: Buffer;
let otherPublicKey: string;

const home = join('test', 'home');
const knownHostsPath = join(home, '.ssh', 'known_hosts');

function mockSshKeygen(stdout: string): void {
  vi.mocked(extensionApi.process.exec).mockResolvedValue({ command: 'ssh-keygen', stdout, stderr: '' });
}

function sshKeygenError(exitCode: number): extensionApi.RunError {
  return {
    name: 'RunError',
    message: `ssh-keygen exited with ${exitCode}`,
    exitCode,
    command: 'ssh-keygen',
    stdout: '',
    stderr: '',
    cancelled: false,
    killed: false,
  };
}

let verifier: SshHostKeyVerifier;

beforeEach(() => {
  vi.resetAllMocks();
  publicKey = generatePrivateKey('ed25519').toPublic().toString('ssh');
  key = Buffer.from(publicKey.split(' ')[1], 'base64');
  otherPublicKey = generatePrivateKey('ed25519').toPublic().toString('ssh');
  verifier = new SshHostKeyVerifier();
  vi.mocked(homedir).mockReturnValue(home);
  vi.mocked(access).mockResolvedValue(undefined);
  vi.mocked(extensionApi.process.exec).mockRejectedValue(sshKeygenError(1));
});

test.each([
  ['server.example', 22, 'server.example'],
  ['server.example', 2222, '[server.example]:2222'],
  ['server.example', Number.NaN, 'server.example'],
  ['2001:db8::1', 22, '2001:db8::1'],
  ['[2001:db8::1]', 2222, '[2001:db8::1]:2222'],
  ['SERVER.EXAMPLE', 22, 'server.example'],
])('looks up %s on port %s with ssh-keygen', async (host, port, address) => {
  mockSshKeygen(`# Host ${address} found: line 1 \r\n${address} ${publicKey}\r\n`);

  await expect(verifier.verify(host, port, key)).resolves.toBeUndefined();

  expect(extensionApi.process.exec).toHaveBeenCalledWith('ssh-keygen', ['-F', address, '-f', knownHostsPath]);
});

test('accepts a matching hashed entry returned by ssh-keygen', async () => {
  mockSshKeygen(`# Host server.example found: line 1 \n|1|salt|hash ${publicKey}\n`);

  await expect(verifier.verify('server.example', 22, key)).resolves.toBeUndefined();
});

test('rejects a changed key', async () => {
  mockSshKeygen(`# Host server.example found: line 1 \nserver.example ${otherPublicKey}\n`);

  await expect(verifier.verify('server.example', 22, key)).rejects.toThrow('has changed');
});

test('accepts any matching key when a host has multiple entries', async () => {
  mockSshKeygen(`server.example ${otherPublicKey}\nserver.example ${publicKey}\nserver.example ${otherPublicKey}`);

  await expect(verifier.verify('server.example', 22, key)).resolves.toBeUndefined();
});

test('rejects a revoked key even when a trusted entry also matches', async () => {
  mockSshKeygen(`server.example ${publicKey}\n# Host server.example found: line 2 REVOKED\n@revoked * ${publicKey}`);

  await expect(verifier.verify('server.example', 22, key)).rejects.toThrow('is revoked');
});

test.each([
  ['the host is not found', undefined],
  ['only a certificate authority matches', '@cert-authority *.example OTHER_KEY'],
  ['only a different key is revoked', '@revoked * OTHER_KEY'],
])('accepts the key when %s', async (_name, stdout) => {
  if (stdout) {
    mockSshKeygen(stdout.replace('OTHER_KEY', otherPublicKey));
  }

  await expect(verifier.verify('server.example', 22, key)).resolves.toBeUndefined();
});

test('accepts the key without running ssh-keygen when known_hosts does not exist', async () => {
  vi.mocked(access).mockRejectedValue(Object.assign(new Error('not found'), { code: 'ENOENT' }));

  await expect(verifier.verify('server.example', 2222, key)).resolves.toBeUndefined();
  expect(extensionApi.process.exec).not.toHaveBeenCalled();
});

test('rejects the connection when known_hosts cannot be accessed', async () => {
  const error = Object.assign(new Error('permission denied'), { code: 'EACCES' });
  vi.mocked(access).mockRejectedValue(error);

  await expect(verifier.verify('server.example', 22, key)).rejects.toBe(error);
  expect(extensionApi.process.exec).not.toHaveBeenCalled();
});

test.each([
  ['ssh-keygen fails', sshKeygenError(255)],
  ['ssh-keygen is unavailable', Object.assign(new Error('spawn ssh-keygen ENOENT'), { code: 'ENOENT' })],
])('rejects the connection when %s', async (_name, error) => {
  vi.mocked(extensionApi.process.exec).mockRejectedValue(error);

  await expect(verifier.verify('server.example', 22, key)).rejects.toBe(error);
});

test.each(['localhost', 'LOCALHOST', '127.0.0.1', '127.0.0.2', '::1', '[::1]'])(
  'does not check known_hosts for local host %s',
  async host => {
    await verifier.verify(host, 2222, key);

    expect(access).not.toHaveBeenCalled();
    expect(extensionApi.process.exec).not.toHaveBeenCalled();
  },
);

test.each(['localhost.example', '127.0.0.1.example'])('does not exempt remote host %s', async host => {
  mockSshKeygen(`${host} ${otherPublicKey}`);

  await expect(verifier.verify(host, 22, key)).rejects.toThrow('has changed');
});
