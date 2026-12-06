import { button } from '../design-system/controls.ts';
import { element } from '../design-system/dom.ts';
import { notice } from '../design-system/surfaces.ts';
import type { Locale } from '../i18n/locales.ts';
import { messageFor, RequestError } from './api.ts';
import type { AccountCopy } from './copy.ts';

export const accountUrl = (path: string, locale: Locale) => `${path}${path.includes('?') ? '&' : '?'}lang=${locale}`;

export function link(label: string, href: string, primary = false) {
  const node = element('a', 'fi-button account-link', label);
  node.href = href;
  if (primary) node.dataset.variant = 'primary';
  return node;
}

export function panel(heading: string, items: readonly HTMLElement[], tag: 'h1' | 'h2' = 'h2') {
  const node = element('section', 'fi-card account-panel');
  node.append(element(tag, '', heading), ...items);
  return node;
}

export function feedback() {
  const node = element('div', 'account-feedback');
  node.setAttribute('aria-live', 'polite');
  return node;
}

export function showError(target: HTMLElement, error: unknown, copy: AccountCopy, locale: Locale) {
  target.replaceChildren(notice({ tone: 'error', title: messageFor(error, copy) }));
  if (error instanceof RequestError && ['AUTH_REQUIRED', 'RECENT_LOGIN_REQUIRED'].includes(error.code)) {
    target.append(link(copy.login, accountUrl('/auth', locale)));
  }
}

export function submitForm(form: HTMLFormElement, label: string, target: HTMLElement, copy: AccountCopy,
  locale: Locale, action: () => Promise<void>) {
  const submit = button(label, { type: 'submit', variant: 'primary' });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    target.textContent = copy.loading;
    void action().catch((error: unknown) => showError(target, error, copy, locale)).finally(() => { submit.disabled = false; });
  });
  const actions = element('div', 'account-actions');
  actions.append(submit);
  form.append(actions, target);
  return actions;
}
