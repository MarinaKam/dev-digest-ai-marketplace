import { describe, it, expect } from 'vitest';
import { parseRoute, entryLink } from './router';
import { entry } from './fixtures';
describe('hash routes', () => {
  it.each([['#/','home'],['#/search?q=architecture&kind=agent','search'],['#/plugin/architecture-review','plugin'],['#/artifact/agent%3Aarchitecture-review%3Areviewer','artifact'],['#/whats-new','whats-new'],['#/getting-started','getting-started'],['#/missing','not-found'],['#/plugin/%ZZ','not-found']])('%s opens %s', (hash, page) => expect(parseRoute(hash).page).toBe(page));
  it('round-trips encoded IDs and all filter state', () => { const e = entry({ kind: 'agent', id: 'agent:architecture-review:reviewer' }); expect(parseRoute(entryLink(e)).id).toBe(e.id); const route = parseRoute('#/search?q=architecture&kind=agent&keyword=review&owner=Engineering&plugin=architecture-review&sort=name'); expect(Object.fromEntries(route.params)).toEqual({ q:'architecture',kind:'agent',keyword:'review',owner:'Engineering',plugin:'architecture-review',sort:'name' }); });
});
