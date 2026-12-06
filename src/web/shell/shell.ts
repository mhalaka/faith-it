import './shell.css';
import type { Account } from '../../shared/account.ts';
import { defaultDashboard, defaultNavigation, features, featurePath, safeAppDestination, type ShellChange, type ShellData } from '../../shared/shell.ts';
import { request, RequestError } from '../account/api.ts';
import { accountCopy } from '../account/copy.ts';
import { forgetOffline } from '../account/offline.ts';
import { securityPanels } from '../account/security-view.ts';
import { photoPanel, settingsForm } from '../account/settings-view.ts';
import { accountUrl, link } from '../account/ui.ts';
import { button } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { applyReadingPreferences, readingPreferences } from '../design-system/reading.ts';
import { notice, skeleton } from '../design-system/surfaces.ts';
import type { Locale } from '../i18n/locales.ts';
import { shellCopy } from './copy.ts';
import { customizeLayout } from './customize.ts';
import { dashboard, goalDetails, localDay, streakDetails } from './home.ts';
import { shellNavigation } from './navigation.ts';
import { contentPage, notificationsPage, searchPage, shellHeading } from './pages.ts';

export function mountShell(main: HTMLElement, account: Account, locale: Locale, logout: HTMLButtonElement) {
  const copy = shellCopy(locale);
  const text = accountCopy[locale];
  const layout = element('div', 'shell-layout');
  const reading = readingPreferences();
  applyReadingPreferences(reading.size, reading.spacing);
  main.classList.remove('account-screen');
  main.classList.add('shell-main');
  const ui = shellNavigation(locale, logout, account.hasPhoto, navigate);
  main.before(layout);
  layout.append(ui.navigation, main);

  let activeRender: AbortController | undefined;
  let data: ShellData = { navigation: [...defaultNavigation], dashboard: defaultDashboard, unread: false, streak: null,
    daily: { verse: null, observance: null, saint: null }, goals: [] };
  ui.update(data);

  function navigate(url: string) {
    const target = new URL(url, location.origin);
    if (target.href !== location.href) history.pushState(null, '', target);
    void render(true);
  }

  window.addEventListener('popstate', () => {
    const lang = new URL(location.href).searchParams.get('lang');
    if (lang && lang !== locale) { location.reload(); return; }
    ui.closeDialogs();
    void render(true);
  });

  function apply(change: ShellChange) {
    if (change.section === 'navigation') data.navigation = change.value;
    if (change.section === 'dashboard') data.dashboard = change.value;
    ui.update(data);
  }

  function openAuth() {
    const next = safeAppDestination(`${location.pathname}${location.search}`);
    main.replaceChildren(skeleton(text.loading));
    void forgetOffline().finally(() => {
      location.replace(accountUrl(`/auth${next ? `?next=${encodeURIComponent(next)}` : ''}`, locale));
    });
  }

  async function render(moveFocus = false) {
    activeRender?.abort();
    activeRender = new AbortController();
    const signal = activeRender.signal;
    const url = new URL(location.href);
    const path = url.pathname;
    const feature = features.find((item) => featurePath(item) === path);
    const day = localDay();
    main.setAttribute('aria-busy', 'true');
    main.replaceChildren(skeleton(text.loading));
    ui.updateActive();
    try {
      const loaded = await request<ShellData>(`/shell?lang=${locale}&day=${day}`, 'GET', undefined, signal);
      if (signal.aborted) return;
      data = loaded;
      ui.update(data);
      let page: HTMLElement;
      if (path === '/app') page = dashboard(account, data, locale, day);
      else if (path === '/app/profile') page = accountPage(settingsForm(account, locale, 'profile'), photoPanel(locale, account.hasPhoto));
      else if (path === '/app/settings') page = accountPage(settingsForm(account, locale, 'settings'),
        link(copy.label('customize'), accountUrl('/app/customize', locale)), ...securityPanels(locale, account.canDelete));
      else if (path === '/app/onboarding') page = accountPage(settingsForm(account, locale, 'onboarding'));
      else if (path === '/app/customize') page = shellHeading(copy.label('customize'), customizeLayout(data, locale, apply));
      else if (path === '/app/search') page = await searchPage(url, locale, navigate, signal);
      else if (path === '/app/notifications') page = await notificationsPage(locale, signal, (unread) => {
        data.unread = unread;
        ui.updateUnread(unread);
      });
      else if (path.startsWith('/app/content/')) page = await contentPage(path, locale, signal);
      else if (feature === 'streak') page = shellHeading(copy.feature(feature), panel(streakDetails(data, locale)));
      else if (feature === 'goals') page = shellHeading(copy.feature(feature), panel(goalDetails(data, account, locale)),
        link(copy.label('editInterests'), accountUrl('/app/settings', locale)));
      else if (feature === 'help' || feature === 'about') {
        page = shellHeading(copy.feature(feature), panel(element('p', '', copy.label(feature === 'help' ? 'helpText' : 'aboutText'))));
      } else {
        page = shellHeading(feature ? copy.menuFeature(feature) : copy.label('unavailable'),
          notice({ tone: 'info', title: copy.label('unavailable'), message: copy.label('planned') }));
      }
      if (signal.aborted) return;
      page.classList.add('shell-enter');
      main.replaceChildren(page);
      const title = page.querySelector('h1');
      if (title) document.title = `${title.textContent} · Faith It`;
      if (moveFocus) {
        const target = path === '/app/search' && !url.searchParams.has('q') ? page.querySelector('input') : title;
        target?.setAttribute('tabindex', path === '/app/search' && target instanceof HTMLInputElement ? '0' : '-1');
        window.scrollTo(0, 0);
        (target ?? main).focus({ preventScroll: true });
      }
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof RequestError && error.status === 401) { openAuth(); return; }
      if (!(error instanceof RequestError) && !navigator.onLine && navigator.serviceWorker?.controller) {
        location.reload();
        return;
      }
      const retry = button(copy.label('retry'));
      retry.addEventListener('click', () => { void render(true); });
      main.replaceChildren(shellHeading(copy.label('unavailable'), notice({
        tone: 'error', title: copy.label('unavailableData'), live: 'alert',
      }), retry));
      if (moveFocus) main.focus();
    } finally {
      if (!signal.aborted) main.removeAttribute('aria-busy');
    }
  }

  void render();
}

function panel(content: HTMLElement) {
  const card = element('div', 'fi-card');
  card.append(content);
  return card;
}

function accountPage(...parts: HTMLElement[]) {
  const node = element('div', 'shell-page');
  node.append(...parts);
  return node;
}
