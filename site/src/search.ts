import MiniSearch from 'minisearch';
import type { Entry } from './types';
export function createSearch(entries: Entry[]) {
  const engine = new MiniSearch<Entry>({ fields: ['name','description','keywords','bodyText'], searchOptions: { boost: { name: 8, keywords: 4, description: 2 }, prefix: true, fuzzy: 0.2, combineWith: 'AND' } });
  engine.addAll(entries);
  const byId = new Map(entries.map(e => [e.id, e]));
  return (params: URLSearchParams) => {
    const q = params.get('q')?.trim();
    let found = q ? engine.search(q).map(r => byId.get(r.id)!) : [...entries];
    for (const key of ['kind','keyword','owner','plugin'] as const) {
      const value = params.get(key);
      if (value) found = found.filter(e => key === 'keyword' ? e.keywords.includes(value) : e[key] === value);
    }
    if (params.get('sort') === 'name') found.sort((a,b) => a.name.localeCompare(b.name));
    if (params.get('sort') === 'date') found.sort((a,b) => (b.date ?? '').localeCompare(a.date ?? '') || a.name.localeCompare(b.name));
    return found;
  };
}
