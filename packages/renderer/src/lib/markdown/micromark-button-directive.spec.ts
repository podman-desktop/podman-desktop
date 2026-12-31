/**********************************************************************
 * Copyright (C) 2023 Red Hat, Inc.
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

import { micromark } from 'micromark';
import { directive, directiveHtml } from 'micromark-extension-directive';
import { expect, test } from 'vitest';

import { button } from './micromark-button-directive';

test('renders a hidden 16px spinner beside the Markdown command label', () => {
  const html = micromark(':button[Run]{command=example.run}', {
    extensions: [directive()],
    htmlExtensions: [directiveHtml({ button })],
  });
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const command = doc.querySelector('button[data-command="example.run"]');
  const svg = command?.querySelector('.hidden [role="status"] svg');
  expect(svg?.getAttribute('width')).toBe('16px');
  expect(svg?.querySelectorAll('line')).toHaveLength(8);
  expect(command?.textContent).toBe('Run');
});
