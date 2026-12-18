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

import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

export async function verifyReleaseSignature(target: string): Promise<void> {
  const artifact = path.resolve(target);
  const info = await stat(artifact);
  if (process.platform === 'darwin') {
    if (!info.isDirectory() || path.extname(artifact).toLowerCase() !== '.app') {
      throw new Error(`Expected a macOS .app bundle: ${artifact}`);
    }
    // Require a Developer ID Application signature on a distributed macOS app.
    const requirement =
      '=anchor apple generic and certificate 1[field.1.2.840.113635.100.6.2.6] exists and certificate leaf[field.1.2.840.113635.100.6.1.13] exists';
    await run('/usr/bin/codesign', [
      '--verify',
      '--deep',
      '--strict',
      '--all-architectures',
      '-R',
      requirement,
      artifact,
    ]);
    return;
  }

  if (process.platform !== 'win32') {
    throw new Error(`Release signature verification requires macOS or Windows, received ${process.platform}`);
  }
  if (!info.isFile() || path.extname(artifact).toLowerCase() !== '.exe') {
    throw new Error(`Expected a Windows .exe: ${artifact}`);
  }
  const script = `
    $ErrorActionPreference = 'Stop'
    $signature = Get-AuthenticodeSignature -LiteralPath $env:RELEASE_SIGNATURE_PATH
    if ($signature.Status -ne 'Valid') {
      throw "Signature verification failed for $env:RELEASE_SIGNATURE_PATH ($($signature.Status))"
    }
  `;
  await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    env: { ...process.env, RELEASE_SIGNATURE_PATH: artifact },
  });
}
