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

import type { StatusBarEntry, StatusBarEntryDescriptor } from '@desktop-framework/api';

/**
 * Splits the raw status bar descriptors into the left and right sections, sorted by priority.
 */
export class StatusBarEntries {
  readonly left: StatusBarEntry[];
  readonly right: StatusBarEntry[];

  constructor(descriptors: StatusBarEntryDescriptor[]) {
    this.left = this.section(descriptors, true);
    this.right = this.section(descriptors, false);
  }

  private section(descriptors: StatusBarEntryDescriptor[], alignLeft: boolean): StatusBarEntry[] {
    return descriptors
      .filter(descriptor => descriptor.alignLeft === alignLeft)
      .toSorted((d1, d2) => d1.priority - d2.priority)
      .map(descriptor => descriptor.entry);
  }
}
