import { useEffect, useState } from 'react';
import type { Catalog, Entry } from './types';
async function get<T>(name: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}${name}.json`, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}
export function useCatalog() {
  const [data, setData] = useState<Catalog | null>(null), [error, setError] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setError(false); setData(null);
    Promise.all([get<{ entries: Entry[] }>('index', controller.signal), get<Catalog['releases']>('releases', controller.signal), get<Catalog['stats']>('stats', controller.signal)])
      .then(([index, releases, stats]) => { if (!controller.signal.aborted) setData({ entries: index.entries, releases, stats }); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt]);
  return { data, error, retry: () => setAttempt(n => n + 1) };
}
export function useBody(id: string) {
  const [body, setBody] = useState<{ body: string; changelog?: string } | null>(null), [error, setError] = useState(false), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setBody(null); setError(false);
    get<{ body: string; changelog?: string }>(`bodies/${encodeURIComponent(id).replaceAll('%3A', ':')}`, controller.signal)
      .then(value => { if (!controller.signal.aborted) setBody(value); }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id, attempt]);
  return { body, error, retry: () => setAttempt(n => n + 1) };
}
