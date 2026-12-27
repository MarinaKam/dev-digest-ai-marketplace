import { useState } from 'react';
import { setCounting } from '../../analytics';
import { State } from '../../components/State';
import { en } from '../../i18n/en';
export function Visits({ on }: { on: boolean }) {
  const [saved] = useState(() => setCounting(on));
  return <State title={!saved ? en.visitsNotSaved : on ? en.visitsOn : en.visitsOff} />;
}
