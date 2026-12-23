import type { Entry } from '../../types';
import { Detail } from '../../components/Detail';
import { en } from '../../i18n/en';
export function Artifact({ entry }: { entry: Entry }) {
  const name = `${entry.plugin}:${entry.name}`;
  return <Detail entry={entry}><h2>{en.call}</h2><p>{entry.kind === 'skill' ? en.skillCall(name) : entry.kind === 'agent' ? en.agentCall(name) : en.hookCall}</p>{entry.kind === 'agent' && <><h2>{en.tools}</h2><p>{entry.tools.join(', ') || en.none}</p></>}</Detail>;
}
