import { useEffect, useState } from 'react';
import { en } from '../i18n/en';
import { Icon } from './Icon';
import { searchLink } from '../router';
export function SearchBox({ initial = '', hero = false, params }: { initial?: string; hero?: boolean; params?: URLSearchParams }) {
  const [query, setQuery] = useState(initial);
  useEffect(() => setQuery(initial), [initial]);
  return <form className={`search-box ${hero ? 'hero-search' : ''}`} role="search" onSubmit={e => { e.preventDefault(); location.hash = searchLink({ ...Object.fromEntries(params ?? []), q: query }); }}>
    <input aria-label={en.search} placeholder={hero ? en.placeholder : en.search} value={query} onChange={e => setQuery(e.target.value)} /><button type="submit" aria-label={en.search}><Icon name="search" /></button>
  </form>;
}
