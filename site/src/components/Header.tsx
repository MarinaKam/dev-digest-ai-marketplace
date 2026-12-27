import { en } from '../i18n/en';
import { Icon } from './Icon';
import { SearchBox } from './SearchBox';
export function Header({ open, theme, toggle, params }: { open: () => void; theme: string; toggle: () => void; params?: URLSearchParams }) {
  return <header className="header"><a className="brand" href="#/"><span className="logo"><Icon name="blocks" /></span>{en.brand}<code>{en.project}</code></a><SearchBox params={params} initial={params?.get('q') ?? ''} /><button className="palette-button" aria-label={en.palette} onClick={open}><Icon name="search" /><span className="shortcut">⌘K</span></button><button className="icon-button" aria-label={theme === 'dark' ? en.light : en.dark} onClick={toggle}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button><a href={en.repository}>{en.github}</a></header>;
}
