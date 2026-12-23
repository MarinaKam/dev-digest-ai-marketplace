import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { en } from '../i18n/en';
export function Markdown({ text, source = 'README.md' }: { text: string; source?: string }) {
  const document = new DOMParser().parseFromString(marked.parse(text, { async: false }), 'text/html');
  const base = `${en.repository}/blob/main/${source.split('/').map(encodeURIComponent).join('/')}`;
  for (const link of document.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')!;
    if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) link.setAttribute('href', new URL(href, base).href);
  }
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(document.body.innerHTML, { FORBID_TAGS: ['style', 'iframe', 'form', 'input', 'button'], FORBID_ATTR: ['style'] }) }} />;
}
