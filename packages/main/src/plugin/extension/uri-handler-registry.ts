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

import type { UriHandler } from '@desktop-framework/extension-api';
import { injectable } from 'inversify';

import { Disposable } from '/@/plugin/types/disposable.js';

@injectable()
export class UriHandlerRegistry {
  private uriHandlers = new Map<string, UriHandler>();

  registerUriHandler(extensionId: string, handler: UriHandler): Disposable {
    if (this.uriHandlers.has(extensionId)) {
      throw new Error(`A URI handler for extension '${extensionId}' is already registered.`);
    }
    this.uriHandlers.set(extensionId, handler);
    return Disposable.create(() => {
      this.uriHandlers.delete(extensionId);
    });
  }

  getUriHandler(extensionId: string): UriHandler | undefined {
    return this.uriHandlers.get(extensionId);
  }
}
