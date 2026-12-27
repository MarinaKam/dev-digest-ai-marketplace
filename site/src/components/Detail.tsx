import type { Entry } from '../types';
import { en } from '../i18n/en';
import { useBody } from '../data';
import { Command } from './CopyButton';
import { Markdown } from './Markdown';
import { State } from './State';
import { FeedbackLink } from './FeedbackLink';
export function Detail({ entry, children }: { entry: Entry; children?: React.ReactNode }) {
  const { body, error, retry } = useBody(entry.id);
  return <article className="detail"><a href="#/search">← {en.back}</a><div className="detail-title"><span className={`badge ${entry.kind}`}>{en.kind[entry.kind]}</span><h1>{entry.name}</h1><code>v{entry.version}</code></div><p className="description">{entry.description}</p><p className="muted">{entry.owner} · {entry.date ?? en.unknownDate}</p>
    {entry.kind !== 'plugin' && <p>{en.parentInstall}: <a href={`#/plugin/${encodeURIComponent(entry.plugin)}`}>{entry.plugin}</a></p>}
    <h2>{en.addFirst}</h2><Command command={en.marketplaceAdd} /><h2>{en.install}</h2><Command command={entry.installCommand} />
    {children}<h2>{en.compatibility}</h2><Markdown text={entry.compatibility} source={`plugins/${entry.plugin}/COMPATIBILITY.md`} />
    <h2>{en.documentation}</h2>{error ? <State title={en.loadError} retry={retry} /> : body ? <><Markdown text={body.body} source={entry.kind === 'plugin' ? `plugins/${entry.plugin}/README.md` : entry.source} />{body.changelog && <><h2>{en.changelog}</h2><Markdown text={body.changelog} source={`plugins/${entry.plugin}/CHANGELOG.md`} /></>}</> : <State title={en.loading} />}
    <p><a href={`${en.repository}/blob/main/${entry.source.split('/').map(encodeURIComponent).join('/')}`}>{en.source} ↗</a></p>{entry.kind === 'plugin' && <p><FeedbackLink plugin={entry.name} /></p>}</article>;
}
