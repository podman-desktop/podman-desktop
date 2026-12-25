/**********************************************************************
 * Copyright (C) 2026 Goga Koreli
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

import type { Terminal } from '@gkoreli/ghostty-vt-js';

export interface LogControls {
  write(data: string): void;
  clear(): void;
  findNext(text: string): boolean;
  findPrevious(text: string): boolean;
}

export function logControls(
  terminal: Pick<Terminal, 'element' | 'write' | 'reset' | 'findNext' | 'findPrevious'>,
): LogControls {
  const host = terminal.element;
  const visibility = host?.style.visibility ?? '';
  let pendingResets = 0;

  return {
    write(data: string): void {
      terminal.write(data);
    },
    clear(): void {
      // Pending output can span several frames. Keep the old container hidden and
      // unsearchable until the last queued reset has cleared both screens.
      pendingResets++;
      if (host) host.style.visibility = 'hidden';
      terminal.reset();
      terminal.write('\x1b[?25l', () => {
        pendingResets--;
        if (host && pendingResets === 0) host.style.visibility = visibility;
      });
    },
    // The down arrow goes toward newer lines. Ghostty calls this direction "previous".
    findNext(text: string): boolean {
      return pendingResets === 0 && terminal.findPrevious(text);
    },
    findPrevious(text: string): boolean {
      return pendingResets === 0 && terminal.findNext(text);
    },
  };
}
