import type { DocUpdater, HistoryState, WorkspaceDoc } from '../types/workspace';
import { MAX_HISTORY } from '../lib/constants';

export type HistoryAction =
  | { type: 'commit'; recipe: DocUpdater }
  | { type: 'amend'; recipe: DocUpdater }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'replace'; doc: WorkspaceDoc };

export function createHistory(doc: WorkspaceDoc): HistoryState {
  return { past: [], present: doc, future: [] };
}

function stamp(doc: WorkspaceDoc): WorkspaceDoc {
  return { ...doc, updatedAt: Date.now() };
}

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'commit': {
      const next = action.recipe(state.present);
      if (next === state.present) return state;
      const past = [...state.past, state.present].slice(-MAX_HISTORY);
      return { past, present: stamp(next), future: [] };
    }
    case 'amend': {
      const next = action.recipe(state.present);
      if (next === state.present) return state;
      return { ...state, present: stamp(next) };
    }
    case 'undo': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY),
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY),
        present: next,
        future: state.future.slice(1),
      };
    }
    case 'replace':
      return createHistory(action.doc);
    default:
      return state;
  }
}
