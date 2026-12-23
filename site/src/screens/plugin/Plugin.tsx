import type { Entry } from '../../types';
import { Detail } from '../../components/Detail';
import { Card } from '../../components/Card';
import { en } from '../../i18n/en';
export function Plugin({ entry, entries }: { entry: Entry; entries: Entry[] }) {
  return <Detail entry={entry}><h2>{en.dependencies}</h2>{Object.keys(entry.dependencies).length ? <ul>{Object.entries(entry.dependencies).map(([name, range]) => <li key={name}><a href={`#/plugin/${encodeURIComponent(name.split('@')[0])}`}>{name}</a> <code>{range}</code></li>)}</ul> : <p>{en.none}</p>}<h2>{en.contents}</h2><div className="cards">{entries.filter(e => entry.components.includes(e.id)).map(e => <Card key={e.id} entry={e} />)}</div></Detail>;
}
