export type Kind = 'plugin' | 'skill' | 'agent' | 'hook';
export interface Entry {
  id: string; kind: Kind; name: string; plugin: string; version: string; owner: string;
  description: string; keywords: string[]; compatibility: string; dependencies: Record<string, string>;
  components: string[]; tools: string[]; source: string; installCommand: string; bodyText: string; date: string | null;
}
export interface Release { plugin: string; version: string; date: string | null; body: string }
export interface Catalog { entries: Entry[]; releases: Release[]; stats: Record<Kind | 'total', number> }
