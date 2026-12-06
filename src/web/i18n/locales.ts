export const locales = ['en', 'fr', 'ar'] as const;
export type Locale = typeof locales[number];

export const localeNames: Record<Locale, string> = { en: 'English', fr: 'Français', ar: 'العربية' };

export function directionFor(language: Locale | 'cop') {
  return language === 'ar' ? 'rtl' : 'ltr';
}

export function localeFromTag(tag: string | null): Locale | undefined {
  const base = tag?.trim().toLowerCase().split('-')[0];
  return base === 'en' || base === 'fr' || base === 'ar' ? base : undefined;
}

export function selectLocale(candidates: readonly (string | null)[]): Locale {
  for (const tag of candidates) {
    const locale = localeFromTag(tag);
    if (locale) return locale;
  }
  return 'en';
}

export function localeFormatters(locale: Locale) {
  return {
    number: (value: number) => new Intl.NumberFormat(locale).format(value),
    percent: (ratio: number) => new Intl.NumberFormat(locale, { style: 'percent' }).format(ratio),
    date: (value: Date, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }) =>
      new Intl.DateTimeFormat(locale, options).format(value),
    plural: (value: number) => new Intl.PluralRules(locale).select(value),
  };
}
