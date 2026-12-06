import { z } from 'zod';

export const syncEntity = z.enum(['preference', 'goal', 'activity', 'bookmark', 'highlight', 'reading_plan', 'memory_card', 'journal']);
const cursor = z.string().min(1).max(512).regex(/^[A-Za-z0-9_-]+$/).nullable();
const version = z.number().int().min(0).max(2_147_483_647);
const identity = { mutationId: z.uuid(), recordId: z.uuid(), baseVersion: version };
const journalPayload = z.strictObject({
  storage: z.literal('cloud'),
  vaultId: z.uuid(),
  keyVersion: version.positive(),
  ciphertext: z.base64url().min(38).max(48_000),
});

export const syncMutation = z.union([
  z.strictObject({ ...identity, entity: syncEntity, operation: z.literal('delete') }),
  z.strictObject({ ...identity, entity: z.literal('journal'), operation: z.literal('put'), payload: journalPayload }),
  z.strictObject({ ...identity, entity: syncEntity.exclude(['journal']), operation: z.literal('put'), payload: z.record(z.string(), z.json()) }),
]);
export type SyncMutation = z.infer<typeof syncMutation>;

export const syncRequest = z.strictObject({
  protocol: z.literal(1), cursor,
  mutations: z.array(syncMutation).max(50)
    .refine((mutations) => new Set(mutations.map(({ mutationId }) => mutationId.toLowerCase())).size === mutations.length,
      'A batch must contain unique mutation IDs'),
});

const receipt = z.discriminatedUnion('status', [
  z.strictObject({ mutationId: z.uuid(), status: z.literal('applied'), version: version.positive() }),
  z.strictObject({ mutationId: z.uuid(), status: z.literal('conflict'), currentVersion: version.positive(), deleted: z.boolean() }),
  z.strictObject({ mutationId: z.uuid(), status: z.literal('rejected'), code: z.enum(['UNSUPPORTED', 'INVALID_DATA', 'ID_REUSED', 'NOT_ALLOWED']) }),
]);

export const syncResponse = z.strictObject({
  protocol: z.literal(1), cursor, hasMore: z.boolean(),
  receipts: z.array(receipt).max(50),
  changes: z.array(z.strictObject({ entity: syncEntity, recordId: z.uuid(), version: version.positive(), deleted: z.boolean() })).max(200),
});
