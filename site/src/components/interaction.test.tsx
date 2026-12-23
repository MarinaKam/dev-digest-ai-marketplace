import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopyButton } from './CopyButton';
import { Markdown } from './Markdown';
import { Palette } from './Palette';
import { en } from '../i18n/en';
import { entry } from '../fixtures';
it('copies the exact parent-plugin command and announces success', async () => {
  const user = userEvent.setup(); const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
  render(<CopyButton command={entry().installCommand} install />); await user.click(screen.getByRole('button'));
  expect(copy).toHaveBeenCalledWith('/plugin install architecture-review@dev-digest-ai-marketplace --scope project'); expect(screen.getByRole('status')).toHaveTextContent(en.copied);
});
it('announces clipboard failure', async () => {
  const user = userEvent.setup(); vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
  render(<CopyButton command="command" />); await user.click(screen.getByRole('button')); expect(screen.getByRole('status')).toHaveTextContent(en.copyFailed);
});
it('S8 sanitizes scripts, event handlers and javascript links', () => {
  const { container } = render(<Markdown text={'<script>window.bad=true</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">unsafe</a>\n\n**Safe content**'} />);
  expect(container.querySelector('script')).toBeNull(); expect(container.querySelector('[onerror]')).toBeNull(); expect(container.querySelector('a')).not.toHaveAttribute('href'); expect(screen.getByText('Safe content')).toBeVisible();
});
it('palette supports arrows, Enter, Tab trap, Escape and focus return', async () => {
  const user = userEvent.setup(), close = vi.fn(); const trigger = document.createElement('button'); document.body.append(trigger); trigger.focus();
  const { unmount } = render(<Palette entries={[entry(),entry({id:'skill:a',kind:'skill',name:'architecture-skill'})]} close={close} />);
  expect(screen.getByRole('combobox')).toHaveFocus(); await user.keyboard('{Shift>}{Tab}{/Shift}'); expect(screen.getAllByRole('link').at(-1)).toHaveFocus(); await user.tab(); expect(screen.getByRole('combobox')).toHaveFocus();
  await user.keyboard('{ArrowDown}{Enter}'); expect(location.hash).toContain('/artifact/'); expect(close).toHaveBeenCalledTimes(1);
  await user.keyboard('{Escape}'); expect(close).toHaveBeenCalledTimes(2); unmount(); expect(trigger).toHaveFocus(); trigger.remove();
});
