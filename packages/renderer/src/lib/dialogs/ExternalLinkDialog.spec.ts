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

import '@testing-library/jest-dom/vitest';

import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import ExternalLinkDialog from './ExternalLinkDialog.svelte';

const url = 'https://catalog.redhat.com/software/containers';

let showLink: (data: { id: number; url: string }) => void;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(window.events.receive).mockImplementation((_channel, callback) => {
    showLink = callback;
    return { dispose: vi.fn() };
  });
  render(ExternalLinkDialog);
});

async function show(link: string, id = 1): Promise<void> {
  showLink({ id, url: link });
  await vi.waitFor(() =>
    expect(screen.getByRole('region', { name: 'Full link' })).toHaveTextContent(new URL(link).href),
  );
}

test('Expect nothing to be displayed until a link is received', () => {
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('Expect the host name and the full link to be displayed', async () => {
  await show(url);

  expect(screen.getByRole('dialog', { name: 'Open External Link?' })).toBeInTheDocument();
  expect(screen.getByText('This link goes to catalog.redhat.com')).toBeInTheDocument();
  const fullLink = screen.getByRole('region', { name: 'Full link' });
  expect(fullLink).toHaveTextContent(url);
  expect(fullLink).toHaveAttribute('tabindex', '0');
});

test('Expect Open not to be the primary button', async () => {
  await show(url);

  const open = screen.getByRole('button', { name: 'Open' });
  expect(open.className).toContain('pd-button-secondary-bg');
  expect(open.className).not.toContain('pd-button-primary-bg');
});

test('Expect Open to confirm the link', async () => {
  await show(url);

  await userEvent.click(screen.getByRole('button', { name: 'Open' }));

  expect(window.sendExternalLinkDialogOnSelect).toHaveBeenCalledWith(1, true);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('Expect Cancel to refuse the link', async () => {
  await show(url);

  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

  expect(window.sendExternalLinkDialogOnSelect).toHaveBeenCalledWith(1, false);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('Expect Escape to refuse the link', async () => {
  await show(url);

  await userEvent.keyboard('{Escape}');

  expect(window.sendExternalLinkDialogOnSelect).toHaveBeenCalledWith(1, false);
});

test('Expect Cancel to be focused and Enter not to open the link', async () => {
  await show(url);

  await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  await userEvent.keyboard('{Enter}');

  expect(window.sendExternalLinkDialogOnSelect).not.toHaveBeenCalled();
});

test('Expect the copy icon to copy the link and keep the dialog open', async () => {
  await show(url);

  await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));

  expect(window.clipboardWriteText).toHaveBeenCalledWith(url);
  expect(window.sendExternalLinkDialogOnSelect).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('Expect the copy icon to copy the displayed link, not the raw one', async () => {
  // the first letter is the Cyrillic "а"
  await show('https://\u0430pple.com');

  await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));

  expect(window.clipboardWriteText).toHaveBeenCalledWith('https://xn--pple-43d.com/');
});

test('Expect the copy icon to confirm the copy for a short time', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    await show(url);
    expect(screen.getByRole('status').textContent).toBe('');

    await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(screen.getByRole('status')).toHaveTextContent('Link copied to clipboard');

    await vi.advanceTimersByTimeAsync(2500);
    expect(screen.getByRole('status').textContent).toBe('');
  } finally {
    vi.useRealTimers();
  }
});

test('Expect no copy confirmation when the link was replaced while copying', async () => {
  const clipboardWrite = Promise.withResolvers<void>();
  vi.mocked(window.clipboardWriteText).mockReturnValue(clipboardWrite.promise);
  await show(url);

  await userEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  await show('https://example.org/', 2);
  clipboardWrite.resolve();
  // let the copy handler run to its end: there is nothing to wait for when it works as expected
  await new Promise(resolve => setTimeout(resolve));

  expect(screen.getByRole('status').textContent).toBe('');
});

test('Expect the copy icon to be at least 24px wide and tall', async () => {
  await show(url);

  expect(screen.getByRole('button', { name: 'Copy link' }).className).toContain('min-h-[28px]');
  expect(screen.getByRole('button', { name: 'Copy link' }).className).toContain('min-w-[28px]');
});

test('Expect the host to be emphasized and the rest of the link dimmed', async () => {
  await show('https://github.com@evil-example.io/podman-desktop/releases?token=abc');

  expect(screen.getByText('evil-example.io', { selector: 'span' })).toHaveClass('font-bold');
  expect(screen.getByText('https://github.com@')).toHaveClass('opacity-80');
  expect(screen.getByText('/podman-desktop/releases?token=abc')).toHaveClass('opacity-80');
  expect(screen.getByRole('region', { name: 'Full link' })).toHaveTextContent(
    'https://github.com@evil-example.io/podman-desktop/releases?token=abc',
  );
});

test('Expect the description of the dialog to contain the host name and the question, not the link', async () => {
  await show(url);

  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveAccessibleDescription(/This link goes to catalog\.redhat\.com/);
  expect(dialog).toHaveAccessibleDescription(/Are you sure you want to open the external website\?/);
  expect(dialog).not.toHaveAccessibleDescription(/software\/containers/);
});

test('Expect the warning to be part of the description', async () => {
  await show('https://github.com@evil.io/');

  expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/contains sign-in information/);
});

describe('scrolling the link', () => {
  function mockScrollSizes(scrollHeight: number): void {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(80);
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('Expect a fade at the bottom of the link while there is more to scroll to', async () => {
    mockScrollSizes(200);
    await show(url);

    await vi.waitFor(() => expect(screen.getByTestId('more-below')).toBeInTheDocument());

    const box = screen.getByRole('region', { name: 'Full link' });
    box.scrollTop = 120;
    await fireEvent.scroll(box);

    expect(screen.queryByTestId('more-below')).not.toBeInTheDocument();
  });

  test('Expect no fade when the whole link is visible', async () => {
    mockScrollSizes(40);
    await show(url);

    expect(screen.getByRole('region', { name: 'Full link' })).toBeInTheDocument();
    expect(screen.queryByTestId('more-below')).not.toBeInTheDocument();
  });
});

test('Expect a warning when the link contains user info', async () => {
  await show('https://github.com@evil.io/');

  expect(screen.getByText('This link goes to evil.io')).toBeInTheDocument();
  expect(screen.getByText(/contains sign-in information/)).toBeInTheDocument();
});

test('Expect no warning when the link has no user info', async () => {
  await show(url);

  expect(screen.queryByText(/contains sign-in information/)).not.toBeInTheDocument();
});

test('Expect a look-alike Unicode host name to be shown as Punycode', async () => {
  // the first letter is the Cyrillic "а"
  await show('https://аpple.com/');

  expect(screen.getByText('This link goes to xn--pple-43d.com')).toBeInTheDocument();
});

test.each(['https://\u0430pple.com/', 'https://www.b\u00fccher.example/'])(
  'Expect the encoded host name of %s to be explained in the description',
  async link => {
    await show(link);

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/shown in its encoded form \(xn--\)/);
  },
);

test.each([url, 'https://example.org/xn--not-a-host'])('Expect no encoding hint for %s', async link => {
  await show(link);

  expect(screen.queryByText(/shown in its encoded form/)).not.toBeInTheDocument();
});

test('Expect no host name headline when the link has no host', async () => {
  await show('file:///etc/passwd');

  expect(screen.queryByText(/This link goes to/)).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Full link' })).toHaveTextContent('file:///etc/passwd');
});

test('Expect focus to go back to Cancel when a new link replaces the one being shown', async () => {
  await show(url);
  await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  await userEvent.tab();
  expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();

  await show('https://example.org/', 2);

  await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
});

test('Expect a new link to refuse the one it replaces', async () => {
  await show(url);
  await show('https://example.org/', 2);

  expect(window.sendExternalLinkDialogOnSelect).toHaveBeenCalledWith(1, false);
  expect(screen.getByRole('region', { name: 'Full link' })).toHaveTextContent('https://example.org/');
});
