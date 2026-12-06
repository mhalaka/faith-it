import { availableFeatures, featureGroups, featurePath, type Feature, type ShellData } from '../../shared/shell.ts';
import { request } from '../account/api.ts';
import { accountCopy } from '../account/copy.ts';
import { accountUrl, feedback, link } from '../account/ui.ts';
import { button } from '../design-system/controls.ts';
import { componentId, element } from '../design-system/dom.ts';
import { icon, type IconName } from '../design-system/icons.ts';
import { dialog } from '../design-system/overlays.ts';
import { locales, localeNames, type Locale } from '../i18n/locales.ts';
import { messages } from '../i18n/messages.ts';
import { shellCopy } from './copy.ts';

function featureIcon(feature: Feature): IconName {
  if (feature === 'home') return 'home';
  if (feature === 'journal') return 'journal';
  if (feature === 'streak') return 'flame';
  if (feature === 'calendar') return 'calendar';
  if (['goals', 'routines', 'statistics'].includes(feature)) return 'target';
  if (['prayer', 'personal-prayers', 'prayer-requests', 'jesus-prayer', 'liturgical-resources'].includes(feature)) return 'prayer';
  if (['audio', 'hymns', 'tasbeha', 'sermons', 'podcasts'].includes(feature)) return 'music';
  if (featureGroups.fellowship.some((name) => name === feature)) return 'people';
  if (featureGroups.support.some((name) => name === feature)) return 'info';
  if (feature === 'synaxarium' || feature === 'fasting') return 'star';
  return 'book';
}

