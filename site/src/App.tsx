import { useEffect, useState } from 'react';
import { useAnalytics } from './analytics';
import { useCatalog } from './data';
import { useRoute } from './router';
import { en } from './i18n/en';
import { Header } from './components/Header';
import { Palette } from './components/Palette';
import { State } from './components/State';
import { FeedbackLink } from './components/FeedbackLink';
import { Home } from './screens/home/Home';
import { Search } from './screens/search/Search';
import { Plugin } from './screens/plugin/Plugin';
import { Artifact } from './screens/artifact/Artifact';
import { WhatsNew } from './screens/whats-new/WhatsNew';
import { GettingStarted } from './screens/getting-started/GettingStarted';
import { Visits } from './screens/visits/Visits';
import { Stats } from './screens/stats/Stats';
import { NotFound } from './screens/not-found/NotFound';
export function App() {
  const route = useRoute(), { data, error, retry } = useCatalog();
  useAnalytics(route, data?.entries);
  const [palette, setPalette] = useState(false), [theme, setTheme] = useState(() => { try { return localStorage.getItem('catalog-theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } });
  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('catalog-theme', theme); } catch { /* theme still works without storage */ } }, [theme]);
  useEffect(() => { document.title = en.title; const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(open => !open); } }; addEventListener('keydown', key); return () => removeEventListener('keydown', key); }, []);
  let content;
  if (route.page === 'visits-off' || route.page === 'visits-on') content = <Visits on={route.page === 'visits-on'} />;
  else if (route.page === 'stats') content = <Stats problem={route.params.get('error')} />;
  else if (error) content = <State title={en.loadError} retry={retry} />;
  else if (!data) content = <State title={en.loading} />;
  else {
    const entry = data.entries.find(e => route.page === 'plugin' ? e.kind === 'plugin' && e.name === route.id : e.kind !== 'plugin' && e.id === route.id);
    switch (route.page) {
      case 'home': content = <Home catalog={data} />; break;
      case 'search': content = <Search entries={data.entries} params={route.params} />; break;
      case 'plugin': content = entry ? <Plugin key={entry.id} entry={entry} entries={data.entries} /> : <NotFound />; break;
      case 'artifact': content = entry ? <Artifact key={entry.id} entry={entry} /> : <NotFound />; break;
      case 'whats-new': content = <WhatsNew releases={data.releases} />; break;
      case 'getting-started': content = <GettingStarted entries={data.entries} />; break;
      default: content = <NotFound />;
    }
  }
  return <><a className="skip" href="#content" onClick={e => { e.preventDefault(); document.getElementById('content')?.focus(); }}>{en.skip}</a><div inert={palette}><Header params={route.page === 'search' ? route.params : undefined} open={() => setPalette(true)} theme={theme} toggle={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} /><nav className="nav"><a href="#/search">{en.allArtifacts}</a><a href="#/whats-new">{en.whatsNew}</a><a href="#/getting-started">{en.gettingStarted}</a></nav><main id="content" tabIndex={-1}>{content}</main><footer className="footer"><span>{en.footer} {en.madeBy} <a href={en.portfolio} target="_blank" rel="noopener" aria-label={`${en.author} ${en.newTab}`}>{en.author}</a>.</span><a href={en.repository}>{en.github}</a><FeedbackLink /><span>{en.visitsNote} <a href={en.visitsNoteUrl}>{en.visitsNoteLink}</a></span></footer></div>{palette && <Palette entries={data?.entries ?? []} close={() => setPalette(false)} />}</>;
}
