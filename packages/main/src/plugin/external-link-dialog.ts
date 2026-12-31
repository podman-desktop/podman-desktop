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
import { ApiSenderType } from '@desktop-framework/api/api-sender';
import { inject, injectable } from 'inversify';

import { IPCHandle } from '/@/plugin/api.js';

/**
 * Asks the user to confirm before an external link is opened.
 */
@injectable()
export class ExternalLinkDialog {
  private lastId = 0;

  private pending = new Map<number, (open: boolean) => void>();

  constructor(
    @inject(IPCHandle)
    private readonly ipcHandle: IPCHandle,
    @inject(ApiSenderType)
    private readonly apiSender: ApiSenderType,
  ) {}

  init(): void {
    this.ipcHandle('externalLinkDialog:onSelect', async (_listener, id: number, open: boolean): Promise<void> => {
      this.onDidSelect(id, open);
    });
  }

  async confirm(url: string): Promise<boolean> {
    const id = ++this.lastId;
    const { promise, resolve } = Promise.withResolvers<boolean>();
    this.pending.set(id, resolve);
    this.apiSender.send('showExternalLinkDialog:open', { id, url });
    return promise;
  }

  onDidSelect(id: number, open: boolean): void {
    this.pending.get(id)?.(open);
    this.pending.delete(id);
  }
}
