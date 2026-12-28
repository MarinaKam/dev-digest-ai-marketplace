import { useCallback, useEffect, useRef, useState } from 'react';
import { serverSite } from '../../analytics';
import { State } from '../../components/State';
import { en } from '../../i18n/en';

type Row = { name: string; count: number };
export type Numbers = {
  countedFrom: string;
  downloads: { total: number; days: { day: string; count: number; release: boolean }[] } | null;
  visits: { pages: number; home: number; plugin: number; copies: number; feedback: number; plugins: Row[]; sources: Row[]; countries: Row[] } | null;
};
type View = { state: 'loading' | 'moved' | 'signed-out' | 'other' | 'not-set-up' | 'retry' } | { state: 'ok'; numbers: Numbers };
const text = en.stats;
const day = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function Rows({ rows }: { rows: Row[] }) {
  return rows.length ? <dl>{rows.map(row => <div key={row.name}><dt>{row.name || text.direct}</dt><dd>{row.count}</dd></div>)}</dl> : <p>{text.nothing}</p>;
}
export function Stats({ problem }: { problem: string | null }) {
  const [view, setView] = useState<View>({ state: 'loading' }), [failed, setFailed] = useState(false);
  // Only the latest request may change the page, so a late answer cannot bring numbers back after sign-out.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latest.current;
    if (location.origin !== new URL(serverSite).origin) return setView({ state: 'moved' });
    setView({ state: 'loading' });
    try {
      const body = await (await fetch('/api/stats', { cache: 'no-store' })).json();
      if (request !== latest.current) return;
      setView(body.state === 'ok' ? { state: 'ok', numbers: body } : ['signed-out', 'other', 'not-set-up'].includes(body.state) ? { state: body.state } : { state: 'retry' });
    } catch { if (request === latest.current) setView({ state: 'retry' }); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  // A page restored by the Back button must ask again instead of showing old numbers.
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) void load(); }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back); }, [load]);
  async function signOut() {
    setFailed(false);
    try { if (!(await fetch('/api/stats/sign-out', { method: 'POST' })).ok) throw new Error(); latest.current++; setView({ state: 'signed-out' }); } catch { setFailed(true); }
  }
  if (view.state === 'loading') return <State title={text.loading} />;
  if (view.state === 'not-set-up') return <State title={text.notSetUp} />;
  if (view.state === 'retry') return <State title={text.retry} retry={load} />;
  if (view.state === 'moved') return <section className="state"><h1>{text.moved}</h1><p>{text.movedHint}</p><a className="cta" href={`${serverSite}#/stats`}>{text.moveAction}</a></section>;
  const why = view.state === 'other' ? text.problems.other : problem && Object.hasOwn(text.problems, problem) ? text.problems[problem] : '';
  if (view.state !== 'ok') return <section className="state"><h1>{why ? text.signInFailed : text.signedOut}</h1>{why ? <p role="alert" className="problem">{why}</p> : <p>{text.signedOutHint}</p>}<a className="cta" href="/api/stats/sign-in">{text.signIn}</a></section>;
  const { downloads, visits, countedFrom } = view.numbers, most = Math.max(1, ...(downloads?.days ?? []).filter(row => !row.release).map(row => row.count));
  const days = downloads?.days ?? [], since = days.findIndex(row => row.count > 0), shown = since < 0 ? [] : days.slice(since);
  return <>
    <div className="section-title"><h1>{text.title}</h1><button onClick={signOut}>{text.signOut}</button></div>
    <p>{text.private}</p>{failed && <p role="alert">{text.signOutFailed}</p>}
    <div className="numbers">
      <div className="number"><strong>{downloads?.total ?? '—'}</strong><span>{text.downloads}</span><p>{text.downloadsNote}</p></div>
      <div className="number"><strong>{visits?.pages ?? '—'}</strong><span>{text.pages}</span><p>{text.pagesNote(day(countedFrom))}</p></div>
      <div className="number"><strong>{visits?.copies ?? '—'}</strong><span>{text.copies}</span><p>{text.copiesNote}</p></div>
    </div>
    <section className="panel"><h2>{text.byDay}</h2>{!downloads ? <p>{text.gitHubDown}</p> : <><p>{text.byDayNote}</p>{shown.length ? <dl className="days">{shown.map(row => <div key={row.day}><dt>{day(row.day)}</dt><dd>{row.release ? <small>{text.releaseDay}</small> : <span className="bar" style={{ width: `${100 * row.count / most}%` }} />}</dd><dd>{row.count}</dd></div>)}</dl> : <p>{text.nothing}</p>}</>}</section>
    {!visits ? <section className="panel" style={{ marginTop: 12 }}><p>{text.counterDown}</p></section> : <div className="panels">
      <section className="panel"><h2>{text.did}</h2><Rows rows={[{ name: text.home, count: visits.home }, { name: text.plugin, count: visits.plugin }, { name: text.copied, count: visits.copies }, { name: text.feedback, count: visits.feedback }]} /></section>
      <section className="panel"><h2>{text.wanted}</h2><Rows rows={visits.plugins} /></section>
      <section className="panel"><h2>{text.sources}</h2><Rows rows={visits.sources} /></section>
      <section className="panel"><h2>{text.countries}</h2><Rows rows={visits.countries} /></section>
    </div>}
  </>;
}
