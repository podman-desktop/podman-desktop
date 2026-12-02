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

import { fireEvent, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  getBackEntries,
  getForwardEntries,
  goBack,
  goForward,
  goToHistoryIndex,
  navigationHistory,
} from '/@/stores/navigation-history.svelte';

import NavigationButtons from './NavigationButtons.svelte';

vi.mock(import('/@/stores/navigation-history.svelte'));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ shouldAdvanceTime: true });

  vi.mocked(window.telemetryTrack).mockResolvedValue(undefined);
  vi.mocked(window.getOsPlatform).mockResolvedValue('linux');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('button states', () => {
  test('back button should be disabled when no history', async () => {
    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });
      expect(backButton).toBeDisabled();
    });
  });

  test('forward button should be disabled when no history', async () => {
    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const forwardButton = await findByRole('button', { name: 'Forward (hold for history)' });
      expect(forwardButton).toBeDisabled();
    });
  });

  test('back button should be enabled when can go back', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 1;

    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });
      expect(backButton).toBeEnabled();
    });
  });

  test('forward button should be enabled when can go forward', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 0;

    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const forwardButton = await findByRole('button', { name: 'Forward (hold for history)' });
      expect(forwardButton).toBeEnabled();
    });
  });
});

describe('tooltips', () => {
  test.each(['Back (hold for history)', 'Forward (hold for history)'])(
    '%s button should show the tooltip on hover instead of a native title',
    async label => {
      navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }, { url: '/pods' }];
      navigationHistory.index = 1;

      const { findByRole } = render(NavigationButtons);

      const button = await findByRole('button', { name: label });
      expect(button).not.toHaveAttribute('title');

      await fireEvent.mouseEnter(button);
      expect(await findByRole('tooltip')).toHaveTextContent(label);
    },
  );
});

describe('click navigation', () => {
  test('clicking back button should call goBack', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 1;

    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });
      await fireEvent.click(backButton);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('clicking forward button should call goForward', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 0;

    const { findByRole } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const forwardButton = await findByRole('button', { name: 'Forward (hold for history)' });
      await fireEvent.click(forwardButton);
      expect(goForward).toHaveBeenCalled();
    });
  });
});

describe('mouse button navigation', () => {
  test('mouse button 3 should trigger goBack', async () => {
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const mouseUpEvent = new MouseEvent('mouseup', { button: 3 });
      window.dispatchEvent(mouseUpEvent);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('mouse button 4 should trigger goForward', async () => {
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const mouseUpEvent = new MouseEvent('mouseup', { button: 4 });
      window.dispatchEvent(mouseUpEvent);
      expect(goForward).toHaveBeenCalled();
    });
  });
});

describe('keyboard navigation - Windows/Linux', () => {
  test('Alt+Left should trigger goBack', async () => {
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('Alt+Right should trigger goForward', async () => {
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        altKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goForward).toHaveBeenCalled();
    });
  });
});

describe('keyboard navigation - macOS', () => {
  test('Cmd+[ should trigger goBack', async () => {
    vi.mocked(window.getOsPlatform).mockResolvedValue('darwin');
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: '[',
        metaKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('Cmd+] should trigger goForward', async () => {
    vi.mocked(window.getOsPlatform).mockResolvedValue('darwin');
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: ']',
        metaKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goForward).toHaveBeenCalled();
    });
  });

  test('Cmd+Left should trigger goBack', async () => {
    vi.mocked(window.getOsPlatform).mockResolvedValue('darwin');
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        metaKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('Cmd+Right should trigger goForward', async () => {
    vi.mocked(window.getOsPlatform).mockResolvedValue('darwin');
    render(NavigationButtons);

    await vi.waitFor(async () => {
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        metaKey: true,
      });
      window.dispatchEvent(keydownEvent);
      expect(goForward).toHaveBeenCalled();
    });
  });
});

