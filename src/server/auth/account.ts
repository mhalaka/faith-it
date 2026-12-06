import type { Pool } from 'pg';
import sharp from 'sharp';
import { accountSettings, privateDefaults, type AccountSettings } from '../../shared/account.ts';
import { withAccount } from '../database.ts';
import type { AccountId } from '../../shared/identity.ts';

type AccountRow = {
  display_name: string | null; patron_saint_name: string | null; home_church: string | null;
  age_band: AccountSettings['ageBand'] | null; visibility: AccountSettings['visibility'] | null;
  friend_requests: AccountSettings['friendRequests'] | null; language: AccountSettings['language'] | null;
  preferred_translation: AccountSettings['translation']; spiritual_interests: AccountSettings['spiritualInterests'] | null;
  appearance: Partial<AccountSettings['appearance']> | null;
  notification_preferences: Partial<AccountSettings['notifications']> | null;
  journal_cloud_opt_in: boolean | null; onboarding_completed_at: Date | null; has_photo: boolean;
};

export async function readAccount(pool: Pool, owner: AccountId, language: AccountSettings['language'] = 'en') {
  return withAccount(pool, owner, async (db) => {
    const { rows } = await db.query<AccountRow>(`SELECT p.display_name, p.patron_saint_name, p.home_church, p.age_band,
      p.visibility, p.friend_requests, f.language, f.preferred_translation, f.spiritual_interests, f.appearance,
      f.notification_preferences, f.journal_cloud_opt_in, f.onboarding_completed_at,
      EXISTS (SELECT 1 FROM faith.profile_photos WHERE owner_id = u.id) AS has_photo
      FROM faith.users AS u LEFT JOIN faith.profiles AS p ON p.owner_id = u.id
      LEFT JOIN faith.preferences AS f ON f.owner_id = u.id WHERE u.id = $1`, [owner]);
    const row = rows[0];
    if (!row) return null;
    return {
      settings: privateDefaults(accountSettings.parse({
        displayName: row.display_name ?? '', patronSaint: row.patron_saint_name ?? '', homeChurch: row.home_church ?? '',
        ageBand: row.age_band ?? 'unspecified', visibility: row.visibility ?? 'private', friendRequests: row.friend_requests ?? 'none',
        language: row.language ?? language, translation: row.preferred_translation ?? null, spiritualInterests: row.spiritual_interests ?? [],
        appearance: { theme: row.appearance?.theme ?? 'auto', highContrast: row.appearance?.highContrast ?? false, reducedMotion: row.appearance?.reducedMotion ?? false },
        notifications: { reminders: row.notification_preferences?.reminders ?? false, community: row.notification_preferences?.community ?? false },
        journalStorage: row.journal_cloud_opt_in ? 'encrypted-cloud' : 'local',
      })),
      onboardingComplete: !!row.onboarding_completed_at,
      hasPhoto: row.has_photo,
    };
  });
}

export async function saveAccount(pool: Pool, owner: AccountId, submitted: AccountSettings, onboardingComplete: boolean) {
  const value = privateDefaults(submitted);
  await withAccount(pool, owner, async (db) => {
    await db.query(`INSERT INTO faith.profiles (owner_id, display_name, patron_saint_name, home_church, age_band, visibility, friend_requests)
      VALUES ($1, $2, nullif($3, ''), nullif($4, ''), $5, $6, $7) ON CONFLICT (owner_id) DO UPDATE
      SET display_name = excluded.display_name, patron_saint_name = excluded.patron_saint_name,
        home_church = excluded.home_church, age_band = excluded.age_band, visibility = excluded.visibility, friend_requests = excluded.friend_requests`,
    [owner, value.displayName, value.patronSaint, value.homeChurch, value.ageBand, value.visibility, value.friendRequests]);
    await db.query(`INSERT INTO faith.preferences (owner_id, language, preferred_translation, spiritual_interests, appearance,
      notification_preferences, journal_cloud_opt_in, onboarding_completed_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $8 THEN now() END) ON CONFLICT (owner_id) DO UPDATE
      SET language = excluded.language, preferred_translation = excluded.preferred_translation, spiritual_interests = excluded.spiritual_interests,
        appearance = excluded.appearance, notification_preferences = excluded.notification_preferences,
        journal_cloud_opt_in = excluded.journal_cloud_opt_in,
        onboarding_completed_at = coalesce(faith.preferences.onboarding_completed_at, excluded.onboarding_completed_at)`,
    [owner, value.language, value.translation, value.spiritualInterests, value.appearance, value.notifications, value.journalStorage === 'encrypted-cloud', onboardingComplete]);
  });
}

export async function skipOnboarding(pool: Pool, owner: AccountId, language: AccountSettings['language']) {
  await withAccount(pool, owner, (db) => db.query(`INSERT INTO faith.preferences (owner_id, language, onboarding_completed_at)
    VALUES ($1, $2, now()) ON CONFLICT (owner_id) DO UPDATE SET onboarding_completed_at = coalesce(faith.preferences.onboarding_completed_at, now())`, [owner, language]));
}

export async function profilePhoto(pool: Pool, owner: AccountId) {
  return withAccount(pool, owner, async (db) => (await db.query<{ image: Buffer }>(
    'SELECT image FROM faith.profile_photos WHERE owner_id = $1', [owner])).rows[0]?.image);
}

export async function sanitizePhoto(encoded: string) {
  const input = Buffer.from(encoded, 'base64');
  if (input.length < 12 || input.length > 256 * 1024) return null;
  try {
    const photo = sharp(input, { limitInputPixels: 16_000_000, failOn: 'warning' });
    const meta = await photo.metadata();
    if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) > 1) return null;
    const image = await photo.autoOrient().resize(256, 256, { fit: 'cover' }).webp({ quality: 78 }).toBuffer();
    return image.length <= 65536 ? image : null;
  } catch { return null; }
}

export async function savePhoto(pool: Pool, owner: AccountId, image: Buffer | null) {
  await withAccount(pool, owner, async (db) => {
    if (image) {
      await db.query(`INSERT INTO faith.profile_photos (owner_id, image) VALUES ($1, $2)
        ON CONFLICT (owner_id) DO UPDATE SET image = excluded.image`, [owner, image]);
    } else {
      await db.query('DELETE FROM faith.profile_photos WHERE owner_id = $1', [owner]);
    }
  });
}
