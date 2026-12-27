import type { Catalog, Kind } from '../../types';
import { en } from '../../i18n/en';
import { entryLink, searchLink } from '../../router';
import { SearchBox } from '../../components/SearchBox';
import { ReleaseList } from '../../components/ReleaseList';
import { State } from '../../components/State';
export function Home({ catalog }: { catalog: Catalog }) {
  const kinds: Kind[] = ['plugin','skill','agent','hook'];
  const genericKeywords = new Set(['best', 'practices', 'skill', 'skills', 'agent', 'agents', 'plugin', 'plugins', 'hook', 'hooks', 'and', 'for', 'the', 'with']);
  const frequency = new Map<string, number>();
  for (const entry of catalog.entries) for (const keyword of new Set(entry.keywords)) {
    if (keyword.trim() && !genericKeywords.has(keyword.toLowerCase())) frequency.set(keyword, (frequency.get(keyword) ?? 0) + 1);
  }
  const keywords = [...frequency].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b)).slice(0, 8).map(([keyword]) => keyword);
  return <><section className="hero"><div className="eyebrow">{en.eyebrow}</div><h1>{en.hero}<br /><span>{en.heroEnd}</span></h1><p>{en.intro}</p><p className="byline">{en.madeBy} <a href={en.portfolio} target="_blank" rel="noopener" aria-label={`${en.author} ${en.newTab}`}>{en.author}</a></p><SearchBox hero /><p className="hero-action"><a className="cta" href="#/getting-started">{en.startAction}</a></p><div className="chips">{keywords.map(k => <a key={k} href={searchLink({ keyword: k })}>#{k}</a>)}</div></section>
    {!catalog.entries.length ? <State title={en.empty} hint={en.emptyHint} /> : <><div className="stats">{kinds.map(kind => <a href={searchLink({ kind })} key={kind}><strong>{catalog.stats[kind]}</strong><span>{en.kinds[kind]}</span></a>)}</div>
      <section><h2>{en.kinds.plugin}</h2><div className="plugin-list">{catalog.entries.filter(entry => entry.kind === 'plugin').map(entry => <a href={entryLink(entry)} key={entry.id}><strong>{entry.name}</strong><span className="badge plugin">v{entry.version}</span><span className="summary">{entry.description}</span></a>)}</div></section>
      <section><div className="section-title"><h2>{en.whatsNew}</h2><a href="#/whats-new">{en.fullFeed}</a></div><ReleaseList releases={catalog.releases.slice(0, 4)} /></section></>}
  </>;
}
