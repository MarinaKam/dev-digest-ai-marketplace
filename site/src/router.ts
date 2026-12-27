import { useEffect, useState } from 'react';
import type { Entry } from './types';
export function parseRoute(hash: string) {
  const [pathname, query = ''] = hash.replace(/^#/, '').split('?');
  const path = pathname || '/';
  const detail = path.match(/^\/(plugin|artifact)\/([^/]+)$/);
  if (detail) { try { return { page: detail[1], id: decodeURIComponent(detail[2]), params: new URLSearchParams(query) }; } catch { /* malformed URL */ } }
  return { page: ({ '/': 'home', '/search': 'search', '/whats-new': 'whats-new', '/getting-started': 'getting-started', '/stats': 'stats', '/visits/off': 'visits-off', '/visits/on': 'visits-on' } as Record<string, string>)[path] ?? 'not-found', id: '', params: new URLSearchParams(query) };
}
export function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const update = () => setHash(location.hash); addEventListener('hashchange', update); return () => removeEventListener('hashchange', update); }, []);
  return parseRoute(hash);
}
export const entryLink = (entry: Entry) => entry.kind === 'plugin' ? `#/plugin/${encodeURIComponent(entry.name)}` : `#/artifact/${encodeURIComponent(entry.id)}`;
export function searchLink(values: Record<string, string>) { return `#/search?${new URLSearchParams(values)}`; }
