import { en } from '../i18n/en';
export function State({ title, hint, retry }: { title: string; hint?: string; retry?: () => void }) {
  return <section className="state" role="status"><h2>{title}</h2>{hint && <p>{hint}</p>}{retry && <button onClick={retry}>{en.retry}</button>}</section>;
}
