import { useCallback, useRef, useState } from "react";

export function useHistory<T>(initial: T, limit = 50) {
  const [present, setPresent] = useState<T>(initial);
  const past = useRef<T[]>([]);
  const future = useRef<T[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const commit = useCallback(
    (next: T) => {
      past.current.push(present);
      if (past.current.length > limit) past.current.shift();
      future.current = [];
      setPresent(next);
      setCanUndo(true);
      setCanRedo(false);
    },
    [present, limit]
  );

  const undo = useCallback(() => {
    if (past.current.length === 0) return;
    const prev = past.current.pop() as T;
    future.current.push(present);
    setPresent(prev);
    setCanUndo(past.current.length > 0);
    setCanRedo(true);
  }, [present]);

  const redo = useCallback(() => {
    if (future.current.length === 0) return;
    const next = future.current.pop() as T;
    past.current.push(present);
    setPresent(next);
    setCanRedo(future.current.length > 0);
    setCanUndo(true);
  }, [present]);

  const reset = useCallback((value: T) => {
    past.current = [];
    future.current = [];
    setPresent(value);
    setCanUndo(false);
    setCanRedo(false);
  }, []);

  return { present, commit, undo, redo, canUndo, canRedo, reset, setPresentSilent: setPresent };
}
