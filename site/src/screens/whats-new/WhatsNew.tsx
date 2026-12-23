import type { Release } from '../../types';
import { ReleaseList } from '../../components/ReleaseList';
import { en } from '../../i18n/en';
export function WhatsNew({ releases }: { releases: Release[] }) { return <section className="detail"><h1>{en.whatsNew}</h1><ReleaseList releases={releases} full /></section>; }
