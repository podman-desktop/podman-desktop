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

import { describe, expect, test } from 'vitest';

import { parseExternalLink } from './external-link';

describe('parseExternalLink', () => {
  test('splits the URL around the host name', () => {
    expect(parseExternalLink('https://catalog.redhat.com:8443/software?id=1#top')).toEqual({
      hostname: 'catalog.redhat.com',
      beforeHost: 'https://',
      afterHost: ':8443/software?id=1#top',
      hasUserInfo: false,
    });
  });

  test.each([
    { url: 'https://github.com@evil.io/path', beforeHost: 'https://github.com@' },
    { url: 'https://user:secret@evil.io/path', beforeHost: 'https://user:secret@' },
    { url: 'https://:secret@evil.io/path', beforeHost: 'https://:secret@' },
  ])('reports the user info of $url and keeps the real host', ({ url, beforeHost }) => {
    expect(parseExternalLink(url)).toEqual({ hostname: 'evil.io', beforeHost, afterHost: '/path', hasUserInfo: true });
  });

  test('shows a look-alike Unicode host name as Punycode', () => {
    // the first letter is the Cyrillic "а"
    const link = parseExternalLink('https://аpple.com/');

    expect(link.hostname).toBe('xn--pple-43d.com');
  });

  test.each(['file:///etc/passwd', 'mailto:someone@example.com'])('returns no host name for %s', url => {
    expect(parseExternalLink(url)).toEqual({ hostname: '', beforeHost: url, afterHost: '', hasUserInfo: false });
  });

  test('returns the input unchanged when it is not a valid URL', () => {
    expect(parseExternalLink('not a url')).toEqual({
      hostname: '',
      beforeHost: 'not a url',
      afterHost: '',
      hasUserInfo: false,
    });
  });
});