describe('trackpad swipe navigation', () => {
  test('swipe right (negative deltaX) should trigger goBack', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 1;

    render(NavigationButtons);

    await vi.waitFor(async () => {
      const wheelEvent = new WheelEvent('wheel', { deltaX: -50, deltaY: 0 });
      window.dispatchEvent(wheelEvent);
      expect(goBack).toHaveBeenCalled();
    });
  });

  test('swipe left (positive deltaX) should trigger goForward', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 0;

    render(NavigationButtons);

    await vi.waitFor(async () => {
      const wheelEvent = new WheelEvent('wheel', { deltaX: 50, deltaY: 0 });
      window.dispatchEvent(wheelEvent);
      expect(goForward).toHaveBeenCalled();
    });
  });

  test('horizontal wheel handled by nested content should not trigger history navigation', async () => {
    navigationHistory.stack = [{ url: '/dashboard' }, { url: '/containers' }];
    navigationHistory.index = 1;

    render(NavigationButtons);

    // Positive control: prove a direct horizontal wheel reaches the global handler.
    await vi.waitFor(() => {
      window.dispatchEvent(new WheelEvent('wheel', { deltaX: -50, deltaY: 0 }));
      expect(goBack).toHaveBeenCalled();
    });

    // Clear invocation history and reset the swipe cooldown to avoid false positives.
    vi.mocked(goBack).mockClear();
    vi.mocked(goForward).mockClear();
    vi.advanceTimersByTime(600);

    const nestedScrollable = document.createElement('div');
    nestedScrollable.addEventListener('wheel', event => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        event.stopPropagation();
      }
    });
    document.body.appendChild(nestedScrollable);

    try {
      const wheelEvent = new WheelEvent('wheel', {
        deltaX: -50,
        deltaY: 0,
        bubbles: true,
        cancelable: true,
      });

      nestedScrollable.dispatchEvent(wheelEvent);

      expect(goBack).not.toHaveBeenCalled();
      expect(goForward).not.toHaveBeenCalled();
    } finally {
      nestedScrollable.remove();
    }
  });
});

describe('long press dropdown', () => {
  test('long press on back button should show dropdown', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }, { url: '/pods' }];
    navigationHistory.index = 2;

    vi.mocked(getBackEntries).mockReturnValue([
      { index: 1, name: 'Images' },
      { index: 0, name: 'Containers' },
    ]);

    const { findByRole, findByTitle } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });

      // Start long press
      await fireEvent.mouseDown(backButton, { button: 0 });

      // Advance timer past long press delay (500ms)
      vi.advanceTimersByTime(600);

      // Dropdown should be visible
      expect(await findByTitle('Images')).toBeInTheDocument();
      expect(await findByTitle('Containers')).toBeInTheDocument();
    });
  });

  test('long press on back button should show dropdown with extension-sourced entries', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/__extension__/my.extension/model-1' }];
    navigationHistory.index = 1;

    vi.mocked(getBackEntries).mockReturnValue([
      { index: 0, name: 'My Extension → Model 1', icon: { iconImage: 'data:image/png;base64,abc' } },
    ]);

    const { findByRole, findByTitle } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });

      // Start long press
      await fireEvent.mouseDown(backButton, { button: 0 });

      // Advance timer past long press delay (500ms)
      vi.advanceTimersByTime(600);

      // Dropdown should show the extension-sourced entry's label
      expect(await findByTitle('My Extension → Model 1')).toBeInTheDocument();
    });
  });

  test('long press on forward button should show dropdown', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }, { url: '/pods' }];
    navigationHistory.index = 0;

    vi.mocked(getForwardEntries).mockReturnValue([
      { index: 1, name: 'Images' },
      { index: 2, name: 'Pods' },
    ]);

    const { findByRole, findByTitle } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const forwardButton = await findByRole('button', { name: 'Forward (hold for history)' });

      // Start long press
      await fireEvent.mouseDown(forwardButton, { button: 0 });

      // Advance timer past long press delay (500ms)
      vi.advanceTimersByTime(600);

      // Dropdown should be visible
      expect(await findByTitle('Images')).toBeInTheDocument();
      expect(await findByTitle('Pods')).toBeInTheDocument();
    });
  });

  test('short click should not show dropdown', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }];
    navigationHistory.index = 1;

    vi.mocked(getBackEntries).mockReturnValue([{ index: 0, name: 'Containers' }]);

    const { findByRole, queryByTitle } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });

      // Short click (mousedown then mouseup before timer)
      await fireEvent.mouseDown(backButton, { button: 0 });
      vi.advanceTimersByTime(100); // Less than 500ms
      await fireEvent.mouseUp(backButton);

      // Dropdown should not be visible
      expect(queryByTitle('Containers')).not.toBeInTheDocument();
    });
  });
});

describe('dropdown item selection', () => {
  test('clicking dropdown item should navigate to that index', async () => {
    navigationHistory.stack = [{ url: '/containers' }, { url: '/images' }, { url: '/pods' }];
    navigationHistory.index = 2;

    vi.mocked(getBackEntries).mockReturnValue([
      { index: 1, name: 'Images' },
      { index: 0, name: 'Containers' },
    ]);

    const { findByRole, findByTitle } = render(NavigationButtons);

    await vi.waitFor(async () => {
      const backButton = await findByRole('button', { name: 'Back (hold for history)' });

      // Long press to show dropdown
      await fireEvent.mouseDown(backButton, { button: 0 });
      vi.advanceTimersByTime(600);

      // Release mouse on dropdown item (simulates long-press selection)
      const containersItem = await findByTitle('Containers');
      await fireEvent.mouseUp(containersItem);

      expect(goToHistoryIndex).toHaveBeenCalledWith(0);
      expect(window.telemetryTrack).toHaveBeenCalledWith('navigation.historySelect', { direction: 'back' });
    });
  });
});
