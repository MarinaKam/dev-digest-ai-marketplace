import { useEffect, useState } from 'react';
import { setCounting } from '../../analytics';
import { State } from '../../components/State';
import { en } from '../../i18n/en';
export function Visits({ on }: { on: boolean }) {
  const [saved, setSaved] = useState<boolean | null>(null);
  useEffect(() => { setSaved(setCounting(on)); }, [on]);
  if (saved === null) return null;
  return <State title={on ? en.visitsOn : saved ? en.visitsOff : en.visitsOffTab} />;
}
