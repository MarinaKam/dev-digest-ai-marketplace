import { useState } from 'react';
import type { Entry } from '../../types';
import { Command } from '../../components/CopyButton';
import { Dropdown } from '../../components/Dropdown';
import { en } from '../../i18n/en';
export function GettingStarted({ entries }: { entries: Entry[] }) {
  const plugins = entries.filter(e => e.kind === 'plugin');
  const [selected, setSelected] = useState(plugins.find(e => e.name === 'sdd-engineering')?.name ?? plugins[0]?.name ?? '');
  // Consumer-first order follows the manifest dependency graph; installation reverses it.
  const ordered: string[] = [], seen = new Set<string>();
  function visit(name: string) { if (seen.has(name)) return; seen.add(name); const entry = plugins.find(e => e.name === name); for (const dep of Object.keys(entry?.dependencies ?? {})) visit(dep.split('@')[0]); ordered.push(name); }
  plugins.forEach(e => visit(e.name));
  return <article className="detail"><h1>{en.gettingStarted}</h1><p>{en.startIntro}</p><h2>{en.addFirst}</h2><Command command={en.marketplaceAdd} />
    {plugins.length > 0 && <><h2>{en.install}</h2><Dropdown label={en.choosePlugin} value={selected} onChange={setSelected} options={plugins.map(e => ({ value: e.name, label: e.name }))} /><Command command={en.installCommand(selected)} /><p>{en.projectInstall}</p><Command command={en.projectInstallCommand(selected)} />
      <h2>{en.update}</h2><p>{en.updateHint}</p><Command command={en.marketplaceUpdate} /><Command command={en.updateCommand(selected)} />
      <p>{en.autoUpdate}</p><pre><code>{en.autoUpdateSettings}</code></pre><a href="https://code.claude.com/docs/en/settings-reference#extraknownmarketplaces">{en.autoUpdateReference}</a>
      <h2>{en.rollback}</h2><p>{en.rollbackHint}</p>{[...ordered].reverse().map(name => <Command key={name} command={en.uninstallCommand(name)} />)}<Command command={en.stableAdd} />{ordered.map(name => <Command key={name} command={en.installCommand(name, true)} />)}<p>{en.reload}</p></>}
  </article>;
}
