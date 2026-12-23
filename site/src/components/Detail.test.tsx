import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Detail } from './Detail';
import { entry } from '../fixtures';
import { en } from '../i18n/en';
it('loads the body using the same colon-separated filename emitted by the indexer', async () => {
  const fetcher = vi.fn(async (_url: string) => ({ ok:true, json:async () => ({body:'# Loaded documentation'}) }));
  vi.stubGlobal('fetch',fetcher); render(<Detail entry={entry()} />);
  expect(screen.getByText('/plugin marketplace add MarinaKam/dev-digest-ai-marketplace')).toBeVisible();
  expect(await screen.findByRole('heading',{name:'Loaded documentation'})).toBeVisible();
  expect(fetcher.mock.calls[0]?.[0]).toBe(`${import.meta.env.BASE_URL}bodies/plugin:architecture-review.json`);
});

it('resolves detail links against the source on main without replacing the catalog hash route', async () => {
  const source = 'plugins/engineering-paved-path/skills/react-best-practices/SKILL.md';
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ body: '[Examples](examples.md) [Parent](../README.md#intro) [Section](#rules) [External](https://example.com/) <a href="javascript:alert(1)" onclick="alert(1)">Unsafe</a>' }) })));
  location.hash = '#/artifact/skill:engineering-paved-path:react-best-practices';
  const route = location.hash;
  render(<Detail entry={entry({ kind: 'skill', source })} />);
  const examples = await screen.findByRole('link', { name: 'Examples' });
  const base = `${en.repository}/blob/main/`;
  expect(examples).toHaveAttribute('href', base + source.replace('SKILL.md', 'examples.md'));
  expect(screen.getByRole('link', { name: 'Parent' })).toHaveAttribute('href', base + 'plugins/engineering-paved-path/skills/README.md#intro');
  expect(screen.getByRole('link', { name: 'Section' })).toHaveAttribute('href', base + source + '#rules');
  expect(screen.getByRole('link', { name: 'External' })).toHaveAttribute('href', 'https://example.com/');
  expect(screen.getByText('Unsafe')).not.toHaveAttribute('href');
  expect(screen.getByText('Unsafe')).not.toHaveAttribute('onclick');
  // Observe the browser's navigation target without leaving the test document.
  let target = '';
  examples.addEventListener('click', event => { event.preventDefault(); target = (event.currentTarget as HTMLAnchorElement).href; });
  examples.click();
  expect(target).toBe(base + source.replace('SKILL.md', 'examples.md'));
  expect(location.hash).toBe(route);
});

it('uses README, compatibility and changelog source files for plugin documentation', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ body: '[Guide](skills/guide/SKILL.md)', changelog: '[Release](#release)' }) })));
  render(<Detail entry={entry({ compatibility: '[Compatibility](#requirements)' })} />);
  const base = `${en.repository}/blob/main/plugins/architecture-review/`;
  expect(await screen.findByRole('link', { name: 'Guide' })).toHaveAttribute('href', base + 'skills/guide/SKILL.md');
  expect(screen.getByRole('link', { name: 'Compatibility' })).toHaveAttribute('href', base + 'COMPATIBILITY.md#requirements');
  expect(screen.getByRole('link', { name: 'Release' })).toHaveAttribute('href', base + 'CHANGELOG.md#release');
});
