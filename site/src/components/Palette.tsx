import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from '../types';
import { createSearch } from '../search';
import { entryLink } from '../router';
import { en } from '../i18n/en';
export function Palette({ entries, close }: { entries: Entry[]; close: () => void }) {
  const [query, setQuery] = useState(''), [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const search = useMemo(() => createSearch(entries), [entries]);
  const results = search(new URLSearchParams({ q: query })).slice(0, 8);
  useEffect(() => { const previous = document.activeElement as HTMLElement | null; input.current?.focus(); return () => previous?.focus(); }, []);
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div className="palette" role="dialog" aria-modal="true" aria-label={en.palette} ref={box} onKeyDown={e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive(n => results.length ? (n + (e.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length : 0); }
    if (e.key === 'Enter' && e.target === input.current && results[active]) { e.preventDefault(); location.hash = entryLink(results[active]); close(); }
    if (e.key === 'Tab') {
      const focusable = [...(box.current?.querySelectorAll<HTMLElement>('input, button, a[href]') ?? [])];
      const first = focusable[0], last = focusable.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    }
  }}><div className="row"><input ref={input} role="combobox" aria-label={en.search} aria-expanded="true" aria-controls="palette-results" aria-activedescendant={results[active] ? `palette-${active}` : undefined} value={query} onChange={e => { setQuery(e.target.value); setActive(0); }} /><button onClick={close}>{en.close}</button></div>
    <ul id="palette-results" role="listbox">{results.map((entry, i) => <li id={`palette-${i}`} role="option" aria-selected={active === i} key={entry.id}><a href={entryLink(entry)} onClick={close}><span className={`badge ${entry.kind}`}>{en.kind[entry.kind]}</span>{entry.name}</a></li>)}</ul>
    {!results.length && <p>{en.noResults}</p>}<small>{en.paletteHint}</small></div></div>;
}
