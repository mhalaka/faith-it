import type { Pool, PoolClient } from 'pg';
import type { AccountId } from '../../shared/identity.ts';
import {
  dashboardSchema, defaultDashboard, defaultNavigation, navigationSchema, notificationTemplates,
  type InboxItem, type PublishedContent, type SearchResult, type ShellChange, type ShellData,
} from '../../shared/shell.ts';
import { withAccount } from '../database.ts';

type Language = 'en' | 'fr' | 'ar';

export async function readContent(db: Pick<Pool, 'query'>, kind: string, slug: string, language: Language) {
  const { rows } = await db.query<PublishedContent>(
    "SELECT version_id, title, body, edition, source_locator, attribution FROM catalog.read_published($1, $2, $3, 'display')",
    [kind, slug, language]);
  return rows[0] ?? null;
}

export async function searchContent(pool: Pool, language: Language, text: string) {
  return (await pool.query<SearchResult>('SELECT * FROM catalog.search_display($1, $2)', [language, text])).rows;
}

export async function shellPreferences(db: PoolClient, owner: AccountId) {
  const { rows } = await db.query<{ navigation?: { slots?: unknown }; dashboard?: { widgets?: unknown } }>(
    'SELECT navigation, dashboard FROM faith.preferences WHERE owner_id = $1', [owner]);
  return {
    navigation: navigationSchema.safeParse(rows[0]?.navigation?.slots).data ?? [...defaultNavigation],
    dashboard: dashboardSchema.safeParse(rows[0]?.dashboard?.widgets).data ?? defaultDashboard,
  };
}

export function saveShellPreferences(pool: Pool, owner: AccountId, change: ShellChange) {
  return withAccount(pool, owner, async (db) => {
    if (change.section === 'language') {
      await db.query(`INSERT INTO faith.preferences (owner_id, language) VALUES ($1, $2)
        ON CONFLICT (owner_id) DO UPDATE SET language = excluded.language`, [owner, change.value]);
    } else if (change.section === 'navigation') {
      await db.query(`INSERT INTO faith.preferences (owner_id, navigation) VALUES ($1, $2)
        ON CONFLICT (owner_id) DO UPDATE SET navigation = faith.preferences.navigation || excluded.navigation`, [owner, { slots: change.value }]);
    } else {
      await db.query(`INSERT INTO faith.preferences (owner_id, dashboard) VALUES ($1, $2)
        ON CONFLICT (owner_id) DO UPDATE SET dashboard = faith.preferences.dashboard || excluded.dashboard`, [owner, { widgets: change.value }]);
    }
  });
}

export async function readShell(pool: Pool, owner: AccountId, language: Language, day: string): Promise<ShellData> {
  const [owned, verse, observance, saint] = await Promise.all([
    withAccount(pool, owner, async (db) => {
      const preferences = await shellPreferences(db, owner);
      const { rows: [summary] } = await db.query<{ streak: number | null; unread: boolean }>(`
        SELECT (SELECT current_length FROM faith.streaks
                WHERE owner_id = $1 AND activity_kind = 'overall'
                  AND (current_length = 0 OR last_qualifying_day BETWEEN $2::date - 1 AND $2::date)) AS streak,
          EXISTS (SELECT 1 FROM faith.notifications
                  WHERE owner_id = $1 AND template_key = ANY($3) AND due_at <= now()
                    AND sent_at <= now() AND read_at IS NULL) AS unread`, [owner, day, notificationTemplates]);
      const { rows: goals } = await db.query<ShellData['goals'][number]>(`
        SELECT g.id, g.title, g.target_count AS target,
          (SELECT count(*)::int FROM faith.activities AS a
           WHERE a.owner_id = g.owner_id AND a.goal_id = g.id AND a.local_day = $2) AS completed
        FROM faith.goals AS g WHERE g.owner_id = $1 AND g.schedule->>'frequency' = 'daily'
        ORDER BY g.title, g.id LIMIT 20`, [owner, day]);
      return { ...preferences, streak: summary?.streak ?? null, unread: summary?.unread ?? false, goals };
    }),
    readContent(pool, 'bible', `daily-verse-${day}`, language),
    readContent(pool, 'calendar', `daily-observance-${day}`, language),
    readContent(pool, 'saint', `saint-of-the-day-${day}`, language),
  ]);
  return { ...owned, daily: { verse, observance, saint } };
}

export function readInbox(db: PoolClient, owner: AccountId) {
  return db.query<InboxItem>(`SELECT id, template_key AS template, sent_at AS "receivedAt", read_at IS NOT NULL AS read
    FROM faith.notifications WHERE owner_id = $1 AND template_key = ANY($2) AND due_at <= now() AND sent_at <= now()
    ORDER BY sent_at DESC, id LIMIT 50`, [owner, notificationTemplates]).then(({ rows }) => rows);
}

async function hasUnread(db: PoolClient, owner: AccountId) {
  const { rows } = await db.query<{ unread: boolean }>(`SELECT EXISTS (SELECT 1 FROM faith.notifications
    WHERE owner_id = $1 AND template_key = ANY($2) AND due_at <= now() AND sent_at <= now() AND read_at IS NULL) AS unread`,
  [owner, notificationTemplates]);
  return rows[0]?.unread ?? false;
}

export function markInboxRead(pool: Pool, owner: AccountId, id: string) {
  return withAccount(pool, owner, async (db) => {
    const { rowCount } = await db.query(`UPDATE faith.notifications SET read_at = coalesce(read_at, now())
      WHERE owner_id = $1 AND id = $2 AND template_key = ANY($3) AND due_at <= now() AND sent_at <= now()`,
    [owner, id, notificationTemplates]);
    return rowCount === 1 ? { unread: await hasUnread(db, owner) } : null;
  });
}
