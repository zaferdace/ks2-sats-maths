import { useState } from 'react';

// Keep navigation choices for this tab only, never store answer data.
const choices = new Map<string, unknown>();
export function useReportState<T>(id: string, field: string, initial: T): [T, (value: T) => void] {
  const key = id + ':' + field;
  const [state, set] = useState(() => (choices.has(key) ? (choices.get(key) as T) : initial));
  return [
    state,
    (value) => {
      choices.set(key, value);
      set(value);
    },
  ];
}
