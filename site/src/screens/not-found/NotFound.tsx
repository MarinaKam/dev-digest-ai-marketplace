import { en } from '../../i18n/en';
import { State } from '../../components/State';
export function NotFound() { return <><State title={en.notFound} hint={en.notFoundHint} /><a className="primary" href="#/">{en.back}</a></>; }