export function shellNavigation(locale: Locale, logout: HTMLButtonElement, hasPhoto: boolean, navigate: (url: string) => void) {
  const copy = shellCopy(locale);
  const account = accountCopy[locale];
  const header = document.querySelector<HTMLElement>('.site-header')!;
  const headerInner = document.querySelector<HTMLElement>('.site-header-inner')!;
  const wordmark = document.querySelector<HTMLAnchorElement>('#home-link')!;
  wordmark.href = accountUrl('/app', locale);
  header.classList.add('shell-header');
  const tools = element('div', 'shell-header-tools');
  headerInner.replaceChildren(wordmark, tools);

  function topLink(label: string, href: string, symbol: IconName, showLabel = false) {
    const anchor = element('a', 'fi-button shell-header-button');
    anchor.href = accountUrl(href, locale);
    anchor.dataset.variant = 'quiet';
    anchor.setAttribute('aria-label', label);
    anchor.title = label;
    anchor.append(icon(symbol));
    if (showLabel) anchor.append(element('span', 'shell-header-label', label));
    return anchor;
  }
  const streak = topLink(copy.feature('streak'), '/app/streak', 'flame', true);
  const streakValue = element('span', 'shell-header-count');
  streakValue.hidden = true;
  streak.append(streakValue);
  const search = topLink(copy.label('search'), '/app/search', 'search', true);
  const notifications = topLink(copy.label('notifications'), '/app/notifications', 'bell');
  const dot = element('span', 'shell-unread-dot');
  dot.hidden = true;
  dot.setAttribute('aria-hidden', 'true');
  notifications.append(dot);

  const accountButton = button(copy.label('account'), { variant: 'quiet', icon: 'user', iconOnly: true });
  accountButton.classList.add('shell-account-button');
  if (hasPhoto) {
    const photo = element('img', 'shell-avatar');
    photo.alt = '';
    photo.src = '/api/v1/account/photo';
    photo.addEventListener('load', () => accountButton.replaceChildren(photo), { once: true });
  }
  accountButton.title = copy.label('account');
  accountButton.setAttribute('aria-haspopup', 'dialog');

  const accountLinks = element('div', 'shell-account-actions');
  accountLinks.append(link(account.profile, accountUrl('/app/profile', locale)), link(account.settings, accountUrl('/app/settings', locale)), logout);
  const languages = element('fieldset', 'shell-languages');
  languages.append(element('legend', '', copy.label('language')));
  const languageStatus = feedback();
  let savingLanguage = false;
  for (const target of locales) {
    const option = button(localeNames[target], { variant: target === locale ? 'primary' : 'quiet' });
    option.lang = target;
    option.dir = target === 'ar' ? 'rtl' : 'ltr';
    if (target === locale) option.setAttribute('aria-current', 'true');
    option.addEventListener('click', () => {
      if (savingLanguage) return;
      savingLanguage = true;
      option.disabled = true;
      void request('/shell/preferences', 'PATCH', { section: 'language', value: target }).then(() => {
        const destination = new URL(location.href);
        destination.searchParams.set('lang', target);
        location.assign(destination);
      }).catch(() => {
        savingLanguage = false;
        option.disabled = false;
        languageStatus.textContent = copy.label('languageFailed');
      });
    });
    languages.append(option);
  }
  const accountDialog = dialog(copy.label('account'), messages[locale].close, [accountLinks, languages, languageStatus]);
  accountDialog.node.classList.add('shell-account-dialog');
  accountButton.addEventListener('click', () => accountDialog.open(accountButton));
  tools.append(streak, search, notifications, accountButton);

  const sections = element('div', 'shell-more-sections');
  for (const [group, items] of Object.entries(featureGroups) as [keyof typeof featureGroups, readonly Feature[]][]) {
    const section = element('section', 'shell-more-group');
    const list = element('ul');
    section.append(element('h3', '', copy.group(group)), list);
    for (const feature of items) {
      const row = element('li');
      const item = makeLink(feature, copy.menuFeature(feature));
      if (!availableFeatures.has(feature)) item.append(element('span', 'shell-unavailable', copy.label('unavailable')));
      row.append(item);
      list.append(row);
    }
    sections.append(section);
  }
  const moreDialog = dialog(copy.label('more'), messages[locale].close, [sections, link(copy.label('customize'), accountUrl('/app/customize', locale))]);
  moreDialog.node.classList.add('shell-more-dialog');
  for (const overlay of [moreDialog.node, accountDialog.node]) {
    overlay.addEventListener('click', (event) => {
      if (event.target !== overlay) return;
      const bounds = overlay.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) overlay.close();
    });
  }
  document.body.append(moreDialog.node, accountDialog.node);

  const navigation = element('nav', 'shell-nav');
  navigation.setAttribute('aria-label', copy.label('navigation'));
  const list = element('ul', 'shell-shortcuts');
  navigation.append(list);
  const more = button(copy.label('more'), { variant: 'primary', icon: 'more' });
  more.classList.add('shell-more-trigger');
  moreDialog.node.id = componentId('shell-more');
  more.setAttribute('aria-haspopup', 'dialog');
  more.setAttribute('aria-controls', moreDialog.node.id);
  more.setAttribute('aria-expanded', 'false');
  more.addEventListener('click', () => { moreDialog.open(more); more.setAttribute('aria-expanded', 'true'); });
  moreDialog.node.addEventListener('close', () => more.setAttribute('aria-expanded', 'false'));

  let shortcutSet = '';
  function makeLink(feature: Feature, label: string) {
    const item = element('a', 'shell-destination');
    item.href = accountUrl(featurePath(feature), locale);
    item.title = label;
    item.append(icon(featureIcon(feature)), element('span', '', label));
    return item;
  }

  function updateNav(data: ShellData) {
    if (data.navigation.join('|') === shortcutSet) return;
    shortcutSet = data.navigation.join('|');
    list.replaceChildren();
    const moreSlot = element('li', 'shell-more-slot');
    moreSlot.append(more);
    data.navigation.forEach((feature, index) => {
      const row = element('li');
      row.append(makeLink(feature, copy.feature(feature)));
      if (index === 2) list.append(moreSlot);
      list.append(row);
    });
  }

  function updateActive() {
    for (const a of [...navigation.querySelectorAll('a'), ...tools.querySelectorAll('a'), ...moreDialog.node.querySelectorAll('a')]) {
      if (a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
  }

  function closeDialogs() {
    for (const overlay of [moreDialog.node, accountDialog.node]) if (overlay.open) overlay.close();
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (!anchor || anchor.target || anchor.hasAttribute('download')) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || (url.pathname !== '/app' && !url.pathname.startsWith('/app/')) || url.hash) return;
    if (url.searchParams.get('lang') && url.searchParams.get('lang') !== locale) return;
    event.preventDefault();
    closeDialogs();
    navigate(url.href);
  });

  return {
    navigation,
    closeDialogs,
    update(data: ShellData) {
      updateNav(data);
      if (data.streak !== null) {
        streakValue.textContent = new Intl.NumberFormat(locale).format(data.streak);
        streakValue.hidden = false;
        streak.setAttribute('aria-label', `${copy.feature('streak')}, ${streakValue.textContent} ${copy.label('days')}`);
      } else {
        streakValue.hidden = true;
        streak.setAttribute('aria-label', copy.feature('streak'));
      }
      this.updateUnread(data.unread);
      updateActive();
    },
    updateActive,
    updateUnread(unread: boolean) {
      dot.hidden = !unread;
      notifications.setAttribute('aria-label', unread ? `${copy.label('notifications')} · ${copy.label('unread')}` : copy.label('notifications'));
    },
  };
}
