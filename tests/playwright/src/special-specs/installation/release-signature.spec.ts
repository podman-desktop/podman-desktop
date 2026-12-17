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

import path from 'node:path';

import { test } from '/@/utility/fixtures';
import { getInstallationPaths } from '/@/utility/installation-assets';
import { verifyReleaseSignature } from '/@/utility/release-signature';

test('Release artifact has a valid digital signature', { tag: '@installer-signature' }, async () => {
  test.skip(process.platform !== 'darwin' && process.platform !== 'win32', 'Requires macOS or Windows');

  const productTests = process.env.PRODUCT_TESTS?.toLowerCase();
  const appName =
    productTests === '1' || productTests === 'true' ? 'Red Hat build of Podman Desktop' : 'Podman Desktop';
  const binary = process.env.PODMAN_DESKTOP_BINARY;

  if (process.platform === 'darwin') {
    const target = binary ?? path.join('/Applications', `${appName}.app`);
    const bundle =
      path.extname(target).toLowerCase() === '.app'
        ? target
        : path.dirname(getInstallationPaths(target, process.platform).application);
    await verifyReleaseSignature(bundle);
    return;
  }

  const localAppData = process.env.LOCALAPPDATA;
  const target = binary ?? (localAppData && path.join(localAppData, 'Programs', appName, `${appName}.exe`));
  if (!target) {
    throw new Error('Set PODMAN_DESKTOP_BINARY when LOCALAPPDATA is unavailable');
  }
  await verifyReleaseSignature(target);
});
