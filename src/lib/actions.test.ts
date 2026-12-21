import { afterEach, describe, expect, it, vi } from 'vitest';
import { executeAction, openSafeUrl, type ActionRuntime } from './actions';
import type { DashboardPage } from '../types/workspace';

function makeRuntime(overrides: Partial<ActionRuntime> = {}): ActionRuntime {
  return {
    pages: [
      { id: 'page-one', name: 'Home', icon: { type: 'lucide', name: 'House' }, background: null, elements: [] },
      { id: 'page-two', name: 'Work', icon: { type: 'lucide', name: 'Briefcase' }, background: null, elements: [] },
    ] as DashboardPage[],
    appUrls: {},
    openPage: vi.fn(),
    openPanel: vi.fn(),
    startTimer: vi.fn(() => 'Timer started · 5 min'),
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('openSafeUrl', () => {
  it('opens safe links in a new tab with noopener,noreferrer', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    expect(openSafeUrl('example.com', 'new')).toBe(true);
    expect(open).toHaveBeenCalledWith('https://example.com/', '_blank', 'noopener,noreferrer');
  });

  it('refuses to open dangerous URLs', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    expect(openSafeUrl('javascript:alert(1)', 'new')).toBe(false);
    expect(openSafeUrl('data:text/html,<script>alert(1)</script>', 'new')).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});

describe('executeAction', () => {
  it('opens valid websites', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const outcome = await executeAction({ type: 'open-url', url: 'https://github.com/DevFoundy', target: 'new' }, makeRuntime());
    expect(outcome).toEqual({ ok: true });
    expect(open).toHaveBeenCalledWith('https://github.com/DevFoundy', '_blank', 'noopener,noreferrer');
  });

  it('reports invalid or dangerous website URLs without opening anything', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'not a url', '']) {
      const outcome = await executeAction({ type: 'open-url', url, target: 'new' }, makeRuntime());
      expect(outcome.ok).toBe(false);
    }
    expect(open).not.toHaveBeenCalled();
  });

  it('navigates to an existing page and fails cleanly for a missing one', async () => {
    const runtime = makeRuntime();
    expect(await executeAction({ type: 'open-page', pageId: 'page-two' }, runtime)).toEqual({ ok: true, message: 'Opened Work' });
    expect(runtime.openPage).toHaveBeenCalledWith('page-two');

    const missing = await executeAction({ type: 'open-page', pageId: 'gone' }, runtime);
    expect(missing.ok).toBe(false);
    expect(runtime.openPage).toHaveBeenCalledTimes(1);
  });

  it('launches a DevFoundy app only when a destination URL is configured', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);

    const unconfigured = makeRuntime();
    const needsUrl = await executeAction({ type: 'launch-app', appId: 'foundytask' }, unconfigured);
    expect(needsUrl.ok).toBe(false);
    expect(unconfigured.openPanel).toHaveBeenCalledWith('apps');
    expect(open).not.toHaveBeenCalled();

    const configured = makeRuntime({ appUrls: { foundytask: 'https://tasks.example.test/' } });
    const launched = await executeAction({ type: 'launch-app', appId: 'foundytask' }, configured);
    expect(launched.ok).toBe(true);
    expect(open).toHaveBeenCalledWith('https://tasks.example.test/', '_blank', 'noopener,noreferrer');
  });

  it('rejects a configured app URL that is not http(s)', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const runtime = makeRuntime({ appUrls: { foundytask: 'javascript:alert(1)' } });
    const outcome = await executeAction({ type: 'launch-app', appId: 'foundytask' }, runtime);
    expect(outcome.ok).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });

  it('rejects unknown app ids', async () => {
    const outcome = await executeAction({ type: 'launch-app', appId: 'not-an-app' }, makeRuntime());
    expect(outcome.ok).toBe(false);
  });

  it('copies text to the clipboard and uses the custom success message', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const outcome = await executeAction(
      { type: 'copy-text', text: 'hello@example.com', successMessage: 'Email copied' },
      makeRuntime(),
    );
    expect(writeText).toHaveBeenCalledWith('hello@example.com');
    expect(outcome).toEqual({ ok: true, message: 'Email copied' });
  });

  it('explains when there is nothing to copy', async () => {
    const outcome = await executeAction({ type: 'copy-text', text: '' }, makeRuntime());
    expect(outcome.ok).toBe(false);
  });

  it('starts timers and opens panels through the runtime', async () => {
    const runtime = makeRuntime();
    expect(await executeAction({ type: 'start-timer', minutes: 5 }, runtime)).toEqual({ ok: true, message: 'Timer started · 5 min' });
    expect(runtime.startTimer).toHaveBeenCalledWith(5, undefined);

    expect(await executeAction({ type: 'open-panel', panel: 'shortcuts' }, runtime)).toEqual({ ok: true });
    expect(runtime.openPanel).toHaveBeenCalledWith('shortcuts');
  });
});
