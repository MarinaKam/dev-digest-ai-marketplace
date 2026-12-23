import type { Release } from '../types';
import { en } from '../i18n/en';
import { Markdown } from './Markdown';
export function ReleaseList({ releases, full = false }: { releases: Release[]; full?: boolean }) {
  return <div className="releases">{!releases.length && <p>{en.noReleases}</p>}{releases.map((r, i) => <article className="release" key={`${r.plugin}:${r.version}:${i}`}><div className="row"><span className="badge plugin">v{r.version}</span><a href={`#/plugin/${encodeURIComponent(r.plugin)}`}>{r.plugin}</a><time>{r.date ?? en.unknownDate}</time></div>{full && <Markdown text={r.body} source={`plugins/${r.plugin}/CHANGELOG.md`} />}</article>)}</div>;
}
