import { useMemo } from 'react';
import type { Entry } from '../../types';
import { en } from '../../i18n/en';
import { createSearch } from '../../search';
import { Card } from '../../components/Card';
import { Dropdown } from '../../components/Dropdown';
import { SearchBox } from '../../components/SearchBox';
import { State } from '../../components/State';
export function Search({ entries, params }: { entries: Entry[]; params: URLSearchParams }) {
  const search = useMemo(() => createSearch(entries), [entries]);
  const results = search(params);
  function change(key: string, value: string) { const next = new URLSearchParams(params); value ? next.set(key, value) : next.delete(key); location.hash = `#/search?${next}`; }
  const facets = [
    { key: 'kind', label: en.kindLabel, values: ['plugin','skill','agent','hook'] },
    { key: 'keyword', label: en.keyword, values: [...new Set(entries.flatMap(e => e.keywords))].sort() },
    { key: 'owner', label: en.owner, values: [...new Set(entries.map(e => e.owner))].sort() },
    { key: 'plugin', label: en.plugin, values: [...new Set(entries.map(e => e.plugin))].sort() },
  ];
  const sorts = [{ value: 'relevance', label: en.relevance }, { value: 'name', label: en.name }, { value: 'date', label: en.date }];
  return <div className="search-layout"><aside><div className="section-title"><h2>{en.filters}</h2><a href="#/search">{en.reset}</a></div>{facets.map(f => <Dropdown key={f.key} label={f.label} value={params.get(f.key) ?? ''} onChange={v => change(f.key, v)} options={[{ value: '', label: en.all }, ...f.values.filter(Boolean).map(v => ({ value: v, label: f.key === 'kind' ? en.kinds[v as keyof typeof en.kinds] : v }))]} />)}</aside>
    <section><div className="section-title"><div><h1>{params.get('q') ? en.resultsFor(params.get('q')!) : en.allArtifacts}</h1><p role="status">{en.results(results.length)}</p></div><Dropdown label={en.sort} value={sorts.find(s => s.value === params.get('sort'))?.value ?? 'relevance'} onChange={v => change('sort', v)} options={sorts} /></div>
      <SearchBox params={params} key={params.get('q')} initial={params.get('q') ?? ''} />{results.length ? <div className="cards">{results.map(e => <Card key={e.id} entry={e} />)}</div> : <State title={entries.length ? en.noResults : en.empty} hint={entries.length ? en.noResultsHint : en.emptyHint} />}</section></div>;
}
