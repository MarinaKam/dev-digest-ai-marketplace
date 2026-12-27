// @vitest-environment-options {"url":"https://marinakam.github.io/dev-digest-ai-marketplace/"}
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setCounting, trackCopy, copyEvent, enabled, externalReferrer, hitUrl, linkEvent, screenPath } from './analytics';
import { App } from './App';
import { parseRoute } from './router';
import { en } from './i18n/en';
import { catalog, entry } from './fixtures';

const secret = 'zebra-secret-query';
let beacon: ReturnType<typeof vi.fn>;
const hits = () => beacon.mock.calls.map(([url]) => new URL(url as string).searchParams);
const paths = () => hits().map(query => query.get('p'));
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); beacon = vi.fn(() => true); vi.stubEnv('PROD', true); vi.stubEnv('BASE_URL', '/dev-digest-ai-marketplace/'); setCounting(true);
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.endsWith('/index.json') ? { entries: catalog.entries } : url.endsWith('/releases.json') ? [] : url.endsWith('/stats.json') ? catalog.stats : { body: 'text' } })));
});
afterEach(() => vi.unstubAllEnvs());

it('S19 maps only known screens, without search text', () => {
  const entries = [entry()];
  expect(screenPath(parseRoute(`#/search?q=${secret}`), entries)).toBe('/search');
  expect(screenPath(parseRoute('#/'), entries)).toBe('/');
  expect(screenPath(parseRoute(`#/plugin/${entries[0].name}`), entries)).toBe(`/plugin/${entries[0].name}`);
  expect(screenPath(parseRoute(`#/plugin/${secret}`), entries)).toBeNull();
  expect(screenPath(parseRoute(`#/${secret}`), entries)).toBeNull();
  expect(screenPath(parseRoute('#/visits/off'), entries)).toBeNull();
});
it('S20 names copy events by plugin and ignores other commands', () => {
  expect(copyEvent(en.marketplaceAdd)).toBe('copy-add-marketplace');
  expect(copyEvent(en.installCommand('research-tools'))).toBe('copy-install-research-tools');
  expect(copyEvent(en.projectInstallCommand('research-tools'))).toBe('copy-install-research-tools');
  expect(copyEvent(en.updateCommand('research-tools'))).toBeNull();
  expect(copyEvent(en.uninstallCommand('research-tools'))).toBeNull();
});
it('S20 tells feedback from other GitHub links', () => {
  expect(linkEvent(en.feedbackUrl('research-tools'))).toBe('click-feedback');
  expect(linkEvent(en.repository)).toBe('click-github');
  expect(linkEvent('https://github.com/someone/else')).toBeNull();
});
it('S19 keeps the source address without its query and drops the catalog itself', () => {
  expect(externalReferrer(`https://example.com/post?q=${secret}`)).toBe('https://example.com/post');
  expect(externalReferrer(`${location.origin}${import.meta.env.BASE_URL}`)).toBe('');
  expect(externalReferrer('')).toBe('');
});
it('S19 sends the path as the title', () => {
  const url = new URL(hitUrl({ path: '/search' }, 'code'));
  expect(url.host).toBe('code.goatcounter.com');
  expect([...url.searchParams.keys()].sort()).toEqual(['p', 'rnd', 's', 't']);
  expect(url.searchParams.get('t')).toBe('/search');
});
it('S19 counts each screen once and never sends the search text', async () => {
  location.hash = '#/'; render(<App />);
  await waitFor(() => expect(paths()).toEqual(['/']));
  location.hash = `#/search?q=${secret}`; await waitFor(() => expect(paths()).toEqual(['/', '/search']));
  location.hash = '#/search?q=architecture'; expect(await screen.findByRole('heading', { name: 'Results for “architecture”' })).toBeVisible(); expect(paths()).toEqual(['/', '/search']);
  location.hash = `#/plugin/${secret}`; expect(await screen.findByText(en.notFound)).toBeVisible();
  location.hash = `#/artifact/${secret}`; await waitFor(() => expect(screen.getByText(en.notFound)).toBeVisible());
  location.hash = '#/plugin/architecture-review'; await waitFor(() => expect(paths()).toHaveLength(3));
  location.hash = '#/'; await waitFor(() => expect(paths()).toEqual(['/', '/search', '/plugin/architecture-review', '/']));
  expect(JSON.stringify(beacon.mock.calls)).not.toContain(secret);
});
it('S19 sends the source once, without its query', async () => {
  vi.spyOn(document, 'referrer', 'get').mockReturnValue(`https://example.com/post?q=${secret}`); location.hash = '#/'; render(<App />);
  await waitFor(() => expect(paths()).toEqual(['/'])); location.hash = '#/whats-new'; await waitFor(() => expect(paths()).toHaveLength(2));
  expect(hits().map(query => query.get('r'))).toEqual(['https://example.com/post', null]);
});
it('S21 falls back to one image request when the beacon is refused', async () => {
  beacon.mockReturnValue(false); const images: string[] = []; vi.stubGlobal('Image', class { set src(url: string) { images.push(url); } });
  location.hash = `#/search?q=${secret}`; render(<App />); await waitFor(() => expect(images).toHaveLength(1));
  expect(new URL(images[0]).searchParams.get('p')).toBe('/search'); expect(images[0]).not.toContain(secret);
});
it('S20 ignores a copied command for a plugin that is not in the catalog', async () => {
  location.hash = '#/'; render(<App />); await waitFor(() => expect(paths()).toEqual(['/']));
  trackCopy(`claude plugin install ${secret}@marketplace`); expect(paths()).toEqual(['/']);
});
it('S20 S23 sends copy, feedback and GitHub events, and nothing for a failed copy', async () => {
  const user = userEvent.setup(); location.hash = '#/plugin/architecture-review'; render(<App />);
  document.addEventListener('click', e => { if ((e.target as Element).closest('a[href^=http]')) e.preventDefault(); });
  const [add, install] = await screen.findAllByRole('button', { name: en.copyCommand }); beacon.mockClear();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied')).mockResolvedValue();
  await user.click(add); expect(paths()).toEqual([]);
  await user.click(add); await user.click(install); await user.click(screen.getByRole('link', { name: en.pluginFeedback })); await user.click(screen.getAllByRole('link', { name: en.github })[0]);
  expect(paths()).toEqual(['copy-add-marketplace', 'copy-install-architecture-review', 'click-feedback', 'click-github']);
  expect(hits().every(query => query.get('e') === 'true')).toBe(true);
  expect(new URL((screen.getByRole('link', { name: en.pluginFeedback }) as HTMLAnchorElement).href).searchParams.get('plugin')).toBe('architecture-review');
});
it('S21 a throwing counter leaves the catalog usable', async () => {
  beacon.mockImplementation(() => { throw new Error('blocked'); }); location.hash = '#/plugin/architecture-review'; render(<App />);
  expect(await screen.findByRole('heading', { name: 'architecture-review' })).toBeVisible(); expect(beacon).toHaveBeenCalled();
});
it('S22 the visits link stops and resumes counting in this browser', async () => {
  location.hash = '#/visits/off'; render(<App />); expect(await screen.findByText(en.visitsOff)).toBeVisible(); expect(localStorage.getItem('catalog-visits')).toBe('off');
  location.hash = '#/'; expect(await screen.findByText(en.eyebrow)).toBeVisible(); expect(beacon).not.toHaveBeenCalled();
  location.hash = '#/visits/on'; expect(await screen.findByText(en.visitsOn)).toBeVisible();
  location.hash = '#/whats-new'; await waitFor(() => expect(paths()).toEqual(['/whats-new']));
});
it('S22 works while the catalog is loading and after it failed to load', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))); location.hash = '#/'; const loading = render(<App />); expect(screen.getByText(en.loading)).toBeVisible();
  location.hash = '#/visits/off'; expect(await screen.findByText(en.visitsOff)).toBeVisible(); expect(enabled()).toBe(false); loading.unmount(); setCounting(true);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline'))); location.hash = '#/'; render(<App />); expect(await screen.findByText(en.loadError)).toBeVisible();
  location.hash = '#/visits/off'; expect(await screen.findByText(en.visitsOff)).toBeVisible(); expect(enabled()).toBe(false);
});
it('S22 an opt-out that cannot be saved survives a reload of the tab, or lasts for the page', async () => {
  const write = Storage.prototype.setItem;
  const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) { if (this === localStorage) throw new Error('quota'); write.call(this, key, value); });
  location.hash = '#/visits/off'; render(<App />); expect(await screen.findByText(en.visitsOffTab)).toBeVisible();
  vi.resetModules(); expect((await import('./analytics')).enabled()).toBe(false);
  setCounting(true); expect(enabled()).toBe(true);
  spy.mockImplementation(() => { throw new Error('quota'); }); expect(setCounting(false)).toBe(false); expect(enabled()).toBe(false);
});
it('S22 an opt-out in another tab stops this one', () => { setCounting(true); localStorage.setItem('catalog-visits', 'off'); expect(enabled()).toBe(false); });
it('S21 is off without a code, in development, for automation, in a frame and when the choice is unreadable', async () => {
  expect(enabled()).toBe(true); expect(enabled('')).toBe(false);
  vi.stubEnv('PROD', false); expect(enabled()).toBe(false); vi.stubEnv('PROD', true);
  const at = (url: string) => { const { origin, pathname, hash } = new URL(url); vi.stubGlobal('location', { origin, pathname, hash }); return enabled(); };
  expect(at('https://devdigest-marketplace.vercel.app/')).toBe(true); expect(at('https://marinakam.github.io/dev-digest-ai-marketplace/index.html')).toBe(true);
  for (const url of ['https://devdigest-marketplace-git-branch.vercel.app/', 'https://marinakam.github.io/another-project/', 'https://marinakam.github.io/dev-digest-ai-marketplace/preview/', 'http://localhost:4173/dev-digest-ai-marketplace/']) expect(at(url)).toBe(false);
  vi.stubGlobal('location', window.document.location);
  Object.defineProperty(navigator, 'webdriver', { value: true, configurable: true }); expect(enabled()).toBe(false); Reflect.deleteProperty(navigator, 'webdriver');
  vi.stubGlobal('self', {}); expect(enabled()).toBe(false); vi.stubGlobal('self', window);
  vi.resetModules(); const fresh = await import('./analytics'); expect(fresh.enabled()).toBe(true);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); }); expect(fresh.enabled()).toBe(false);
});
