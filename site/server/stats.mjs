import { config } from './config.mjs';
import { challenge, clearCookie, flowCookie, flowSeconds, randomText, readCookie, sameText, seal, sessionCookie, sessionSeconds, setCookie, unseal } from './session.mjs';
import { downloads, exchangeCode, isOwner, NotExchanged, Refused, revoke, visits } from './sources.mjs';

const secrets = () => ({ github: (process.env.STATS_GITHUB_SECRET ?? '').trim(), counter: (process.env.STATS_COUNTER_KEY ?? '').trim() });
const ready = () => Boolean(config.clientId && secrets().github && secrets().counter);
function headers(cookies) { const all = new Headers({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); for (const cookie of cookies) all.append('set-cookie', cookie); return all; }
function answer(status, body, ...cookies) { const all = headers(cookies); all.set('content-type', 'application/json'); return new Response(JSON.stringify(body), { status, headers: all }); }
function go(location, ...cookies) { const all = headers(cookies); all.set('location', location); return new Response(null, { status: 302, headers: all }); }
const page = (error = '') => `${config.origin}/#/stats${error && `?error=${error}`}`;
const cookieOf = (request, name) => readCookie(request.headers.get('cookie'), name);

export function signIn(request) {
  // The cookie belongs to one address, so any other address of the site is sent there first.
  if (!ready() || new URL(request.url).host !== new URL(config.origin).host) return go(page());
  const flow = { state: randomText(), verifier: randomText() };
  const query = new URLSearchParams({ client_id: config.clientId, redirect_uri: `${config.origin}/api/stats/callback`, state: flow.state, code_challenge: challenge(flow.verifier), code_challenge_method: 'S256' });
  return go(`https://github.com/login/oauth/authorize?${query}`, setCookie(flowCookie, seal(flowCookie, flow, flowSeconds, secrets().github), flowSeconds));
}

export async function callback(request) {
  const done = clearCookie(flowCookie);
  if (!ready()) return go(page(), done);
  const { github: secret } = secrets(), query = new URL(request.url).searchParams, flow = unseal(flowCookie, cookieOf(request, flowCookie), secret);
  if (!flow || !sameText(query.get('state') ?? '', flow.state)) return go(page('failed'), done);
  if (!query.get('code')) return go(page('denied'), done);
  try {
    const { token, seconds } = await exchangeCode({ code: query.get('code'), verifier: flow.verifier, secret });
    if (!await isOwner(token)) { await revoke(token, secret).catch(() => {}); return go(page('other'), done); }
    const life = Math.min(seconds, sessionSeconds);
    return go(page(), done, setCookie(sessionCookie, seal(sessionCookie, { token }, life, secret), life));
  } catch (error) {
    // Only a fixed text goes to the log: no code, token or secret.
    const reason = error instanceof NotExchanged ? error.message : 'GitHub did not answer as expected';
    console.error(`stats sign-in failed: ${reason}`);
    return go(page(reason === 'incorrect_client_credentials' ? 'secret' : 'failed'), done);
  }
}

export async function stats(request) {
  if (!ready()) return answer(503, { state: 'not-set-up' });
  const { github: secret, counter } = secrets(), session = unseal(sessionCookie, cookieOf(request, sessionCookie), secret);
  if (!session) return answer(401, { state: 'signed-out' }, clearCookie(sessionCookie));
  // GitHub confirms the account every time, before any number is read, so a withdrawn access ends at once.
  try { if (!await isOwner(session.token)) return answer(403, { state: 'other' }, clearCookie(sessionCookie)); }
  catch (error) { return error instanceof Refused ? answer(401, { state: 'signed-out' }, clearCookie(sessionCookie)) : answer(502, { state: 'retry' }); }
  // The log gets the status or the kind of the error, never its text.
  const orNull = (name, promise) => promise.catch(error => { console.error(`stats: no answer from ${name}: ${/^status \d{3}$/.test(error.message) ? error.message : error.constructor.name}`); return null; });
  const [fromGitHub, fromCounter] = await Promise.all([orNull('GitHub', downloads(session.token)), orNull('the counter', visits(counter))]);
  return answer(200, { state: 'ok', countedFrom: config.countedFrom, downloads: fromGitHub, visits: fromCounter });
}

export async function signOut(request) {
  if (request.headers.get('origin') !== config.origin) return answer(403, { state: 'refused' });
  const { github: secret } = secrets(), session = secret && unseal(sessionCookie, cookieOf(request, sessionCookie), secret);
  // GitHub forgets the token too, so a copied cookie is worth nothing.
  try { if (session) await revoke(session.token, secret); } catch { return answer(502, { state: 'retry' }); }
  return answer(200, { state: 'signed-out' }, clearCookie(sessionCookie));
}
