import './account.css';
import { safeAppDestination } from '../../shared/shell.ts';
import type { Account } from '../../shared/account.ts';
import { button } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { notice } from '../design-system/surfaces.ts';
import { localeFromTag, type Locale } from '../i18n/locales.ts';
import { request, RequestError } from './api.ts';
import { enter, showAuth, type AuthState } from './auth-view.ts';
import { accountCopy } from './copy.ts';
import { completeLogout, forgetOffline, logoutPending, markLogout, offlineAllowed, rememberOffline } from './offline.ts';
import { settingsForm } from './settings-view.ts';
import { accountUrl, feedback, link, panel, showError } from './ui.ts';

export async function settleLogout() {
  if (!logoutPending() || !navigator.onLine) return;
  await request('/auth/logout', 'POST');
  completeLogout();
}

function logoutButton(locale: Locale) {
  const control = button(accountCopy[locale].signOut, { variant: 'quiet' });
  control.addEventListener('click', () => {
    control.disabled = true;
    markLogout();
    void forgetOffline().then(settleLogout).finally(() => location.replace(accountUrl('/', locale))).catch(() => undefined);
  });
  return control;
}

export async function routeAccount(locale: Locale) {
  const main = document.querySelector<HTMLElement>('#main-content')!;
  const copy = accountCopy[locale];
  if (location.pathname === '/auth') {
    await settleLogout().catch(() => undefined);
    await showAuth(main, locale);
    return;
  }
  if (!location.pathname.startsWith('/app')) {
    if (logoutPending()) {
      await settleLogout().catch(() => undefined);
      window.addEventListener('online', () => { void settleLogout().catch(() => undefined); });
    }
    return;
  }
  window.addEventListener('storage', (event) => {
    if (event.key === 'faith-it.logout-pending' && event.newValue === '1') location.replace(accountUrl('/', locale));
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      main.replaceChildren(element('p', 'fi-muted', copy.loading));
      location.reload();
    }
  });
  main.classList.add('account-screen');
  main.replaceChildren(element('p', 'fi-muted', copy.loading));
  if (logoutPending()) {
    await settleLogout().catch(() => undefined);
    location.replace(accountUrl('/', locale));
    return;
  }

  let account: Account;
  try {
    account = await request<Account>(`/account?lang=${locale}`);
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) {
      await forgetOffline();
      const status = await request<{ state: AuthState }>('/auth/session').catch(() => null);
      enter(status?.state ?? 'anonymous', locale, `${location.pathname}${location.search}`);
      return;
    }
    if (!(error instanceof RequestError) && await offlineAllowed()) {
      main.replaceChildren(panel(copy.offline, [notice({ tone: 'info', title: copy.offlineHelp }), logoutButton(locale)], 'h1'));
      window.addEventListener('online', () => location.reload(), { once: true });
      return;
    }
    const status = feedback();
    if (navigator.onLine) showError(status, error, copy, locale);
    else status.append(notice({ tone: 'warning', title: copy.offlineDenied }));
    main.replaceChildren(panel(copy.offline, [status, link(copy.back, accountUrl('/', locale))], 'h1'));
    return;
  }

  void rememberOffline(account.offline);
  const url = new URL(location.href);
  if (!localeFromTag(url.searchParams.get('lang')) && account.settings.language !== locale) {
    url.searchParams.set('lang', account.settings.language);
    location.replace(url);
    return;
  }
  const path = location.pathname;
  if (path !== '/app/onboarding' && !account.onboardingComplete) {
    const next = safeAppDestination(`${path}${location.search}`);
    location.replace(accountUrl(`/app/onboarding${next && next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''}`, locale));
    return;
  }
  if (path === '/app/onboarding') {
    main.replaceChildren(settingsForm(account, locale, 'onboarding'), logoutButton(locale));
    return;
  }
  const { mountShell } = await import('../shell/shell.ts');
  mountShell(main, account, locale, logoutButton(locale));
}
