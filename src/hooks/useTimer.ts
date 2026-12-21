import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { timerStore, type TimerState } from '../state/timerStore';

export interface TimerController extends TimerState {
  start: (minutes?: number) => void;
  toggle: () => void;
  reset: () => void;
  setDuration: (minutes: number) => void;
}

/** Subscribe to one timer widget's slice of the external timer store. */
export function useTimer(id: string, defaultMinutes: number): TimerController {
  timerStore.ensure(id, defaultMinutes);
  const previousDefault = useRef(defaultMinutes);

  const subscribe = useCallback((listener: () => void) => timerStore.subscribe(id, listener), [id]);
  const getSnapshot = useCallback(() => timerStore.get(id) as TimerState, [id]);
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (
      previousDefault.current !== defaultMinutes &&
      !state.running &&
      !state.completedAt &&
      state.remainingSeconds === state.durationSeconds
    ) {
      timerStore.reset(id, defaultMinutes);
    }
    previousDefault.current = defaultMinutes;
  }, [defaultMinutes, id, state.completedAt, state.durationSeconds, state.remainingSeconds, state.running]);

  const start = useCallback((minutes?: number) => timerStore.start(id, minutes ?? defaultMinutes), [id, defaultMinutes]);
  const toggle = useCallback(() => timerStore.toggle(id, defaultMinutes), [id, defaultMinutes]);
  const reset = useCallback(() => timerStore.reset(id, defaultMinutes), [id, defaultMinutes]);
  const setDuration = useCallback((minutes: number) => timerStore.reset(id, minutes), [id]);

  return { ...state, start, toggle, reset, setDuration };
}
