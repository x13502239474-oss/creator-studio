import { useCallback, useState } from 'react';

export interface HistoryController<T> {
  state: T;
  set: (next: T | ((prev: T) => T), recordHistory?: boolean) => void;
  commitCheckpoint: (snapshot?: T) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  reset: (initial: T) => void;
}

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function useHistory<T>(initialState: T, maxSteps = 60): HistoryController<T> {
  const [history, setHistory] = useState<HistoryState<T>>({
    past: [],
    present: initialState,
    future: [],
  });

  const set = useCallback(
    (next: T | ((prev: T) => T), recordHistory = true) => {
      setHistory((curr) => {
        const resolved =
          typeof next === 'function' ? (next as (p: T) => T)(curr.present) : next;
        if (!recordHistory) {
          return { ...curr, present: resolved };
        }
        return {
          past: [...curr.past.slice(-(maxSteps - 1)), curr.present],
          present: resolved,
          future: [],
        };
      });
    },
    [maxSteps],
  );

  const commitCheckpoint = useCallback(
    (snapshot?: T) => {
      setHistory((curr) => ({
        past: [...curr.past.slice(-(maxSteps - 1)), snapshot ?? curr.present],
        present: curr.present,
        future: [],
      }));
    },
    [maxSteps],
  );

  const undo = useCallback(() => {
    setHistory((curr) => {
      if (curr.past.length === 0) return curr;
      const previous = curr.past[curr.past.length - 1];
      return {
        past: curr.past.slice(0, -1),
        present: previous,
        future: [curr.present, ...curr.future.slice(0, maxSteps - 1)],
      };
    });
  }, [maxSteps]);

  const redo = useCallback(() => {
    setHistory((curr) => {
      if (curr.future.length === 0) return curr;
      const next = curr.future[0];
      return {
        past: [...curr.past.slice(-(maxSteps - 1)), curr.present],
        present: next,
        future: curr.future.slice(1),
      };
    });
  }, [maxSteps]);

  const reset = useCallback((initial: T) => {
    setHistory({
      past: [],
      present: initial,
      future: [],
    });
  }, []);

  return {
    state: history.present,
    set,
    commitCheckpoint,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    reset,
  };
}
