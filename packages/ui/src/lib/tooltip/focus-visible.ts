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

/**
 * Whether keyboard focus is on `el` or one of its descendants.
 *
 * Focus from a mouse click does not match `:focus-visible`, so a clicked button is not reported.
 */
export function hasVisibleFocus(el: HTMLElement): boolean {
  const focused = document.activeElement;
  return focused instanceof HTMLElement && el.contains(focused) && focused.matches(':focus-visible');
}
