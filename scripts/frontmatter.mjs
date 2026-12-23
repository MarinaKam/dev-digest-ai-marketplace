import { parseDocument } from 'yaml';

const string = value => typeof value === 'string';
const strings = value => Array.isArray(value) && value.every(string);
const tools = value => string(value) || strings(value);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const positive = value => Number.isInteger(value) && value > 0;
const count = value => Number.isInteger(value) && value >= 0;
const boolean = value => typeof value === 'boolean';
export const promptSchema = { max_turns: positive, timeout_seconds: positive, allowed_tools: strings, tags: strings };
export const graderSchema = {
  type: string, path: string, exists: boolean, tool: string, input_match: string,
  min: count, max: count, allowed_new_paths: strings, pattern: string, flags: string, match: string,
  target: value => string(value) || (object(value) && value.source === 'file' && string(value.path) && Object.keys(value).every(k => ['source', 'path'].includes(k))),
};
export const componentSchema = {
  name: string, description: string, model: string, effort: string, tools, disallowedTools: tools,
  skills: strings, maxTurns: positive, 'argument-hint': string, 'disable-model-invocation': boolean,
  'user-invocable': boolean, 'allowed-tools': tools, metadata: object, keywords: strings,
  category: string, risk: string, source: string, date_added: string,
};

export function parseFrontmatter(text, schema) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new Error('missing frontmatter');
  const document = parseDocument(match[1], { uniqueKeys: true });
  if (document.errors.length || document.warnings.length) throw new Error('invalid frontmatter: ' + [...document.errors, ...document.warnings].map(e => e.message).join('; '));
  const meta = document.toJS({ maxAliasCount: 100 });
  if (!object(meta)) throw new Error('frontmatter must be a mapping');
  for (const [key, value] of Object.entries(meta)) {
    if (!Object.hasOwn(schema, key)) throw new Error(`unknown frontmatter key: ${key}`);
    if (!schema[key](value)) throw new Error(`invalid frontmatter type: ${key}`);
  }
  return { meta, body: match[2].trim() };
}
