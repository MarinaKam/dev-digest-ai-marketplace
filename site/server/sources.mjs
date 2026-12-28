import { config } from './config.mjs';

export class Refused extends Error {}
// GitHub refused to exchange the code. Only known reasons are kept, so nothing from an answer can reach the log.
export class NotExchanged extends Error {}
const reasons = ['incorrect_client_credentials', 'redirect_uri_mismatch', 'bad_verification_code', 'unverified_user_email'];
async function json(url, options = {}) {
  const answer = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) });
  if (answer.status === 401) throw new Refused('refused');
  if (!answer.ok) throw new Error(`status ${answer.status}`);
  return answer.json();
}
const github = (path, token) => json(`https://api.github.com${path}`, { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'marketplace-stats' } });

export async function exchangeCode({ code, verifier, secret }) {
  const answer = await json('https://github.com/login/oauth/access_token', {
    method: 'POST', headers: { accept: 'application/json' },
    body: new URLSearchParams({ client_id: config.clientId, client_secret: secret, code, redirect_uri: `${config.origin}/api/stats/callback`, code_verifier: verifier }),
  });
  // GitHub reports a refused code with status 200 and an error field.
  if (typeof answer.access_token !== 'string') throw new NotExchanged(reasons.includes(answer.error) ? answer.error : 'unknown reason');
  return { token: answer.access_token, seconds: Number(answer.expires_in) || Infinity };
}
export const isOwner = async token => (await github('/user', token)).id === config.ownerId;
export async function revoke(token, secret) {
  const answer = await fetch(`https://api.github.com/applications/${config.clientId}/token`, {
    method: 'DELETE', redirect: 'error', signal: AbortSignal.timeout(4000), body: JSON.stringify({ access_token: token }),
    headers: { accept: 'application/vnd.github+json', authorization: `Basic ${Buffer.from(`${config.clientId}:${secret}`).toString('base64')}`, 'user-agent': 'marketplace-stats' },
  });
  // 404 means that GitHub no longer knows the token.
  if (answer.status !== 204 && answer.status !== 404) throw new Error(`status ${answer.status}`);
}

// GitHub keeps 14 days of downloads and does not say who made them.
export async function downloads(token) {
  const { clones } = await github(`/repos/${config.repository}/traffic/clones`, token);
  const days = clones.map(day => ({ day: day.timestamp.slice(0, 10), all: day.count })).sort((a, b) => a.day.localeCompare(b.day));
  const own = {};
  if (days.length) for (let page = 1; page <= 10; page++) {
    const { workflow_runs: runs, total_count: total } = await github(`/repos/${config.repository}/actions/runs?created=%3E%3D${days[0].day}&per_page=100&page=${page}`, token);
    // An estimate: a cancelled run may have copied the repository or not.
    for (const run of runs) if (run.conclusion !== 'cancelled') { const day = run.created_at.slice(0, 10); own[day] = (own[day] ?? 0) + (config.checkouts[run.path] ?? 0) * (run.run_attempt ?? 1); }
    if (!runs.length || page * 100 >= total) break;
  }
  const rows = days.map(({ day, all }) => ({ day, count: Math.max(0, all - (own[day] ?? 0)), release: config.releaseDays.includes(day) }));
  return { total: rows.filter(row => !row.release).reduce((sum, row) => sum + row.count, 0), days: rows };
}

export async function visits(key, now = Date.now()) {
  if (now < Date.parse(config.countedFrom)) return { pages: 0, home: 0, plugin: 0, copies: 0, feedback: 0, plugins: [], sources: [], countries: [] };
  // One after another: GoatCounter allows four requests a second.
  const ask = (page, limit, more = {}) => json(`${config.counter}/api/v0/stats/${page}?${new URLSearchParams({ start: `${config.countedFrom}T00:00:00Z`, limit: String(limit), ...more })}`, { headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` } });
  // The counter sometimes fails once, so one more try after a pause. A refused key is not tried again.
  const read = (...what) => ask(...what).catch(async error => { if (error instanceof Refused) throw error; await new Promise(done => setTimeout(done, 1000)); return ask(...what); });
  const hits = [];
  // One answer holds at most 100 paths. Three hold every page and event of the catalog several times over.
  for (let part = 0, more = true; more && part < 3; part++) {
    if (part) await new Promise(done => setTimeout(done, 300));
    const answer = await read('hits', 100, part ? { exclude_paths: hits.map(hit => hit.path_id).join(',') } : {});
    hits.push(...answer.hits); more = answer.more;
  }
  // GoatCounter keeps countries by whole days of the account's time zone. Midnight UTC is still the day before in America, noon is the same day there.
  const refs = await read('toprefs', 10), places = await read('locations', 10, { start: `${config.countedFrom}T12:00:00Z` });
  const sum = keep => hits.filter(keep).reduce((total, hit) => total + hit.count, 0);
  const named = stats => stats.map(({ name, count }) => ({ name, count })).filter(row => row.count > 0);
  return {
    pages: sum(hit => !hit.event), home: sum(hit => !hit.event && hit.path === '/'), plugin: sum(hit => !hit.event && hit.path.startsWith('/plugin/')),
    copies: sum(hit => hit.event && hit.path.startsWith('copy-install-')), feedback: sum(hit => hit.event && hit.path === 'click-feedback'),
    plugins: hits.filter(hit => hit.event && hit.path.startsWith('copy-install-')).map(hit => ({ name: hit.path.slice('copy-install-'.length), count: hit.count })).sort((a, b) => b.count - a.count),
    sources: named(refs.stats), countries: named(places.stats),
  };
}
