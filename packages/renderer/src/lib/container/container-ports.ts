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

import type { Port } from '@desktop-framework/extension-api';

export function isPortPublished(port: Port): boolean {
  return (port.PublicPort ?? 0) > 0;
}

export function formatContainerPort(port: Port): string {
  if (!port.PrivatePort) {
    return '';
  }
  return port.Type ? `${port.PrivatePort}/${port.Type}` : `${port.PrivatePort}`;
}

// Compact one-line representation, e.g. "8080 -> 80/tcp" or "443/tcp".
export function formatPort(port: Port): string {
  const containerPort = formatContainerPort(port);
  if (isPortPublished(port)) {
    return containerPort ? `${port.PublicPort} -> ${containerPort}` : `${port.PublicPort}`;
  }
  return containerPort;
}

export function getPortKey(port: Port, index: number): string {
  return `${port.IP ?? ''}-${port.PublicPort ?? 0}-${port.PrivatePort ?? 0}-${port.Type ?? ''}-${index}`;
}
