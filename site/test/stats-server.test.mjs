import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../server/config.mjs';
import { flowCookie, seal, sessionCookie, unseal } from '../server/session.mjs';
import { callback, signIn, signOut, stats } from '../server/stats.mjs';

// The real handlers run; only the network is replaced.
const secret = 'test-app-secret', key = 'test-counter-key', token = 'test-user-token', realFetch = globalThis.fetch, savedId = config.clientId;
let calls, github, withdrawn;
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
beforeEach(() => {
  calls = []; withdrawn = false; config.clientId = 'test-client'; process.env.STATS_GITHUB_SECRET = secret; process.env.STATS_COUNTER_KEY = key;
  github = { withdraw: () => { withdrawn = true; return new Response(null, { status: 204 }); }, user: () => reply({ id: config.ownerId }), exchange: () => reply({ access_token: token, expires_in: 28800 }), clones: () => reply({ clones: [{ timestamp: '2026-12-23T00:00:00Z', count: 512 }, { timestamp: '2026-12-24T00:00:00Z', count: 43 }, { timestamp: '2026-12-25T00:00:00Z', count: 1 }] }), hits: () => reply({ hits: [{ path: '/', event: false, count: 4 }, { path: '/plugin/research-tools', event: false, count: 3 }, { path: 'copy-install-research-tools', event: true, count: 2 }, { path: 'click-feedback', event: true, count: 1 }] }) };
  globalThis.fetch = async (input, options = {}) => {
    const url = new URL(input); calls.push({ url, options }); assert.equal(options.redirect, 'error');
    if (url.pathname === '/login/oauth/access_token') return github.exchange();
    if (url.pathname === '/user') return withdrawn ? reply({}, 401) : github.user();
    if (url.pathname.endsWith('/traffic/clones')) return github.clones();
    if (url.pathname.endsWith('/actions/runs')) return reply({ total_count: 4, workflow_runs: [{ created_at: '2026-12-24T10:00:00Z', path: '.github/workflows/validate.yml', run_attempt: 1, conclusion: 'cancelled' }, { created_at: '2026-12-24T10:00:00Z', path: '.github/workflows/validate.yml', run_attempt: 1 }, { created_at: '2026-12-24T10:00:00Z', path: '.github/workflows/pages.yml', run_attempt: 1 }, { created_at: '2026-12-25T10:00:00Z', path: '.github/workflows/validate.yml', run_attempt: 1 }] });
    if (url.pathname.endsWith('/stats/hits')) return github.hits();
    if (url.pathname.includes('/api/v0/stats/')) return reply({ stats: [{ name: 'Google', count: 2 }, { name: 'zero', count: 0 }] });
    if (options.method === 'DELETE') return github.withdraw();
    throw new Error(`unexpected ${url}`);
  };
});
afterEach(() => { globalThis.fetch = realFetch; config.clientId = savedId; delete process.env.STATS_GITHUB_SECRET; delete process.env.STATS_COUNTER_KEY; });
const ask = (path, cookie = '', options = {}) => new Request(`${config.origin}${path}`, { ...options, headers: { cookie, ...options.headers } });
const cookies = response => Object.fromEntries(response.headers.getSetCookie().map(line => { const [pair] = line.split(';'), cut = pair.indexOf('='); return [pair.slice(0, cut), pair.slice(cut + 1)]; }));
const session = (value = { token }, seconds = 60, now) => `${sessionCookie}=${seal(sessionCookie, value, seconds, secret, now)}`;
function begin() { const response = signIn(ask('/api/stats/sign-in')); return { to: new URL(response.headers.get('location')), flow: cookies(response)[flowCookie], response }; }
const names = () => calls.map(call => call.url.pathname);

