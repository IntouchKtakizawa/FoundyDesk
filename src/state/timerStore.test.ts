import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatTimer, timerStore } from './timerStore';

describe('timerStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    timerStore.resetAll();
  });

  afterEach(() => {
    timerStore.resetAll();
  });

  it('formats mm:ss with zero padding', () => {
    expect(formatTimer(0)).toBe('00:00');
    expect(formatTimer(59)).toBe('00:59');
    expect(formatTimer(1500)).toBe('25:00');
    expect(formatTimer(-20)).toBe('00:00');
  });

  it('creates an idle timer from the default minutes only once', () => {
    timerStore.ensure('t1', 25);
    expect(timerStore.get('t1')).toMatchObject({ remainingSeconds: 1500, durationSeconds: 1500, running: false });
    timerStore.ensure('t1', 5);
    expect(timerStore.get('t1')?.durationSeconds).toBe(1500);
  });

  it('counts down while running and notifies subscribers', () => {
    const listener = vi.fn();
    const unsubscribe = timerStore.subscribe('t1', listener);
    timerStore.start('t1', 1);
    expect(timerStore.get('t1')).toMatchObject({ remainingSeconds: 60, running: true });

    vi.advanceTimersByTime(10_000);
    expect(timerStore.get('t1')).toMatchObject({ remainingSeconds: 50, running: true });
    expect(listener).toHaveBeenCalled();

    unsubscribe();
    listener.mockClear();
    vi.advanceTimersByTime(1_000);
    expect(listener).not.toHaveBeenCalled();
  });

  it('finishes at zero and records a completion time', () => {
    timerStore.start('t1', 1);
    vi.advanceTimersByTime(61_000);
    const state = timerStore.get('t1');
    expect(state).toMatchObject({ remainingSeconds: 0, running: false, endAt: null });
    expect(state?.completedAt).toBeTypeOf('number');
  });

  it('pauses, resumes, resets, and removes timers', () => {
    timerStore.start('t1', 2);
    vi.advanceTimersByTime(30_000);
    timerStore.toggle('t1', 2);
    expect(timerStore.get('t1')).toMatchObject({ running: false, remainingSeconds: 90 });

    vi.advanceTimersByTime(60_000);
    expect(timerStore.get('t1')?.remainingSeconds).toBe(90);

    timerStore.toggle('t1', 2);
    expect(timerStore.get('t1')?.running).toBe(true);
    vi.advanceTimersByTime(5_000);
    expect(timerStore.get('t1')?.remainingSeconds).toBe(85);

    timerStore.reset('t1', 2);
    expect(timerStore.get('t1')).toMatchObject({ running: false, remainingSeconds: 120, completedAt: null });

    timerStore.remove('t1');
    expect(timerStore.get('t1')).toBeUndefined();
  });

  it('clamps nonsensical minute values', () => {
    timerStore.start('t1', 0);
    expect(timerStore.get('t1')?.durationSeconds).toBe(60);
    timerStore.start('t2', 9999);
    expect(timerStore.get('t2')?.durationSeconds).toBe(600 * 60);
  });
});
