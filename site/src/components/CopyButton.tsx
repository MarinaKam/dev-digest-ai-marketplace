import { useState } from 'react';
import { en } from '../i18n/en';
import { trackCopy } from '../analytics';
export function CopyButton({ command, install = false }: { command: string; install?: boolean }) {
  const [message, setMessage] = useState('');
  async function copy() { try { await navigator.clipboard.writeText(command); setMessage(en.copied); trackCopy(command); } catch { setMessage(en.copyFailed); } }
  return <span className="copy-wrap"><button onClick={copy}>{install ? en.copy : en.copyCommand}</button><span className={message ? 'toast' : 'sr-only'} role="status" aria-live="polite">{message}</span></span>;
}
export function Command({ command }: { command: string }) { return <div className="command"><code>{command}</code><CopyButton command={command} /></div>; }
