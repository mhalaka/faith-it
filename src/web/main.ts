import './style.css';

const translations = {
  en: {
    direction: 'ltr', language: 'Language', description: 'A Coptic Orthodox spiritual companion',
    heading: 'Rooted in Orthodoxy. Growing in faith.', offline: 'You’re offline.',
  },
  fr: {
    direction: 'ltr', language: 'Langue', description: 'Un compagnon spirituel copte orthodoxe',
    heading: 'Ancrés dans l’orthodoxie. Grandir dans la foi.', offline: 'Vous êtes hors ligne.',
  },
  ar: {
    direction: 'rtl', language: 'اللغة', description: 'رفيق روحي قبطي أرثوذكسي',
    heading: 'متجذّرون في الأرثوذكسية. ننمو في الإيمان.', offline: 'أنت غير متصل بالإنترنت.',
  },
} as const;

const choice = new URL(location.href).searchParams.get('lang');
const locale = choice === 'fr' || choice === 'ar' ? choice : 'en';
const copy = translations[locale];
document.documentElement.lang = locale;
document.documentElement.dir = copy.direction;
document.querySelector('meta[name="description"]')?.setAttribute('content', copy.description);
const languages = document.querySelector<HTMLElement>('#languages')!;
languages.setAttribute('aria-label', copy.language);
for (const link of languages.querySelectorAll<HTMLAnchorElement>('a')) {
  if (link.hreflang === locale) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
}
document.querySelector<HTMLAnchorElement>('#home-link')!.href = `/?lang=${locale}`;
document.querySelector<HTMLElement>('#description')!.textContent = copy.description;
document.querySelector<HTMLElement>('#heading')!.textContent = copy.heading;
const connection = document.querySelector<HTMLElement>('#connection')!;
connection.textContent = copy.offline;
const updateConnection = () => { connection.hidden = navigator.onLine; };
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => {
    // The online entry remains available when worker installation is restricted.
  });
}
