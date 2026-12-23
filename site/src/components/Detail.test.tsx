import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Detail } from './Detail';
import { entry } from '../fixtures';
it('loads the body using the same colon-separated filename emitted by the indexer', async () => {
  const fetcher = vi.fn(async (_url: string) => ({ ok:true, json:async () => ({body:'# Loaded documentation'}) }));
  vi.stubGlobal('fetch',fetcher); render(<Detail entry={entry()} />);
  expect(screen.getByText('/plugin marketplace add MarinaKam/dev-digest-ai-marketplace')).toBeVisible();
  expect(await screen.findByRole('heading',{name:'Loaded documentation'})).toBeVisible();
  expect(fetcher.mock.calls[0]?.[0]).toBe(`${import.meta.env.BASE_URL}bodies/plugin:architecture-review.json`);
});
