import assert from 'node:assert/strict';
import { test } from 'node:test';
import { directionFor, localeFormatters, localeFromTag, locales, selectLocale } from '../src/web/i18n/locales.ts';
import { messages } from '../src/web/i18n/messages.ts';
import { galleryCopy } from '../src/web/design-system/gallery-copy.ts';

test('locale selection respects priority, handles regional tags and falls back safely', () => {
  assert.equal(localeFromTag(' FR-ca '), 'fr');
  assert.equal(localeFromTag('ar-EG'), 'ar');
  assert.equal(localeFromTag('cop'), undefined);
  assert.equal(selectLocale([null, 'fr-CA', 'ar-EG']), 'fr');
  assert.equal(selectLocale(['invalid', 'cop', null]), 'en');
  assert.deepEqual(locales.map(directionFor), ['ltr', 'ltr', 'rtl']);
  assert.equal(directionFor('cop'), 'ltr');
});

test('public and demo catalogs have nonempty matching translations; Arabic plural rules are available', () => {
  for (const catalog of [messages, galleryCopy]) {
    for (const locale of locales) {
      assert.deepEqual(Object.keys(catalog[locale]).sort(), Object.keys(catalog.en).sort());
      assert.ok(Object.values(catalog[locale]).every((message) => message.trim()));
    }
  }
  assert.equal(localeFormatters('ar').plural(2), 'two');
  assert.equal(localeFormatters('en').percent(0.64), '64%');
  assert.equal(localeFormatters('fr').date(new Date('2026-12-06T12:00:00Z'), { month: 'long', timeZone: 'UTC' }), 'décembre');
});
