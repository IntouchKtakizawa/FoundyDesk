/**
 * A tiny external store for timer widgets. Timers keep running when you switch
 * pages, and only the Timer widget that owns a timer re-renders each second.
 */

export interface TimerState {
  durationSeconds: number;
  remainingSeconds: number;
  running: boolean;
  endAt: number | null;
  completedAt: number | null;
}

type Listener = () => void;

const states = new Map<string, TimerState>();
const listeners = new Map<string, Set<Listener>>();
let intervalId: ReturnType<typeof setInterval> | null = null;

function notify(id: string) {
  const set = listeners.get(id);
  if (!set) return;
  for (const listener of set) listener();
}

function setState(id: string, state: TimerState) {
  states.set(id, state);
  notify(id);
}

function hasRunningTimers(): boolean {
  for (const state of states.values()) if (state.running) return true;
  return false;
}

function stopIntervalIfIdle() {
  if (intervalId !== null && !hasRunningTimers()) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function tick() {
  const now = Date.now();
  for (const [id, state] of states) {
    if (!state.running || state.endAt === null) continue;
    const remaining = Math.max(0, Math.ceil((state.endAt - now) / 1000));
    if (remaining !== state.remainingSeconds || remaining === 0) {
      setState(id, {
        ...state,
        remainingSeconds: remaining,
        running: remaining > 0,
        endAt: remaining > 0 ? state.endAt : null,
        completedAt: remaining === 0 ? now : null,
      });
    }
  }
  stopIntervalIfIdle();
}

function ensureInterval() {
  if (intervalId !== null || typeof window === 'undefined') return;
  intervalId = setInterval(tick, 250);
}

function idle(durationSeconds: number): TimerState {
  return {
    durationSeconds,
    remainingSeconds: durationSeconds,
    running: false,
    endAt: null,
    completedAt: null,
  };
}

function minutesToSeconds(minutes: number): number {
  const safe = Number.isFinite(minutes) ? Math.min(600, Math.max(1, Math.round(minutes))) : 25;
  return safe * 60;
}

export const timerStore = {
  ensure(id: string, defaultMinutes: number): void {
    if (!states.has(id)) states.set(id, idle(minutesToSeconds(defaultMinutes)));
  },

  get(id: string): TimerState | undefined {
    return states.get(id);
  },

  subscribe(id: string, listener: Listener): () => void {
    let set = listeners.get(id);
    if (!set) {
      set = new Set();
      listeners.set(id, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) listeners.delete(id);
    };
  },

  start(id: string, minutes: number): void {
    const seconds = minutesToSeconds(minutes);
    setState(id, {
      durationSeconds: seconds,
      remainingSeconds: seconds,
      running: true,
      endAt: Date.now() + seconds * 1000,
      completedAt: null,
    });
    ensureInterval();
  },

  toggle(id: string, defaultMinutes: number): void {
    const current = states.get(id) ?? idle(minutesToSeconds(defaultMinutes));
    if (current.running && current.endAt !== null) {
      const remaining = Math.max(0, Math.ceil((current.endAt - Date.now()) / 1000));
      setState(id, {
        ...current,
        remainingSeconds: remaining,
        running: false,
        endAt: null,
        completedAt: remaining === 0 ? Date.now() : current.completedAt,
      });
      stopIntervalIfIdle();
      return;
    }
    let remaining = current.remainingSeconds;
    let duration = current.durationSeconds;
    if (remaining <= 0) {
      duration = minutesToSeconds(defaultMinutes);
      remaining = duration;
    }
    setState(id, {
      ...current,
      durationSeconds: duration,
      remainingSeconds: remaining,
      running: true,
      endAt: Date.now() + remaining * 1000,
      completedAt: null,
    });
    ensureInterval();
  },

  reset(id: string, minutes: number): void {
    setState(id, idle(minutesToSeconds(minutes)));
    stopIntervalIfIdle();
  },

  remove(id: string): void {
    if (!states.has(id)) return;
    states.delete(id);
    notify(id);
    stopIntervalIfIdle();
  },

  /** Test helper. */
  resetAll(): void {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    states.clear();
    listeners.clear();
  },
};

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
