import { z } from 'zod';

export const ageBands = ['unspecified', 'under13', 'teen', 'adult'] as const;
export const goalOptions = ['reading', 'prayer', 'journal', 'memorization', 'fasting'] as const;
export const translations = ['nkjv', 'lsg1910', 'vandyke'] as const;
export const socialProviders = ['google', 'apple', 'azure'] as const;

export const password = z.string().min(12).refine((value) => new TextEncoder().encode(value).length <= 72, 'Password exceeds 72 bytes');
export const email = z.email().max(254).transform((value) => value.toLowerCase());
export const otp = z.string().regex(/^\d{6}$/);

export const accountSettings = z.strictObject({
  displayName: z.string().trim().max(80),
  patronSaint: z.string().trim().max(100),
  homeChurch: z.string().trim().max(100),
  ageBand: z.enum(ageBands),
  visibility: z.enum(['private', 'connections']),
  friendRequests: z.enum(['none', 'connections']),
  language: z.enum(['en', 'fr', 'ar']),
  translation: z.enum(translations).nullable(),
  spiritualInterests: z.array(z.enum(goalOptions)).max(goalOptions.length)
    .refine((values) => new Set(values).size === values.length),
  appearance: z.strictObject({
    theme: z.enum(['auto', 'light', 'dark']),
    highContrast: z.boolean(),
    reducedMotion: z.boolean(),
  }),
  notifications: z.strictObject({ reminders: z.boolean(), community: z.boolean() }),
  journalStorage: z.enum(['local', 'encrypted-cloud']),
});

export type AccountSettings = z.infer<typeof accountSettings>;

export function privateDefaults(settings: AccountSettings): AccountSettings {
  if (settings.ageBand === 'adult') return settings;
  return { ...settings, visibility: 'private', friendRequests: 'none', notifications: { ...settings.notifications, community: false } };
}

export type Account = {
  settings: AccountSettings;
  hasPhoto: boolean;
  onboardingComplete: boolean;
  email: string;
  canDelete: boolean;
  deletionPending: boolean;
  offline: { grant: string; publicKey: JsonWebKey };
};
