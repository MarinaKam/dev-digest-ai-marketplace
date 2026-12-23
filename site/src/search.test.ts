import { expect, it } from 'vitest';
import { createSearch } from './search';
import { entry } from './fixtures';
it('SC2 returns architecture plugin, reviewer and skills; name outranks body', () => {
  const entries = [entry(), entry({id:'agent:reviewer', kind:'agent',name:'architecture-reviewer'}), entry({id:'skill:architecture',kind:'skill',name:'frontend-architecture'}), entry({id:'body',name:'miscellaneous',description:'Misc',keywords:[],bodyText:'architecture'})];
  const results = createSearch(entries)(new URLSearchParams({q:'architecture'}));
  expect(results.map(e => e.id)).toEqual(expect.arrayContaining(entries.map(e => e.id)));
  expect(results.at(-1)?.id).toBe('body');
  expect(createSearch(entries)(new URLSearchParams({q:'architecure',kind:'agent'})).map(e => e.id)).toEqual(['agent:reviewer']);
});
it('sorts dated releases before undated entries, with name tie-break', () => {
  const entries = [entry({id:'z', name:'z',date:null}),entry({id:'a',name:'a',date:null}),entry({id:'new',date:'2026-12-22'})];
  expect(createSearch(entries)(new URLSearchParams({sort:'date'})).map(e => e.id)).toEqual(['new','a','z']);
});
