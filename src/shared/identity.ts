import { z } from 'zod';

export const accountId = z.uuid().transform((id) => id.toLowerCase()).brand<'AccountId'>();
export type AccountId = z.infer<typeof accountId>;
