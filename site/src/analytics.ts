import { useEffect, useRef } from 'react';
import { en } from './i18n/en';
import type { Entry } from './types';
import type { parseRoute } from './router';

// The public GoatCounter code of the catalog: https://marie-kam.goatcounter.com
const siteCode = 'marie-kam';
// Both public addresses are counted. Previews have other addresses and are not.
// The second one also has the server part of the stats page.
export const serverSite = 'https://devdigest-marketplace.vercel.app/';
const published = ['https://marinakam.github.io/dev-digest-ai-marketplace/', serverSite];
const optOutKey = 'catalog-visits';
type Route = ReturnType<typeof parseRoute>;
type Hit = { path: string; event?: boolean; referrer?: string };

// Set only when neither storage accepts the opt-out; it then lasts until the page is closed.
let offInMemory = false;
// If the saved choice cannot be read, the visitor may have opted out, so nothing is counted.
function optedOut() { if (offInMemory) return true; try { return localStorage.getItem(optOutKey) === 'off' || sessionStorage.getItem(optOutKey) === 'off'; } catch { return true; } }
// Returns false when an opt-out holds only for this tab.
export function setCounting(on: boolean) {
  offInMemory = false;
  if (on) { try { localStorage.removeItem(optOutKey); sessionStorage.removeItem(optOutKey); } catch { /* unreadable storage already stops counting */ } return true; }
  try { localStorage.setItem(optOutKey, 'off'); return true; } catch { /* fall back to this tab */ }
  try { sessionStorage.setItem(optOutKey, 'off'); } catch { offInMemory = true; }
  return false;
}

export function enabled(code = siteCode) {
  return code !== '' && import.meta.env.PROD && published.includes(location.origin + location.pathname.replace(/index\.html$/, '')) && !navigator.webdriver && window.top === window.self && !optedOut();
}

// Built by hand instead of loading count.js: that script also sends location.search and the page title.
export function hitUrl({ path, event = false, referrer = '' }: Hit, code = siteCode) {
  const query = new URLSearchParams({ p: path, t: path, s: String(window.screen.width), rnd: Math.random().toString(36).slice(2, 7) });
  if (event) query.set('e', 'true');
  if (referrer) query.set('r', referrer);
  return `https://${code}.goatcounter.com/count?${query}`;
}
export function send(hit: Hit) {
  if (!enabled()) return;
  try { const url = hitUrl(hit); if (!navigator.sendBeacon?.(url)) new Image().src = url; } catch { /* counting must never affect the catalog */ }
}

// Only names that exist in the catalog leave the page, so a mistyped or crafted link is never reported.
export function screenPath(route: Route, entries: Entry[]) {
  switch (route.page) {
    case 'home': return '/';
    case 'search': case 'whats-new': case 'getting-started': return `/${route.page}`;
    case 'plugin': return entries.some(e => e.kind === 'plugin' && e.name === route.id) ? `/plugin/${route.id}` : null;
    case 'artifact': return entries.some(e => e.kind !== 'plugin' && e.id === route.id) ? `/artifact/${route.id}` : null;
    default: return null;
  }
}
export function copyEvent(command: string) {
  if (command === en.marketplaceAdd) return 'copy-add-marketplace';
  const plugin = command.match(/ plugin install ([\w-]+)@|^\/plugin install ([\w-]+)@/);
  return plugin ? `copy-install-${plugin[1] ?? plugin[2]}` : null;
}
let pluginNames: string[] = [];
export function trackCopy(command: string) { const path = copyEvent(command); if (path === 'copy-add-marketplace' || path && pluginNames.includes(path.slice('copy-install-'.length))) send({ path, event: true }); }
export function linkEvent(href: string) {
  if (href.startsWith(`${en.repository}/issues/new`)) return 'click-feedback';
  return href === en.repository || href.startsWith(`${en.repository}/`) ? 'click-github' : null;
}
// Where the visit came from, without the query of that address. Moves inside the catalog are not a source.
export function externalReferrer(referrer: string) {
  try { const url = new URL(referrer), from = url.origin + url.pathname; return from.startsWith(location.origin + import.meta.env.BASE_URL) ? '' : from; } catch { return ''; }
}

export function useAnalytics(route: Route, entries?: Entry[]) {
  const path = entries ? screenPath(route, entries) : null, first = useRef(true);
  useEffect(() => { pluginNames = (entries ?? []).filter(e => e.kind === 'plugin').map(e => e.name); }, [entries]);
  useEffect(() => {
    if (!path) return;
    send({ path, referrer: first.current ? externalReferrer(document.referrer) : '' });
    first.current = false;
  }, [path]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.type === 'auxclick' && e.button !== 1) return;
      const link = e.target instanceof Element ? e.target.closest('a') : null, event = link && linkEvent(link.href);
      if (event) send({ path: event, event: true });
    };
    document.addEventListener('click', click); document.addEventListener('auxclick', click);
    return () => { document.removeEventListener('click', click); document.removeEventListener('auxclick', click); };
  }, []);
}
