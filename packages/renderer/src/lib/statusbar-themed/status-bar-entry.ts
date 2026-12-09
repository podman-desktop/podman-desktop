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

import type { StatusBarEntry } from '@desktop-framework/api';

/**
 * View model wrapping a raw status bar entry with the logic needed to
 * render and interact with it.
 */
export class StatusBarEntryViewModel {
  constructor(readonly entry: StatusBarEntry) {}

  tooltipText(): string {
    return this.entry.tooltip ?? '';
  }

  accessibleName(): string | undefined {
    // an entry without text is icon-only: use its tooltip so the button keeps an accessible name
    if (this.entry.text?.trim()) {
      return this.entry.text;
    }
    return this.tooltipText() || undefined;
  }

  enabledOpacity(): string {
    return this.entry.enabled ? 'opacity-100' : 'opacity-25';
  }

  hasCommand(): boolean {
    return this.entry.enabled && typeof this.entry.command === 'string';
  }

  hoverClasses(): string {
    return this.hasCommand() ? 'hover:bg-[var(--pd-statusbar-hover-bg)] hover:cursor-pointer' : '';
  }

  iconClass(): string | undefined {
    let iconClass = undefined;
    if (
      this.entry.enabled &&
      this.entry.activeIconClass !== undefined &&
      this.entry.activeIconClass.trim().length !== 0
    ) {
      iconClass = this.entry.activeIconClass;
    } else if (
      !this.entry.enabled &&
      this.entry.inactiveIconClass !== undefined &&
      this.entry.inactiveIconClass.trim().length !== 0
    ) {
      iconClass = this.entry.inactiveIconClass;
    }
    // handle ${} in icon class
    // and interpret the value and replace with the class-name
    if (iconClass !== undefined) {
      const match = iconClass.match(/\$\{(.*)\}/);
      if (match?.length === 2) {
        const className = match[1];
        iconClass = iconClass.replace(match[0], `podman-desktop-icon-${className}`);
      } else if (iconClass.endsWith('~spin')) {
        // check if the iconClass ends with ~spin
        // and then remove the ~spin suffix and use animate-spin
        iconClass = iconClass.replace('~spin', ' animate-spin');
      }
    }
    return iconClass;
  }

  async executeCommand(): Promise<void> {
    if (typeof this.entry.command === 'undefined') {
      return;
    }
    const command = this.entry.command;
    const commandArgs = this.entry.commandArgs;

    // convert args to a plain object and not as proxy of arguments
    const noProxyCommandArgs = commandArgs ? JSON.parse(JSON.stringify(commandArgs)) : undefined;
    await window.executeStatusBarEntryCommand(command, noProxyCommandArgs);
  }
}
