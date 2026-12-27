import { expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Home } from './screens/home/Home';
import { GettingStarted } from './screens/getting-started/GettingStarted';
import { catalog, entry } from './fixtures';
import { en } from './i18n/en';

it('home shows at least six useful keywords with frequent keywords first', () => {
  const entries = [entry({ keywords: [' ', 'best', 'practices', 'architecture', 'testing', 'zod', 'python', 'typescript', 'review', 'react'] }), entry({ id: 'second', keywords: ['react', 'best', 'practices'] })];
  const { container } = render(<Home catalog={{ ...catalog, entries }} />);
  const chips = [...container.querySelectorAll('.hero .chips a')];
  expect(chips.length).toBeGreaterThanOrEqual(6);
  expect(chips[0]).toHaveTextContent('#react');
  expect(chips.map(chip => chip.textContent)).not.toEqual(expect.arrayContaining(['#best', '#practices']));
  expect(chips.map(chip => chip.textContent)).not.toContain('# ');
});

it('getting started copies the short add command and defaults to the project install for sdd-engineering', async () => {
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(<GettingStarted entries={[entry(), entry({ id: 'plugin:sdd-engineering', name: 'sdd-engineering' })]} />);
  const command = screen.getByText('/plugin marketplace add MarinaKam/dev-digest-ai-marketplace');
  await user.click(within(command.parentElement!).getByRole('button'));
  expect(copy).toHaveBeenCalledWith('/plugin marketplace add MarinaKam/dev-digest-ai-marketplace');
  expect(screen.getByLabelText(en.choosePlugin)).toHaveTextContent('sdd-engineering'); expect(document.querySelector('select')).toBeNull();
  expect(screen.getByText('claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project')).toBeVisible();
  await user.click(screen.getByLabelText(en.choosePlugin)); await user.click(screen.getByRole('option', { name: 'architecture-review' }));
  expect(screen.getByText('claude plugin install architecture-review@dev-digest-ai-marketplace --scope project')).toBeVisible();
});

it('rollback copies the reviewed stable catalog URL', async () => {
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(<GettingStarted entries={[entry(), entry({ id: 'plugin:sdd-engineering', name: 'sdd-engineering' })]} />);
  const expected = '/plugin marketplace add https://raw.githubusercontent.com/MarinaKam/dev-digest-ai-marketplace/main/channels/stable/marketplace.json';
  expect(en.stableAdd).toBe(expected);
  const command = screen.getByText(expected);
  await user.click(within(command.parentElement!).getByRole('button'));
  expect(copy).toHaveBeenCalledWith(expected);
});

it('all rendered lifecycle commands retain project scope and settings show the opt-in', () => {
  const { container } = render(<GettingStarted entries={[entry(), entry({ id: 'plugin:sdd-engineering', name: 'sdd-engineering' })]} />);
  const commands = [...container.querySelectorAll('code')].map(node => node.textContent ?? '').filter(text => /^(?:claude plugin|\/plugin) (?:install|update|uninstall) /.test(text));
  expect(commands.length).toBeGreaterThan(4);
  for (const command of commands) expect(command).toMatch(/ --scope project$/);
  expect(screen.getByText(en.startIntro)).toHaveTextContent('inside Claude Code');
  expect(screen.getByText(en.autoUpdate)).toHaveTextContent('off by default');
  expect(JSON.parse(en.autoUpdateSettings).extraKnownMarketplaces['dev-digest-ai-marketplace'].autoUpdate).toBe(true);
});
