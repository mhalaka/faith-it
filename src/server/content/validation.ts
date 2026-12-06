import { parse } from 'csv-parse/sync';
import { z } from 'zod';

export const kind = z.enum(['bible', 'prayer', 'calendar', 'saint', 'katameros', 'liturgy', 'psalmody',
  'tasbeha', 'difnar', 'hymn', 'pascha', 'sacrament', 'coptic_language', 'commentary', 'book', 'audio', 'image', 'plan']);
export const language = z.enum(['en', 'fr', 'ar', 'cop']);
export const channel = z.enum(['display', 'offline', 'share', 'audio', 'ai_retrieval']);
export const stage = z.enum(['theological_review', 'approved', 'published']);
export const slug = z.string().max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const evidence = z.string().trim().min(1).max(2_000);

const shortText = z.string().trim().min(1).max(400);
const sourceBase = z.strictObject({
  key: slug,
  name: shortText,
  publisher: shortText,
  url: z.url({ protocol: /^https$/ }).max(2_000).refine((value) => {
    const url = URL.parse(value);
    return !!url && Boolean(url.hostname) && !url.username && !url.password;
  }),
  edition: shortText,
  language,
  license: shortText,
  uses: z.array(channel).max(5).refine((uses) => new Set(uses).size === uses.length),
  attribution: z.string().trim().min(1).max(1_000),
  review: z.enum(['candidate', 'verified', 'restricted']),
  verifiedOn: z.iso.date().optional(),
  evidence: evidence.optional(),
});

export const source = sourceBase.refine((record) => record.review === 'verified'
  ? Boolean(record.verifiedOn && record.evidence && record.uses.length)
  : record.uses.length === 0, 'Only verified sources with dated evidence may have permitted uses');

export const draft = z.strictObject({
  kind, slug, language,
  version: z.number().int().positive().max(2_147_483_647),
  sourceKey: slug,
  sourceLocator: shortText,
  title: shortText,
  body: z.string().max(1_000_000).refine((text) => text.trim().length > 0),
});

export const reviewEvent = z.strictObject({ versionId: z.uuid(), stage, actor: shortText, evidence });
export type Source = z.infer<typeof source>;
export type Draft = z.infer<typeof draft>;
export type ReviewEvent = z.infer<typeof reviewEvent>;

const draftColumns = Object.keys(draft.shape);
function asList(input: unknown) { return Array.isArray(input) ? input : [input]; }

export function parseSources(input: string) {
  return z.array(source).min(1).max(500).parse(asList(JSON.parse(input)));
}

export function parseDrafts(input: string, format: 'json' | 'csv') {
  if (format === 'json') return z.array(draft).min(1).max(500).parse(asList(JSON.parse(input)));
  const records: unknown = parse(input, {
    bom: true,
    skip_empty_lines: true,
    max_record_size: 1_100_000,
    columns: (header: string[]) => {
      if (header.length !== draftColumns.length || new Set(header).size !== header.length ||
          !header.every((column) => draftColumns.includes(column))) throw new Error('Invalid draft CSV headers');
      return header;
    },
    cast: (value, context) => context.column === 'version' && /^[1-9]\d*$/.test(value) ? Number(value) : value,
  });
  return z.array(draft).min(1).max(500).parse(records);
}
