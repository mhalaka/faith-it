import { directionFor, type Locale } from '../i18n/locales.ts';
import { loadPreference, savePreference } from '../preferences.ts';
import { element } from './dom.ts';

const key = 'faith-it.reading.v1';
export const readingSizes = ['small', 'standard', 'large'] as const;
export const readingSpacings = ['standard', 'relaxed'] as const;
type ReadingSize = typeof readingSizes[number];
type ReadingSpacing = typeof readingSpacings[number];

export function readingPreferences() {
  const [size, spacing] = loadPreference(key)?.split(':') ?? [];
  return {
    size: size === 'small' || size === 'large' ? size : 'standard',
    spacing: spacing === 'relaxed' ? spacing : 'standard',
  } satisfies { size: ReadingSize; spacing: ReadingSpacing };
}

export function applyReadingPreferences(size: string, spacing: string) {
  const resolvedSize = size === 'small' || size === 'large' ? size : 'standard';
  const resolvedSpacing = spacing === 'relaxed' ? spacing : 'standard';
  document.documentElement.dataset.readingSize = resolvedSize;
  document.documentElement.dataset.readingSpacing = resolvedSpacing;
  savePreference(key, `${resolvedSize}:${resolvedSpacing}`);
}

export function reading(language: Locale | 'cop', title: string, paragraphs: readonly string[]) {
  const node = element('article', 'fi-reading');
  node.lang = language;
  node.dir = directionFor(language);
  node.append(element('h3', '', title));
  for (const text of paragraphs) node.append(element('p', '', text));
  return node;
}
