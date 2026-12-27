import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { en } from './i18n/en';
import { catalog } from './fixtures';
function mockCatalog(empty = false) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ok:true,json:async () => url.endsWith('/index.json') ? {entries:empty?[]:catalog.entries} : url.endsWith('/releases.json') ? [] : catalog.stats})));
}
it('S11 loading, error, retry and empty catalog remain distinct', async () => {
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {}))); const mounted = render(<App />); expect(screen.getByText(en.loading)).toBeVisible(); mounted.unmount();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline'))); render(<App />); expect(await screen.findByText(en.loadError)).toBeVisible();
  mockCatalog(true); await userEvent.click(screen.getByRole('button',{name:en.retry})); expect(await screen.findByText(en.empty)).toBeVisible(); expect(screen.queryByText(en.loadError)).toBeNull();
});
it('S11 no results is distinct from empty catalog', async () => { location.hash = '#/search?q=zzzzzzzz'; mockCatalog(); render(<App />); expect(await screen.findByText(en.noResults)).toBeVisible(); expect(screen.queryByText(en.empty)).toBeNull(); });
it('unknown IDs render not found and Ctrl+K opens and closes the palette', async () => {
  const user = userEvent.setup(); location.hash = '#/plugin/missing'; mockCatalog(); render(<App />); expect(await screen.findByText(en.notFound)).toBeVisible();
  const trigger = screen.getByRole('button',{name:en.palette}); trigger.focus(); await user.keyboard('{Control>}k{/Control}'); expect(screen.getByRole('dialog')).toBeVisible(); await user.keyboard('{Escape}'); await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull()); expect(trigger).toHaveFocus();
});
it('theme toggles and is remembered', async () => { localStorage.clear(); mockCatalog(); render(<App />); await userEvent.click(screen.getByRole('button',{name:en.light})); expect(document.documentElement.dataset.theme).toBe('light'); expect(localStorage.getItem('catalog-theme')).toBe('light'); });
it('query titles and both search fields follow submitted searches and route changes', async () => {
  const user = userEvent.setup(); location.hash = '#/search?q=architecture&kind=plugin'; mockCatalog(); render(<App />);
  expect(await screen.findByRole('heading', { name: 'Results for “architecture”' })).toBeVisible();
  const fields = screen.getAllByRole('textbox', { name: en.search });
  expect(fields).toHaveLength(2); fields.forEach(field => expect(field).toHaveValue('architecture'));
  await user.clear(fields[0]); await user.type(fields[0], 'guidance{Enter}');
  expect(await screen.findByRole('heading', { name: 'Results for “guidance”' })).toBeVisible();
  expect(new URLSearchParams(location.hash.split('?')[1]).get('kind')).toBe('plugin');
  screen.getAllByRole('textbox', { name: en.search }).forEach(field => expect(field).toHaveValue('guidance'));
  location.hash = '#/search?q=architecture';
  await waitFor(() => screen.getAllByRole('textbox', { name: en.search }).forEach(field => expect(field).toHaveValue('architecture')));
  location.hash = '#/search';
  expect(await screen.findByRole('heading', { name: 'All artifacts' })).toBeVisible();
  screen.getAllByRole('textbox', { name: en.search }).forEach(field => expect(field).toHaveValue(''));
});
it('the page names its author and links to the portfolio', async () => {
  location.hash = '#/'; mockCatalog(); render(<App />); await screen.findByText(en.hero, { exact: false });
  expect(document.title).toContain(en.author);
  const links = screen.getAllByRole('link', { name: `${en.author} ${en.newTab}` }); expect(links).toHaveLength(2);
  links.forEach(link => { expect(link).toHaveAttribute('href', en.portfolio); expect(link).toHaveAttribute('target', '_blank'); });
});
it('a filter dropdown writes the URL, All clears it, and no bare select is left', async () => {
  const user = userEvent.setup(); location.hash = '#/search?sort=name'; mockCatalog(); const { container } = render(<App />);
  const type = await screen.findByRole('combobox', { name: en.kindLabel }); expect(type).toHaveTextContent(en.all);
  expect(screen.getByRole('combobox', { name: en.sort })).toHaveTextContent(en.name); expect(container.querySelector('select')).toBeNull();
  await user.click(type); await user.click(screen.getByRole('option', { name: en.kinds.plugin }));
  await waitFor(() => expect(type).toHaveTextContent(en.kinds.plugin)); expect(location.hash).toBe('#/search?sort=name&kind=plugin');
  expect(type).toHaveFocus(); await user.keyboard('{Enter}{Home}{Enter}');
  await waitFor(() => expect(type).toHaveTextContent(en.all)); expect(location.hash).toBe('#/search?sort=name');
});
it('Ctrl+K stays quiet while a dropdown is open and Escape gives the focus back', async () => {
  const user = userEvent.setup(); location.hash = '#/search'; mockCatalog(); render(<App />);
  const sort = await screen.findByRole('combobox', { name: en.sort }); sort.focus(); await user.keyboard('{Enter}'); expect(screen.getByRole('listbox')).toBeVisible();
  for (const mod of [{ ctrlKey: true }, { metaKey: true }]) { expect(fireEvent.keyDown(document.activeElement!, { key: 'k', ...mod })).toBe(false); expect(screen.queryByRole('dialog', { hidden: true })).toBeNull(); }
  await user.keyboard('{Escape}'); await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull()); expect(sort).toHaveFocus();
  for (const mod of [{ ctrlKey: true }, { metaKey: true }]) { fireEvent.keyDown(sort, { key: 'k', ...mod }); expect(screen.getByRole('dialog')).toBeVisible(); await user.keyboard('{Escape}'); }
});
it.each(['', 'bogus'])('an unusable sort "%s" in the URL shows the default, and an unknown filter can be cleared', async sort => {
  const user = userEvent.setup(); location.hash = `#/search?sort=${sort}&kind=__all__`; mockCatalog(); render(<App />);
  expect(await screen.findByRole('combobox', { name: en.sort })).toHaveTextContent(en.relevance);
  const type = screen.getByRole('combobox', { name: en.kindLabel }); expect(type).toHaveTextContent('__all__');
  await user.click(type); await user.click(screen.getByRole('option', { name: en.all }));
  await waitFor(() => expect(type).toHaveTextContent(en.all)); expect(new URLSearchParams(location.hash.split('?')[1]).has('kind')).toBe(false);
});
