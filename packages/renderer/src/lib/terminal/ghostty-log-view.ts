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

import { TerminalSettings } from '@desktop-framework/api/terminal';
import { init, setGhosttyWasmUrl, Terminal } from '@gkoreli/ghostty-vt-js/browser-terminal';
import wasmUrl from '@gkoreli/ghostty-vt-js/wasm?url';

import { type LogControls, logControls } from './ghostty-log-controls';
import { getTerminalTheme } from './terminal-theme';

let ready: Promise<void> | undefined;

function loadEngine(): Promise<void> {
  setGhosttyWasmUrl(wasmUrl);
  ready ??= init().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function openLogView(host: HTMLElement, signal: AbortSignal): Promise<LogControls | undefined> {
  const read = (setting: string): Promise<number | undefined> =>
    window.getConfigurationValue<number>(`${TerminalSettings.SectionName}.${setting}`);
  const [fontSize, lineHeight, scrollback] = await Promise.all([
    read(TerminalSettings.FontSize),
    read(TerminalSettings.LineHeight),
    read(TerminalSettings.Scrollback),
    loadEngine(),
  ]);
  if (signal.aborted) return;

  const terminal = new Terminal({
    fontSize,
    lineHeight,
    scrollback,
    theme: getTerminalTheme(),
    convertEol: true,
    disableStdin: true,
    deferQueries: true,
    linkSchemes: [],
    focusReport: false,
    padding: 0,
  });
  try {
    terminal.open(host);
    terminal.applyGeometry(terminal.proposal);
    terminal.onProposal(size => terminal.applyGeometry(size));
    terminal.write('\x1b[?25l');
    signal.addEventListener('abort', () => terminal.dispose(), { once: true });
    return logControls(terminal);
  } catch (error: unknown) {
    terminal.dispose();
    throw error;
  }
}
