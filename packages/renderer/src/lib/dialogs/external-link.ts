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

export interface ExternalLink {
  // empty when the URL has no host, for example `mailto:` or `file:///`
  hostname: string;
  beforeHost: string;
  afterHost: string;
  hasUserInfo: boolean;
}

/**
 * Splits a URL around its host name, so that the host can be emphasized.
 * The parts come from the normalized URL, where look-alike Unicode host names show up as Punycode.
 */
export function parseExternalLink(url: string): ExternalLink {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { hostname: '', beforeHost: url, afterHost: '', hasUserInfo: false };
  }

  const { href, hostname, protocol, username, password } = parsed;
  const hasUserInfo = !!username || !!password;
  if (!hostname) {
    return { hostname: '', beforeHost: href, afterHost: '', hasUserInfo };
  }

  const passwordPart = password ? `:${password}` : '';
  const userInfo = hasUserInfo ? `${username}${passwordPart}@` : '';
  const beforeHost = `${protocol}//${userInfo}`;
  return { hostname, beforeHost, afterHost: href.slice(beforeHost.length + hostname.length), hasUserInfo };
}
