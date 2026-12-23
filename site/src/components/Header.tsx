import { en } from '../i18n/en';
import { SearchBox } from './SearchBox';
export function Header({ open, theme, toggle, params }: { open: () => void; theme: string; toggle: () => void; params?: URLSearchParams }) {
  return <header className="header"><a className="brand" href="#/"><span className="logo">◆</span>{en.brand}<code>{en.project}</code></a><SearchBox params={params} initial={params?.get('q') ?? ''} /><button aria-label={en.palette} onClick={open}>⌘K</button><button aria-label={theme === 'dark' ? en.light : en.dark} onClick={toggle}>{theme === 'dark' ? '☀' : '☾'}</button><a href={en.repository}>{en.github}</a></header>;
}
