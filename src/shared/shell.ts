import { z } from 'zod';

export const featureGroups = {
  scripture: ['bible', 'reading-plans', 'memorization'],
  worship: ['prayer', 'personal-prayers', 'prayer-requests', 'jesus-prayer', 'hymns', 'tasbeha'],
  coptic: ['calendar', 'synaxarium', 'katameros', 'fasting', 'liturgical-resources'],
  growth: ['journal', 'goals', 'routines', 'streak', 'statistics'],
  resources: ['library', 'sermons', 'podcasts', 'audio'],
  fellowship: ['friends', 'private-groups', 'church-groups', 'group-plans', 'challenges'],
  support: ['donations', 'help', 'about'],
} as const;

export const features = ['home', ...Object.values(featureGroups).flat()] as const;
export type Feature = typeof features[number];
export const availableFeatures = new Set<Feature>(['home', 'goals', 'streak', 'help', 'about']);
export const widgets = ['greeting', 'streak', 'verse', 'dates', 'observance', 'goals', 'saint'] as const;
export type Widget = typeof widgets[number];

export const catalogKinds = ['bible', 'prayer', 'calendar', 'saint', 'katameros', 'liturgy', 'psalmody', 'tasbeha', 'difnar',
  'hymn', 'pascha', 'sacrament', 'coptic_language', 'commentary', 'book', 'audio', 'image', 'plan'] as const;
export const slugSchema = z.string().max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const catalogKey = z.object({ kind: z.enum(catalogKinds), slug: slugSchema });
export const shellLocale = z.enum(['en', 'fr', 'ar']);
export const daySchema = z.iso.date().regex(/^[2-9]\d{3}-/);
export const navigationSchema = z.array(z.enum(features)).length(4).refine((values) => new Set(values).size === 4);
export const dashboardSchema = z.array(z.strictObject({ key: z.enum(widgets), visible: z.boolean() }))
  .length(widgets.length).refine((values) => new Set(values.map(({ key }) => key)).size === widgets.length);
export const shellChanges = z.discriminatedUnion('section', [
  z.strictObject({ section: z.literal('navigation'), value: navigationSchema }),
  z.strictObject({ section: z.literal('dashboard'), value: dashboardSchema }),
  z.strictObject({ section: z.literal('language'), value: shellLocale }),
]);
export type ShellChange = z.infer<typeof shellChanges>;

export const defaultNavigation: readonly Feature[] = ['home', 'bible', 'prayer', 'journal'];
export const defaultDashboard = widgets.map((key) => ({ key, visible: true }));

export function featurePath(feature: Feature) { return feature === 'home' ? '/app' : `/app/${feature}`; }

export function shellPath(path: string) {
  return ['/app', '/app/onboarding', '/app/profile', '/app/settings', '/app/notifications', '/app/search', '/app/customize'].includes(path) ||
    features.some((feature) => featurePath(feature) === path) ||
    (/^\/app\/content\/[a-z_]+\/[a-z0-9-]{1,160}$/.test(path) &&
      catalogKey.safeParse({ kind: path.split('/')[3], slug: path.split('/')[4] }).success);
}

export function safeAppDestination(input: unknown) {
  if (typeof input !== 'string' || !input.startsWith('/app') || input.length > 768 || input.includes('\\') || Array.from(input).some((char) => char <= ' ')) return null;
  try {
    const url = new URL(input, 'https://faith.invalid');
    if (url.origin !== 'https://faith.invalid' || !shellPath(url.pathname) || url.pathname === '/app/onboarding') return null;
    url.searchParams.delete('lang');
    url.searchParams.delete('next');
    return `${url.pathname}${url.search}`;
  } catch { return null; }
}

export type PublishedContent = {
  version_id: string; title: string; body: string; edition: string; source_locator: string; attribution: string;
};
export type SearchResult = { kind: typeof catalogKinds[number]; slug: string; title: string; edition: string };
export const notificationTemplates = ['reading-reminder', 'prayer-reminder', 'goal-reminder', 'community-update'] as const;
export type InboxItem = { id: string; template: typeof notificationTemplates[number]; receivedAt: string; read: boolean };
export type ShellData = {
  navigation: z.infer<typeof navigationSchema>; dashboard: z.infer<typeof dashboardSchema>;
  streak: number | null; unread: boolean;
  daily: { verse: PublishedContent | null; observance: PublishedContent | null; saint: PublishedContent | null };
  goals: { id: string; title: string; target: number; completed: number }[];
};
