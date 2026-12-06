import {
  availableFeatures, featurePath, features, type InboxItem, type PublishedContent, type SearchResult,
} from '../../shared/shell.ts';
import { request, RequestError } from '../account/api.ts';
import { accountUrl, link } from '../account/ui.ts';
import { button, textField } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import type { Locale } from '../i18n/locales.ts';
import { shellCopy } from './copy.ts';
import { attribution } from './home.ts';

export function shellHeading(title: string, ...items: HTMLElement[]) {
  const root = element('div', 'shell-page');
  root.append(element('h1', 'shell-title', title), ...items);
  return root;
}

export async function searchPage(url: URL, locale: Locale, navigate: (url: string) => void, signal: AbortSignal) {
  const copy = shellCopy(locale);
  const form = element('form', 'fi-card shell-search');
  const { root: field, input } = textField({ label: copy.label('searchPrompt'), name: 'q', type: 'search', required: true, hint: copy.label('searchHint') });
  const query = (url.searchParams.get('q') ?? '').trim().slice(0, 120);
  input.minLength = 2;
  input.maxLength = 120;
  input.value = query;
  form.action = '/app/search';
  form.append(field, button(copy.label('search'), { variant: 'primary', type: 'submit', icon: 'search' }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (value.length >= 2) navigate(accountUrl(`/app/search?q=${encodeURIComponent(value)}`, locale));
  });
  const page = shellHeading(copy.label('search'), form);
  if (query.length < 2) return page;

  const canonical = (value: string) => value.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '');
  const matchingFeatures = features.filter((item) => canonical(`${copy.feature(item)} ${copy.menuFeature(item)}`).includes(canonical(query)));
  const results = await request<SearchResult[]>(`/shell/search?lang=${locale}&q=${encodeURIComponent(query)}`, 'GET', undefined, signal);
  if (matchingFeatures.length) {
    const group = element('section', 'fi-card shell-results');
    group.append(element('h2', '', copy.label('searchFeatures')));
    for (const feature of matchingFeatures) {
      const item = link(copy.menuFeature(feature), accountUrl(featurePath(feature), locale));
      if (!availableFeatures.has(feature)) item.append(element('span', 'shell-unavailable', copy.label('unavailable')));
      group.append(item);
    }
    page.append(group);
  }
  if (results.length) {
    const group = element('section', 'fi-card shell-results');
    group.append(element('h2', '', copy.label('searchContent')));
    for (const result of results) {
      const item = link(result.title, accountUrl(`/app/content/${result.kind}/${result.slug}`, locale));
      item.dir = 'auto';
      item.append(element('small', 'fi-muted', result.edition));
      group.append(item);
    }
    page.append(group);
  }
  if (!matchingFeatures.length && !results.length) page.append(element('p', 'fi-muted', copy.label('searchNothing')));
  return page;
}

export async function contentPage(path: string, locale: Locale, signal: AbortSignal) {
  const copy = shellCopy(locale);
  try {
    const content = await request<PublishedContent>(`/shell${path.slice('/app'.length)}?lang=${locale}`, 'GET', undefined, signal);
    const article = element('article', 'fi-card fi-reading shell-reading');
    const paragraphs = content.body.split(/\n\s*\n/);
    for (const paragraph of paragraphs) article.append(element('p', '', paragraph));
    article.append(attribution(content));
    return shellHeading(content.title, article);
  } catch (error) {
    if (error instanceof RequestError && error.status === 404) return shellHeading(copy.label('unavailable'),
      element('p', 'fi-muted', copy.label('unavailableContent')));
    throw error;
  }
}

export async function notificationsPage(locale: Locale, signal: AbortSignal, updateUnread: (unread: boolean) => void) {
  const copy = shellCopy(locale);
  const inbox = await request<InboxItem[]>('/shell/notifications', 'GET', undefined, signal);
  const list = element('ul', 'shell-inbox');
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  for (const notification of inbox) {
    const row = element('li', 'fi-card');
    const details = element('div');
    const time = element('time', 'fi-muted', date.format(new Date(notification.receivedAt)));
    time.dateTime = notification.receivedAt;
    const state = element('span', 'shell-unavailable', copy.label('unread'));
    const status = element('p', 'fi-muted');
    status.setAttribute('role', 'status');
    details.append(element('h2', '', copy.notification(notification.template)), time);
    if (!notification.read) details.append(state);
    row.append(details);
    if (!notification.read) {
      const read = button(copy.label('markRead'));
      read.addEventListener('click', () => {
        read.disabled = true;
        void request<{ unread: boolean }>(`/shell/notifications/${notification.id}`, 'PATCH').then(({ unread }) => {
          notification.read = true;
          state.remove();
          details.tabIndex = -1;
          details.focus();
          read.remove();
          updateUnread(unread);
        }).catch(() => {
          read.disabled = false;
          status.textContent = copy.label('unavailableData');
        });
      });
      row.append(read, status);
    }
    list.append(row);
  }
  return shellHeading(copy.label('notifications'), inbox.length ? list : element('p', 'fi-muted', copy.label('emptyNotifications')));
}
