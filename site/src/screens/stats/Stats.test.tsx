// @vitest-environment-options {"url":"https://devdigest-marketplace.vercel.app/"}
import { beforeEach, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { serverSite } from '../../analytics';
import { en } from '../../i18n/en';
// @ts-expect-error The server module is plain JavaScript.
import { config } from '../../../server/config.mjs';
import { Stats, type Numbers } from './Stats';

const numbers: Numbers = {
  countedFrom: '2026-12-28',
  downloads: { days: [{ day: '2026-12-23', count: 472, release: true }, { day: '2026-12-24', count: 43, release: false }] },
  visits: { pages: 9, home: 4, plugin: 3, copies: 2, feedback: 0, plugins: [{ name: 'research-tools', count: 2 }], sources: [{ name: '', count: 4 }], countries: [] },
};
let reply: ReturnType<typeof vi.fn>;
const body = (value: object, ok = true) => ({ ok, json: async () => value });
beforeEach(() => { reply = vi.fn(async () => body({ state: 'ok', ...numbers })); vi.stubGlobal('fetch', reply); });

it('S25 uses the same address as the server part', () => expect(new URL(serverSite).origin).toBe(config.origin));
it('S25 shows the numbers and hides them after sign-out', async () => {
  render(<Stats problem={null} />);
  expect(await screen.findByText('43')).toBeVisible();
  expect(screen.getByText(en.stats.releaseDay)).toBeVisible(); expect(screen.getByText('research-tools')).toBeVisible(); expect(screen.getByText(en.stats.direct)).toBeVisible();
  reply.mockResolvedValue(body({ state: 'signed-out' }));
  await userEvent.click(screen.getByRole('button', { name: en.stats.signOut }));
  expect(await screen.findByRole('link', { name: en.stats.signIn })).toHaveAttribute('href', '/api/stats/sign-in');
  expect(screen.queryByText('43')).toBeNull();
});
it('S27 leads with what people did and shows downloads last, without a total', async () => {
  const days = [...numbers.downloads!.days, { day: '2026-12-25', count: 5, release: false }];
  reply.mockResolvedValue(body({ state: 'ok', ...numbers, downloads: { days } })); const { container } = render(<Stats problem={null} />); await screen.findByText('43');
  expect([...container.querySelectorAll('.number')].map(card => [card.querySelector('span')!.textContent, card.querySelector('strong')!.textContent])).toEqual([[en.stats.pages, '9'], [en.stats.copies, '2']]);
  expect(screen.getAllByRole('heading').at(-1)).toHaveTextContent(en.stats.byDay); expect(screen.getByText(en.stats.byDayNote)).toBeVisible();
  expect(container.textContent).not.toMatch(/48|520/);
});
it('S27 the list of days starts with the first download', async () => {
  const days = [{ day: '2026-12-21', count: 0, release: false }, ...numbers.downloads!.days, { day: '2026-12-25', count: 0, release: false }];
  reply.mockResolvedValue(body({ state: 'ok', ...numbers, downloads: { days } })); render(<Stats problem={null} />);
  expect(await screen.findByText('Dec 23')).toBeVisible(); expect(screen.queryByText('Dec 21')).toBeNull(); expect(screen.getByText('Dec 25')).toBeVisible();
});
it('S25 asks again when the Back button restores the page', async () => {
  render(<Stats problem={null} />); await screen.findByText('43');
  reply.mockResolvedValue(body({ state: 'signed-out' }));
  dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  expect(await screen.findByText(en.stats.signedOut)).toBeVisible(); expect(screen.queryByText('43')).toBeNull();
});
it('S25 a late answer does not bring the numbers back after sign-out', async () => {
  let late = (_: unknown) => {}; render(<Stats problem={null} />); await screen.findByText('43');
  reply.mockImplementationOnce(() => new Promise(done => { late = done; }));
  for (let i = 0; i < 2; i++) dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  await userEvent.click(await screen.findByRole('button', { name: en.stats.signOut })); await screen.findByText(en.stats.signedOut);
  await act(async () => late(body({ state: 'ok', ...numbers }))); expect(screen.queryByText('43')).toBeNull();
});
it('S26 does not claim a sign-out that failed', async () => {
  render(<Stats problem={null} />); await screen.findByText('43'); reply.mockResolvedValue(body({ state: 'retry' }, false));
  await userEvent.click(screen.getByRole('button', { name: en.stats.signOut })); expect(await screen.findByRole('alert')).toHaveTextContent(en.stats.signOutFailed);
});
it('S26 says why the sign-in failed and ignores unknown reasons', async () => {
  reply.mockResolvedValue(body({ state: 'signed-out' }));
  for (const problem of ['other', 'secret', 'failed']) { const { unmount } = render(<Stats problem={problem} />); const alert = await screen.findByRole('alert'); expect(alert).toBeVisible(); expect(alert).toHaveTextContent(en.stats.problems[problem]!); expect(screen.getByRole('heading')).toHaveTextContent(en.stats.signInFailed); unmount(); }
  render(<Stats problem="constructor" />); expect(await screen.findByText(en.stats.signedOutHint)).toBeVisible();
});
it('S27 shows one source when the other is down', async () => {
  reply.mockResolvedValue(body({ state: 'ok', ...numbers, downloads: null }));
  render(<Stats problem={null} />); expect(await screen.findByText(en.stats.gitHubDown)).toBeVisible(); expect(screen.getByText('9')).toBeVisible();
});
it('S27 shows the downloads when the visit counter is down', async () => {
  reply.mockResolvedValue(body({ state: 'ok', ...numbers, visits: null }));
  render(<Stats problem={null} />); expect(await screen.findByText(en.stats.counterDown)).toBeVisible(); expect(screen.getByText('43')).toBeVisible(); expect(screen.getAllByText('—')).toHaveLength(2);
});
it.each([['not-set-up', en.stats.notSetUp], ['retry', en.stats.retry]])('S26 handles %s', async (state, message) => {
  reply.mockResolvedValue(body({ state }, false)); render(<Stats problem={null} />); expect(await screen.findByText(message)).toBeVisible();
});
