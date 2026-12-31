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
import { isIP } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';

import * as extensionApi from '@podman-desktop/api';

export class SshHostKeyVerifier {
  async verify(host: string, port: number, key: Buffer): Promise<void> {
    const hostname = host.replace(/^\[|\]$/g, '').toLowerCase();
    if (hostname === 'localhost' || hostname === '::1' || (isIP(hostname) === 4 && hostname.startsWith('127.'))) {
      return;
    }

    const hostAddress = !port || port === 22 ? hostname : `[${hostname}]:${port}`;
    const knownHostsPath = join(homedir(), '.ssh', 'known_hosts');
    const entries = await this.findKnownHostEntries(hostAddress, knownHostsPath);
    const encodedKey = key.toString('base64');

    let known = false;
    let trusted = false;
    for (const line of entries.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }
      const fields = trimmed.split(/\s+/);
      const marker = fields[0]?.startsWith('@') ? fields.shift() : undefined;
      const sameKey = fields[2] === encodedKey;
      if (marker === '@revoked') {
        if (sameKey) {
          throw new Error(`SSH host key for ${hostAddress} is revoked in ${knownHostsPath}`);
        }
      } else if (!marker) {
        known = true;
        trusted ||= sameKey;
      }
    }

    if (known && !trusted) {
      throw new Error(`SSH host key for ${hostAddress} has changed. Check ${knownHostsPath} before reconnecting.`);
    }
  }

  protected async findKnownHostEntries(hostAddress: string, knownHostsPath: string): Promise<string> {
    try {
      await access(knownHostsPath);
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return '';
      }
      throw error;
    }

    try {
      const result = await extensionApi.process.exec('ssh-keygen', ['-F', hostAddress, '-f', knownHostsPath]);
      return result.stdout;
    } catch (error) {
      // ssh-keygen -F exits with 1 when the host is not present.
      if (typeof error === 'object' && error !== null && 'exitCode' in error && error.exitCode === 1) {
        return '';
      }
      throw error;
    }
  }
}
