import type { Entry } from '../types';
import { en } from '../i18n/en';
import { entryLink, searchLink } from '../router';
import { CopyButton } from './CopyButton';
export function Card({ entry }: { entry: Entry }) {
  return <article className="card"><div className="card-body"><div className="row"><span className={`badge ${entry.kind}`}>{en.kind[entry.kind]}</span><code>{entry.version}</code></div>
    <h3><a href={entryLink(entry)}>{entry.name}</a></h3><p>{entry.description}</p><div className="chips">{entry.keywords.slice(0, 4).map(k => <a href={searchLink({ keyword: k })} key={k}>#{k}</a>)}</div></div>
    <footer><span>{entry.kind === 'plugin' ? entry.owner : `${en.parentInstall}: ${entry.plugin}`}</span><CopyButton command={entry.installCommand} install /><a className="primary" href={entryLink(entry)}>{en.open}</a></footer></article>;
}
