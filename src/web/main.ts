import './design-system/fonts.css';
import './design-system/tokens.css';
import './design-system/components.css';
import './style.css';
import { installAppearance } from './design-system/appearance.ts';
import { button } from './design-system/controls.ts';
import { skeleton } from './design-system/surfaces.ts';
import { icon } from './design-system/icons.ts';
import { directionFor, localeFromTag, localeNames, selectLocale } from './i18n/locales.ts';
import { messages } from './i18n/messages.ts';
import { loadPreference, savePreference } from './preferences.ts';

const url = new URL(location.href);
const selected = localeFromTag(url.searchParams.get('lang'));
const locale = selected ?? selectLocale([loadPreference('faith-it.locale'), ...navigator.languages]);
const copy = messages[locale];
if (selected) savePreference('faith-it.locale', selected);

document.documentElement.lang = locale;
document.documentElement.dir = directionFor(locale);
document.querySelector('meta[name="description"]')?.setAttribute('content', copy.description);
document.querySelector<HTMLAnchorElement>('#skip-link')!.textContent = copy.skipToContent;
document.querySelector<HTMLAnchorElement>('#home-link')!.href = `/?lang=${locale}`;
const languages = document.querySelector<HTMLElement>('#languages')!;
languages.setAttribute('aria-label', copy.language);
for (const link of languages.querySelectorAll<HTMLAnchorElement>('a')) {
  const target = selectLocale([link.hreflang]);
  link.textContent = localeNames[target];
  const destination = new URL(url);
  destination.searchParams.set('lang', target);
  link.href = destination.href;
  if (target === locale) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
}

document.querySelector<HTMLElement>('#description')!.textContent = copy.description;
document.querySelector<HTMLElement>('#heading-first')!.textContent = copy.heading;
document.querySelector<HTMLElement>('#heading-second')!.textContent = copy.headingContinuation;
const appearance = button(copy.appearance, { variant: 'secondary', icon: 'appearance' });
document.querySelector<HTMLElement>('#appearance-slot')!.append(appearance);
installAppearance(appearance, copy);

const connection = document.querySelector<HTMLElement>('#connection')!;
document.querySelector<HTMLElement>('#connection-label')!.textContent = copy.offline;
connection.prepend(icon('offline'));
const updateConnection = () => { connection.hidden = navigator.onLine; };
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

if (url.pathname === '/') {
  const open = document.createElement('a');
  open.href = `/app?lang=${locale}`;
  open.className = 'fi-button landing-account-link';
  open.dataset.variant = 'primary';
  open.textContent = copy.openApp;
  connection.before(open);
}
if (url.pathname === '/auth' || url.pathname.startsWith('/app')) {
  const loading = { en: 'Loading Faith It…', fr: 'Chargement de Faith It…', ar: 'جارٍ تحميل Faith It…' };
  document.querySelector<HTMLElement>('#main-content')!.replaceChildren(skeleton(loading[locale]));
}
if (url.pathname === '/auth' || url.pathname.startsWith('/app') || loadPreference('faith-it.logout-pending')) {
  void import('./account/entry.ts').then(({ routeAccount }) => routeAccount(locale));
}

if (import.meta.env.DEV && (url.pathname === '/design-system' || url.pathname === '/design-system/')) {
  void import('./design-system/gallery.ts').then(({ showGallery }) => showGallery(locale));
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {
    // The online entry remains available when worker installation is restricted.
  });
}
