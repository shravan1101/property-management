import { useEffect, useState } from 'react';

// Runs `load` again whenever `key` changes or reload() is called. The last
// result stays on screen while the next one loads, so filtering doesn't flash.
export function useRequest(load, key = '') {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({});
  const wanted = `${key}#${attempt}`;

  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setResult({ data, done: wanted }),
      (error) => current && setResult({ error, done: wanted }),
    );
    return () => {
      current = false; // a newer request has replaced this one
    };
    // `load` is a new function on every render; `wanted` says when it matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  return {
    data: result.data,
    error: result.done === wanted ? result.error : undefined,
    loading: result.done !== wanted,
    reload: () => setAttempt((n) => n + 1),
  };
}
