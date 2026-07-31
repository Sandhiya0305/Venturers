import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Generic polling hook.
 * Polls `fetcher` every `intervalMs`. Returns the latest data or null.
 * Handles cleanup on unmount and when `deps` change (hook re-starts).
 * Pass intervalMs <= 0 to disable polling entirely (returns null).
 */
export function usePoll<T>(fetcher: () => Promise<T>, intervalMs: number, deps: unknown[] = []): T | null {
  const [data, setData] = useState<T | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (intervalMs <= 0) {
      setData(null);
      return;
    }

    let cancelled = false;
    let mounted = true;

    const run = async () => {
      try {
        const result = await fetcherRef.current();
        if (mounted && !cancelled) setData(result);
      } catch {
        // Poll errors are surfaced by api/client (401 handling); silent here.
      }
    };

    run();
    const id = setInterval(run, intervalMs);

    return () => {
      cancelled = true;
      mounted = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps]);

  return data;
}