test('S26 the owner signs in with state and PKCE and gets a sealed session', async () => {
  const { to, flow, response } = begin();
  assert.equal(to.origin + to.pathname, 'https://github.com/login/oauth/authorize'); assert.equal(to.searchParams.get('code_challenge_method'), 'S256'); assert.equal(to.searchParams.get('redirect_uri'), `${config.origin}/api/stats/callback`);
  for (const line of response.headers.getSetCookie()) assert.match(line, /^__Host-.*; HttpOnly; Secure; SameSite=Lax; Path=\/; Max-Age=600$/);
  const back = await callback(ask(`/api/stats/callback?code=c&state=${to.searchParams.get('state')}`, `${flowCookie}=${flow}`));
  assert.equal(back.headers.get('location'), `${config.origin}/#/stats`);
  assert.equal(cookies(back)[flowCookie], ''); assert.ok(!back.headers.get('set-cookie').includes(token)); assert.equal(unseal(sessionCookie, cookies(back)[sessionCookie], secret).token, token);
  assert.equal((await stats(ask('/api/stats', `${sessionCookie}=${cookies(back)[sessionCookie]}`))).status, 200);
});
test('S26 another account gets no session and its token is withdrawn', async () => {
  github.user = () => reply({ id: config.ownerId + 1 }); const { to, flow } = begin();
  const back = await callback(ask(`/api/stats/callback?code=c&state=${to.searchParams.get('state')}`, `${flowCookie}=${flow}`));
  assert.equal(back.headers.get('location'), `${config.origin}/#/stats?error=other`); assert.equal(cookies(back)[sessionCookie], undefined); assert.equal(calls.at(-1).options.method, 'DELETE');
});
test('S26 a wrong, missing or expired start never reaches GitHub', async () => {
  const { to, flow } = begin(), state = to.searchParams.get('state'), old = seal(flowCookie, { state, verifier: 'v' }, 600, secret, Date.now() - 601_000);
  for (const [query, cookie] of [['code=c&state=wrong', `${flowCookie}=${flow}`], ['code=c', `${flowCookie}=${flow}`], [`code=c&state=${state}`, ''], [`code=c&state=${state}`, `${flowCookie}=${old}`], [`code=c&state=${state}`, `${flowCookie}=${flow}; ${flowCookie}=${flow}`], [`code=c&state=${state}`, `${flowCookie}=${seal(sessionCookie, { state, verifier: 'v' }, 600, secret)}`]]) {
    const back = await callback(ask(`/api/stats/callback?${query}`, cookie)); assert.equal(back.headers.get('location'), `${config.origin}/#/stats?error=failed`); assert.equal(cookies(back)[sessionCookie], undefined);
  }
  assert.equal(calls.length, 0);
});
test('S26 a spent code or a refusal gives no session', async () => {
  github.exchange = () => reply({ error: 'bad_verification_code' }); const { to, flow } = begin(), state = to.searchParams.get('state');
  assert.match((await callback(ask(`/api/stats/callback?code=c&state=${state}`, `${flowCookie}=${flow}`))).headers.get('location'), /error=failed$/);
  assert.match((await callback(ask(`/api/stats/callback?error=access_denied&state=${state}`, `${flowCookie}=${flow}`))).headers.get('location'), /error=denied$/);
});
test('S26 a wrong secret has its own message, and the log holds only the reason', async t => {
  const log = t.mock.method(console, 'error', () => {}); const { to, flow } = begin(), state = to.searchParams.get('state');
  const back = () => callback(ask(`/api/stats/callback?code=private-code&state=${state}`, `${flowCookie}=${flow}`));
  github.exchange = () => reply({ error: 'incorrect_client_credentials' }); assert.match((await back()).headers.get('location'), /error=secret$/);
  for (const exchange of [() => reply({ error: 'private_code' }), () => new Response(`access_token=${token}`), () => { throw new Error(token); }, () => reply({ error: 'bad_verification_code' })]) { github.exchange = exchange; assert.match((await back()).headers.get('location'), /error=failed$/); }
  const odd = 'stats sign-in failed: GitHub did not answer as expected';
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [['stats sign-in failed: incorrect_client_credentials'], ['stats sign-in failed: unknown reason'], [odd], [odd], ['stats sign-in failed: bad_verification_code']]);
});
test('S26 a pasted space or line break around a secret does no harm', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') });
  process.env.STATS_GITHUB_SECRET = ` ${secret}\n`; process.env.STATS_COUNTER_KEY = `${key}\n`; const { to, flow } = begin();
  const back = await callback(ask(`/api/stats/callback?code=c&state=${to.searchParams.get('state')}`, `${flowCookie}=${flow}`));
  assert.equal(calls[0].options.body.get('client_secret'), secret); const answer = await (await stats(ask('/api/stats', `${sessionCookie}=${cookies(back)[sessionCookie]}`))).json(); assert.equal(answer.visits.pages, 7);
  assert.equal(calls.find(call => call.url.pathname.endsWith('/stats/hits')).options.headers.authorization, `Bearer ${key}`);
});
test('S26 another address of the site is sent to the main one before the sign-in', () => {
  const response = signIn(new Request('https://preview.example/api/stats/sign-in')); assert.equal(response.headers.get('location'), `${config.origin}/#/stats`); assert.equal(response.headers.get('set-cookie'), null);
});
test('S25 no number is read without a valid session', async () => {
  const good = session(), name = `${sessionCookie}=`, text = good.slice(name.length), changed = name + (text[40] === 'A' ? text.slice(0, 40) + 'B' : text.slice(0, 40) + 'A') + text.slice(41);
  for (const cookie of ['', changed, session({ token }, 60, Date.now() - 61_000), `${name}x`, `${sessionCookie}=${seal(sessionCookie, { token }, 60, 'other secret')}`]) { const response = await stats(ask('/api/stats', cookie)); assert.equal(response.status, 401); assert.deepEqual(await response.json(), { state: 'signed-out' }); }
  assert.equal(calls.length, 0);
});
test('S25 GitHub confirms the owner before any number is read', async () => {
  for (const [user, status] of [[() => reply({}, 401), 401], [() => reply({ id: 1 }), 403], [() => reply({}, 500), 502], [() => { throw new Error('timeout'); }, 502]]) {
    calls = []; github.user = user; const response = await stats(ask('/api/stats', session())); assert.equal(response.status, status); assert.deepEqual(names(), ['/user']); assert.deepEqual(Object.keys(await response.json()), ['state']);
    assert.equal(cookies(response)[sessionCookie], status === 502 ? undefined : '');
  }
});
test('S27 our checks and the release day are not in the total', async () => {
  const response = await stats(ask('/api/stats', session())), body = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(body.downloads, { total: 40, days: [{ day: '2026-12-23', count: 512, release: true }, { day: '2026-12-24', count: 40, release: false }, { day: '2026-12-25', count: 0, release: false }] });
  assert.ok(!JSON.stringify(body).includes(token) && !JSON.stringify(body).includes(key));
  for (const call of calls) if (JSON.stringify(call.options.headers).includes(key)) assert.equal(call.url.origin, config.counter);
});
test('S27 counts visits, copies and sources', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') });
  const { visits } = await (await stats(ask('/api/stats', session({ token }, 60, Date.now())))).json();
  assert.deepEqual(visits, { pages: 7, home: 4, plugin: 3, copies: 2, feedback: 1, plugins: [{ name: 'research-tools', count: 2 }], sources: [{ name: 'Google', count: 2 }], countries: [{ name: 'Google', count: 2 }] });
});
test('S27 one source that is down does not hide the other', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') });
  github.clones = () => reply({}, 403); let body = await (await stats(ask('/api/stats', session({ token }, 60, Date.now())))).json(); assert.equal(body.downloads, null); assert.equal(body.visits.home, 4);
  github.clones = () => reply({ clones: [] }); github.hits = () => reply({}, 429); body = await (await stats(ask('/api/stats', session({ token }, 60, Date.now())))).json(); assert.equal(body.visits, null); assert.deepEqual(body.downloads, { total: 0, days: [] });
});
test('S26 sign-out withdraws the token and works only from the site', async () => {
  assert.equal((await signOut(ask('/api/stats/sign-out', session(), { method: 'POST', headers: { origin: 'https://evil.example' } }))).status, 403); assert.equal(calls.length, 0);
  const response = await signOut(ask('/api/stats/sign-out', session(), { method: 'POST', headers: { origin: config.origin } })); assert.equal(cookies(response)[sessionCookie], ''); assert.equal(calls[0].options.method, 'DELETE');
});
test('S26 sign-out is not claimed until GitHub confirms it', async () => {
  const cookie = session(), leave = () => signOut(ask('/api/stats/sign-out', cookie, { method: 'POST', headers: { origin: config.origin } })), confirm = github.withdraw;
  for (const broken of [() => reply({}, 500), () => { throw new Error('timeout'); }]) { github.withdraw = broken; const response = await leave(); assert.equal(response.status, 502); assert.equal(cookies(response)[sessionCookie], undefined); }
  github.withdraw = confirm; assert.equal((await leave()).status, 200); assert.equal((await stats(ask('/api/stats', cookie))).status, 401);
});
test('S27 every visit number starts when Dec 28 begins in the time zone of the counter', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') });
  const load = async () => { calls = []; await stats(ask('/api/stats', session({ token }, 60, Date.now()))); return calls.filter(call => call.url.origin === config.counter); };
  assert.deepEqual((await load()).map(call => call.url.searchParams.get('start')), Array(3).fill('2026-12-28T08:00:00Z'));
  const local = time => new Date(time).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), start = Date.parse(config.countedStart);
  assert.equal(local(start), config.countedFrom); assert.equal(local(start - 1), '2026-12-27');
  t.mock.timers.setTime(start - 1); assert.equal((await load()).length, 0); t.mock.timers.setTime(start); assert.equal((await load()).length, 3);
});
test('S27 a counter that fails once is asked again, a refused key is not, and the log says why', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') }); const log = t.mock.method(console, 'error', () => {}), soon = setTimeout, waits = []; t.mock.method(globalThis, 'setTimeout', (run, time) => { waits.push(time); return soon(run, 0); });
  const load = async () => (await (await stats(ask('/api/stats', session({ token }, 60, Date.now())))).json()).visits, good = github.hits, asked = () => calls.filter(call => call.url.pathname.endsWith('/hits')).length;
  let first = true; github.hits = () => { if (first) { first = false; return reply({}, 500); } return good(); };
  assert.equal((await load()).pages, 7); assert.equal(asked(), 2); assert.equal(log.mock.callCount(), 0); assert.deepEqual(waits, [1000, 300, 300]);
  calls = []; github.hits = () => reply({}, 401); assert.equal(await load(), null); assert.equal(asked(), 1);
  github.hits = () => reply({}, 503); assert.equal(await load(), null); github.hits = () => { throw new Error(`private ${key}`); }; assert.equal(await load(), null);
  assert.deepEqual(log.mock.calls.map(call => call.arguments), ['Refused', 'status 503', 'Error'].map(reason => [`stats: no answer from the counter: ${reason}`]));
});
test('S27 reads the paths after the first hundred', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T00:00:00Z') });
  const first = Array.from({ length: 100 }, (_, i) => ({ path: `/artifact/${i}`, path_id: i + 1, event: false, count: 1 })); let part = 0;
  github.hits = () => part++ ? reply({ hits: [{ path: 'click-feedback', path_id: 101, event: true, count: 1 }], more: false }) : reply({ hits: first, more: true });
  const { visits } = await (await stats(ask('/api/stats', session({ token }, 60, Date.now())))).json(); assert.equal(visits.feedback, 1); assert.equal(visits.pages, 100);
  assert.equal(calls.filter(call => call.url.pathname.endsWith('/hits'))[1].url.searchParams.get('exclude_paths').split(',').length, 100);
});
test('S26 without its settings the page only says so', async () => {
  for (const missing of ['STATS_GITHUB_SECRET', 'STATS_COUNTER_KEY']) { const saved = process.env[missing]; delete process.env[missing]; const response = await stats(ask('/api/stats', session())); assert.equal(response.status, 503); assert.deepEqual(await response.json(), { state: 'not-set-up' }); assert.equal(signIn(ask('/api/stats/sign-in')).headers.get('location'), `${config.origin}/#/stats`); process.env[missing] = saved; }
  assert.equal(calls.length, 0);
});
