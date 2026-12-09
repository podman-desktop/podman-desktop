/**********************************************************************
 * Copyright (C) 2024 Red Hat, Inc.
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
type ConfirmationVariant = 'default' | 'delete';

export interface ConfirmationOptions {
  variant?: ConfirmationVariant;
  title: string;
  buttonLabel?: string;
  /**
   * Called if the confirmation dialog itself fails (the action is never run in that case).
   * Defaults to logging the error to the console.
   */
  onError?: (err: unknown) => unknown;
}

/**
 * Utility method to create a confirmation dialog for a given action.
 * The action is only run when the user explicitly confirms. If the dialog
 * fails, the action is NOT run and the error is passed to `options.onError`
 * (logged to the console by default).
 *
 * @param func the function to call on confirmation
 * @param action the action label to use
 * @param options the options to use for the confirmation dialog
 */
export function withConfirmation(func: () => unknown, action: string, options: ConfirmationOptions): void {
  const isDelete = options.variant === 'delete';
  const activationButton = isDelete ? 'Delete' : (options.buttonLabel ?? 'Continue');
  const title = options.title;
  const onError =
    options.onError ??
    ((err: unknown): void => console.error(`Confirmation dialog failed, not able to ${action}`, err));
  window
    .showMessageBox({
      title,
      message: 'Are you sure you want to ' + action + '?',
      buttons: [activationButton, 'Cancel'],
      type: isDelete ? 'danger' : 'question',
    })
    .then(
      result => {
        if (result?.response === activationButton) {
          func();
        }
      },
      // second argument of then(): only handles a dialog failure, never an error thrown by func
      (err: unknown) => onError(err),
    );
}
